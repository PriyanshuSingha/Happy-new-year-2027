import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';

import { skyVertexShader, skyFragmentShader } from './shaders/skyShader.js';
import { createGoldEnvironmentMap, createBrushedGoldMap } from './utils/textures.js';
import { AudioEngine } from './audio/AudioEngine.js';
import { splitAllText, animateCharsIn, showSceneOverlay, hideSceneOverlay } from './utils/typography.js';

import { AwakeningScene } from './scenes/AwakeningScene.js';
import { CorridorScene } from './scenes/CorridorScene.js';
import { ChosenDoorScene } from './scenes/ChosenDoorScene.js';
import { FantasyWorldScene } from './scenes/FantasyWorldScene.js';
import { FinaleScene } from './scenes/FinaleScene.js';

// ============================================================================
// DOM REFERENCES
// ============================================================================
const appEl = document.getElementById('app');
const stageEl = document.getElementById('stage');
const canvas = document.getElementById('webgl-canvas');
const startOverlay = document.getElementById('start-overlay');
const flashEl = document.getElementById('fx-flash');
const progressFill = document.getElementById('progress-fill');
const reelBadge = document.getElementById('reel-badge');

const btnStart = document.getElementById('btn-start');
const btnStartVertical = document.getElementById('btn-start-vertical');
const btnStartAudio = document.getElementById('btn-start-audio');
const startAudioLabel = document.getElementById('start-audio-label');
const startAudioIcon = document.getElementById('start-audio-icon');

const btnOpenDoor = document.getElementById('btn-open-door');
const doorCtaWrap = document.getElementById('door-cta-wrap');
const ctaProgressRect = document.getElementById('cta-progress-rect');

const btnMute = document.getElementById('btn-mute');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');
const btnVertical = document.getElementById('btn-vertical');
const btnReplay = document.getElementById('btn-replay');
const btnFullscreen = document.getElementById('btn-fullscreen');
const iconFsEnter = document.getElementById('icon-fs-enter');
const iconFsExit = document.getElementById('icon-fs-exit');
const btnExitReel = document.getElementById('btn-exit-reel');
const btnReplayFinale = document.getElementById('btn-replay-finale');
const btnReelFinale = document.getElementById('btn-reel-finale');
const finaleActions = document.getElementById('finale-actions');

const sceneOverlays = {
  s1: document.getElementById('title-scene-1'),
  s2: document.getElementById('title-scene-2'),
  s3: document.getElementById('title-scene-3'),
  s4: document.getElementById('title-scene-4'),
  s5: document.getElementById('title-scene-5'),
};

splitAllText(document);

// ============================================================================
// CORE THREE.JS RENDERER, ENVIRONMENT & POST-PROCESSING
// ============================================================================
const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobile,
  powerPreference: 'high-performance',
  alpha: false,
});
const maxPR = isMobile ? 1.5 : 2;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPR));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.88;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#080414', 0.0082);

scene.environment = createGoldEnvironmentMap(renderer);
const brushedMap = createBrushedGoldMap();

const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.2, 1200);
const camRig = {
  x: 0, y: 1.0, z: 8,
  tx: 0, ty: 0.4, tz: -12,
  roll: 0,
  fovOffset: 0,
};
camera.position.set(camRig.x, camRig.y, camRig.z);
camera.lookAt(camRig.tx, camRig.ty, camRig.tz);

const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.28, // refined cinematic glow without washing out text
  0.45, // tighter luxury halo
  0.94  // only peak metallic sparks bloom
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

// ============================================================================
// COSMIC-TO-SUNRISE SKY DOME
// ============================================================================
const skyUniforms = {
  uTime: { value: 0 },
  uSunrise: { value: 0 },
  uFinale: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0, 0.16, -1).normalize() },
};
const skyGeo = new THREE.SphereGeometry(520, 40, 28);
const skyMat = new THREE.ShaderMaterial({
  uniforms: skyUniforms,
  vertexShader: skyVertexShader,
  fragmentShader: skyFragmentShader,
  side: THREE.BackSide,
  depthWrite: false,
});
const skyDome = new THREE.Mesh(skyGeo, skyMat);
scene.add(skyDome);

const globalAmbient = new THREE.AmbientLight('#4e3878', 0.28);
scene.add(globalAmbient);

// ============================================================================
// AUDIO & SCENES
// ============================================================================
const audio = new AudioEngine();

const awakening = new AwakeningScene(brushedMap);
const corridor = new CorridorScene(brushedMap);
const chosenDoor = new ChosenDoorScene(brushedMap);
const fantasyWorld = new FantasyWorldScene(brushedMap);
const finale = new FinaleScene(brushedMap, (vol) => audio.playFireworkBurst(vol));

scene.add(awakening.group);
scene.add(corridor.group);
scene.add(chosenDoor.group);
scene.add(fantasyWorld.group);
scene.add(finale.group);

corridor.group.visible = true;
chosenDoor.group.visible = true;
fantasyWorld.group.visible = false;
finale.group.visible = false;

// ============================================================================
// STATE & TIMELINES
// ============================================================================
let experienceStarted = false;
let isVerticalMode = false;
let isAudioMuted = false;
let awaitingDoorChoice = false;
let doorOpened = false;
let idleMode = true;
let activeTimeline = null;
let doorAutoTween = null;
let currentBaseFov = 56;
let reelBadgeTimer = null;
let uiAwakeTimer = null;

const storyProgress = { value: 0 };

const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener('pointermove', (e) => {
  pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
  pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  if (isVerticalMode) {
    appEl.classList.add('ui-awake');
    clearTimeout(uiAwakeTimer);
    uiAwakeTimer = setTimeout(() => appEl.classList.remove('ui-awake'), 2200);
  }
});

// ============================================================================
// RESIZE & RESPONSIVE 9:16 CAMERA FRAMING
// ============================================================================
function updateViewport() {
  const rect = stageEl.getBoundingClientRect();
  const w = Math.max(1, Math.floor(rect.width));
  const h = Math.max(1, Math.floor(rect.height));
  const aspect = w / h;

  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloomPass.resolution.set(w, h);

  camera.aspect = aspect;
  if (aspect < 0.7) {
    currentBaseFov = 78;
  } else if (aspect < 1.0) {
    currentBaseFov = 68;
  } else {
    currentBaseFov = 56;
  }
  camera.fov = currentBaseFov + camRig.fovOffset;
  camera.updateProjectionMatrix();

  if (doorOpened && finale.group.visible && (!activeTimeline || !activeTimeline.isActive())) {
    camRig.z = aspect < 0.7 ? -494.5 : aspect < 1.0 ? -496.2 : -497.2;
  }

  const pr = Math.min(window.devicePixelRatio || 1, maxPR);
  awakening.setPixelRatio(pr);
  corridor.setPixelRatio(pr);
  chosenDoor.setPixelRatio(pr);
  fantasyWorld.setPixelRatio(pr);
  finale.setPixelRatio(pr);
}

window.addEventListener('resize', updateViewport);
updateViewport();

awakening.state.sparkScale = 0.9;
awakening.state.gather = 0.82;
awakening.state.stairsReveal = 0.22;
awakening.state.raysOpacity = 0.12;

// ============================================================================
// RESET ALL SCENE STATES FOR CLEAN START / REPLAY
// ============================================================================
function killTimelines() {
  if (activeTimeline) {
    activeTimeline.kill();
    activeTimeline = null;
  }
  if (doorAutoTween) {
    doorAutoTween.kill();
    doorAutoTween = null;
  }
  gsap.killTweensOf(camRig);
  gsap.killTweensOf(skyUniforms.uSunrise);
  gsap.killTweensOf(skyUniforms.uFinale);
  gsap.killTweensOf(scene.fog);
  gsap.killTweensOf(flashEl);
  gsap.killTweensOf(storyProgress);
  gsap.killTweensOf(bloomPass);
  gsap.killTweensOf(awakening.state);
  gsap.killTweensOf(chosenDoor.state);
  gsap.killTweensOf(finale.state);
  gsap.killTweensOf(doorCtaWrap);
  gsap.killTweensOf(ctaProgressRect);
  gsap.killTweensOf('.finale-divider');
  gsap.killTweensOf('.finale-signature');
  gsap.killTweensOf('.finale-year-echo');
}

function resetExperienceState() {
  killTimelines();
  audio.clearScheduled();
  finale.enableFireworks(false);
  finale.clearFireworks();

  awaitingDoorChoice = false;
  doorOpened = false;
  storyProgress.value = 0;
  progressFill.style.width = '0%';

  Object.values(sceneOverlays).forEach((el) => {
    el.classList.remove('is-visible');
    gsap.set(el, { opacity: 0 });
  });
  gsap.set(doorCtaWrap, { opacity: 0, y: 16, pointerEvents: 'none' });
  gsap.set(ctaProgressRect, { strokeDashoffset: 100 });
  gsap.set('.finale-divider', { scaleX: 0 });
  gsap.set('.finale-signature', { opacity: 0, y: 14 });
  gsap.set('.finale-year-echo', { opacity: 0 });
  finaleActions.classList.remove('is-visible');
  gsap.set(flashEl, { opacity: 0 });

  skyUniforms.uSunrise.value = 0;
  skyUniforms.uFinale.value = 0;
  scene.fog.color.set('#05020d');
  scene.fog.density = 0.011;
  bloomPass.strength = 0.28;
  globalAmbient.intensity = 0.26;

  awakening.group.visible = true;
  corridor.group.visible = true;
  chosenDoor.group.visible = true;
  fantasyWorld.group.visible = false;
  finale.group.visible = false;

  awakening.state.sparkScale = 0.0;
  awakening.state.gather = 0.0;
  awakening.state.stairsReveal = 0.0;
  awakening.state.raysOpacity = 0.0;

  chosenDoor.state.runeGlow = 0.0;
  chosenDoor.state.energyIntensity = 0.2;
  chosenDoor.state.handleGlow = 0.0;
  chosenDoor.state.doorOpen = 0.0;
  chosenDoor.state.lightBurst = 0.0;
  chosenDoor.state.explosion = 0.0;

  finale.state.coalesce = 0.0;
  finale.state.solidReveal = 0.0;
  finale.state.shockwave = 0.0;
  finale.state.haloGlow = 0.0;

  Object.assign(camRig, {
    x: 0, y: 0.35, z: 7.5,
    tx: 0, ty: 0.2, tz: -10,
    roll: 0,
    fovOffset: 0,
  });
}

// ============================================================================
// PART 1: SCENES 1 -> 2 -> 3 (0 - 15s, stops smoothly at Chosen Door)
// ============================================================================
function startExperience() {
  experienceStarted = true;
  idleMode = false;
  appEl.classList.add('started', 'cinema-bars');
  startOverlay.classList.add('hidden');

  resetExperienceState();
  audio.init();
  audio.setMuted(isAudioMuted);
  audio.startExperienceScore();

  const tl = gsap.timeline();
  activeTimeline = tl;

  tl.to(storyProgress, { value: 0.38, duration: 15.0, ease: 'none' }, 0);

  // SCENE 1: THE AWAKENING (0.0 - 5.2s)
  tl.to(awakening.state, { sparkScale: 1.2, duration: 1.2, ease: 'power2.out' }, 0.15);
  tl.to(awakening.state, { gather: 1.0, duration: 3.4, ease: 'power2.inOut' }, 0.55);
  tl.to(awakening.state, { stairsReveal: 1.0, raysOpacity: 0.36, duration: 2.4, ease: 'power2.out' }, 2.1);

  tl.to(
    camRig,
    { z: -26, y: 2.4, ty: 2.8, tz: -60, duration: 5.2, ease: 'power2.inOut' },
    0
  );

  tl.call(() => {
    showSceneOverlay(sceneOverlays.s1, 0.4);
    animateCharsIn('#title-scene-1 .line-sm', { delay: 0.0, duration: 0.85, stagger: 0.05 });
    animateCharsIn('#title-scene-1 .line-lg', { delay: 1.15, duration: 0.95, stagger: 0.032 });
  }, null, 0.8);
  tl.call(() => hideSceneOverlay(sceneOverlays.s1, 0.75), null, 4.65);

  // SCENE 2: THE INFINITE CORRIDOR (5.0 - 12.0s)
  tl.to(
    scene.fog.color,
    { r: 0.09, g: 0.04, b: 0.18, duration: 1.8, ease: 'power2.inOut' },
    5.0
  );
  tl.to(scene.fog, { density: 0.0085, duration: 1.8 }, 5.0);
  tl.to(globalAmbient, { intensity: 0.38, duration: 1.6 }, 5.0);

  tl.to(
    camRig,
    { z: -48, y: 6.2, x: 0, ty: 4.5, tz: -95, roll: 0.015, fovOffset: 3, duration: 1.4, ease: 'power2.inOut' },
    5.0
  );
  tl.to(
    camRig,
    { z: -72, y: 2.2, x: -0.9, ty: 1.9, tz: -140, roll: 0.03, fovOffset: 6, duration: 1.2, ease: 'power2.out' },
    6.2
  );
  tl.to(
    camRig,
    { z: -160, y: 2.4, x: 0.8, ty: 2.2, tz: -214, roll: -0.025, duration: 4.6, ease: 'none' },
    7.4
  );
  tl.to(
    camRig,
    { x: 0, roll: 0, fovOffset: 0, duration: 1.2, ease: 'power2.out' },
    11.0
  );

  tl.call(() => {
    showSceneOverlay(sceneOverlays.s2, 0.35);
    animateCharsIn('#title-scene-2 .line-kicker', { delay: 0.0, duration: 0.75, stagger: 0.045 });
    animateCharsIn('#title-scene-2 .line-mid', { delay: 1.2, duration: 0.85, stagger: 0.042 });
    animateCharsIn('#title-scene-2 .line-lg', { delay: 2.45, duration: 0.95, stagger: 0.03 });
  }, null, 5.6);
  tl.call(() => hideSceneOverlay(sceneOverlays.s2, 0.8), null, 11.45);

  // SCENE 3: THE CHOSEN DOOR (12.0 - 15.0s approach + interactive pause)
  tl.to(
    camRig,
    { x: 0, y: 3.1, z: -191.5, tx: 0, ty: 3.6, tz: -214, roll: 0, duration: 3.0, ease: 'power3.out' },
    12.0
  );
  tl.to(chosenDoor.state, { runeGlow: 0.82, energyIntensity: 0.52, duration: 2.6, ease: 'power2.inOut' }, 12.1);

  tl.call(() => {
    showSceneOverlay(sceneOverlays.s3, 0.4);
    animateCharsIn('#title-scene-3 .line-kicker', { delay: 0.0, duration: 0.75, stagger: 0.05 });
    animateCharsIn('#title-scene-3 .line-md', { delay: 0.85, duration: 0.95, stagger: 0.028 });
    gsap.to(doorCtaWrap, { opacity: 1, y: 0, pointerEvents: 'auto', duration: 0.9, delay: 1.2, ease: 'power3.out' });
  }, null, 12.25);

  tl.call(() => {
    awaitingDoorChoice = true;
    doorAutoTween = gsap.fromTo(
      ctaProgressRect,
      { strokeDashoffset: 100 },
      {
        strokeDashoffset: 0,
        duration: 4.8,
        ease: 'none',
        onComplete: () => {
          if (awaitingDoorChoice) triggerOpenDoor();
        },
      }
    );
  }, null, 14.5);
}

// ============================================================================
// PART 2: DOOR OPENING -> SCENE 4 (BEYOND THE DOOR) -> SCENE 5 (GRAND FINALE 2027)
// ============================================================================
function triggerOpenDoor() {
  if (!awaitingDoorChoice || doorOpened) return;
  awaitingDoorChoice = false;
  doorOpened = true;

  if (doorAutoTween) {
    doorAutoTween.kill();
    doorAutoTween = null;
  }

  hideSceneOverlay(sceneOverlays.s3, 0.45);
  gsap.to(doorCtaWrap, { opacity: 0, y: 12, duration: 0.35, pointerEvents: 'none' });
  audio.triggerDoorOpenScore();

  const tl = gsap.timeline();
  activeTimeline = tl;

  tl.to(storyProgress, { value: 1.0, duration: 22.0, ease: 'none' }, 0);

  // 1. DOOR OPENING CLIMAX
  tl.to(chosenDoor.state, { handleGlow: 1.05, runeGlow: 1.1, energyIntensity: 0.85, duration: 0.65, ease: 'power2.out' }, 0);
  tl.to(camRig, { z: -201.5, y: 3.3, ty: 3.55, duration: 1.3, ease: 'power2.inOut' }, 0);
  tl.to(chosenDoor.state, { doorOpen: 1.0, duration: 2.35, ease: 'power3.inOut' }, 0.48);
  tl.to(chosenDoor.state, { lightBurst: 0.88, duration: 1.6, ease: 'power2.in' }, 0.72);
  tl.to(chosenDoor.state, { explosion: 1.0, duration: 2.3, ease: 'power2.out' }, 0.85);
  tl.to(bloomPass, { strength: 0.58, duration: 1.2, ease: 'power2.in' }, 1.05);

  tl.to(camRig, { z: -215.2, fovOffset: 16, duration: 1.2, ease: 'power3.in' }, 1.55);
  tl.to(flashEl, { opacity: 0.72, duration: 0.55, ease: 'power2.in' }, 2.15);

  // 2. SCENE 4: BEYOND THE DOOR
  tl.call(() => {
    awakening.group.visible = false;
    corridor.group.visible = false;
    chosenDoor.group.visible = false;
    fantasyWorld.group.visible = true;

    Object.assign(camRig, {
      x: -14, y: 12, z: -406,
      tx: 0, ty: 8, tz: -486,
      roll: 0.04,
      fovOffset: 4,
    });
    scene.fog.color.set('#261438');
    scene.fog.density = 0.0046;
    globalAmbient.intensity = 0.46;
  }, null, 2.75);

  tl.to(flashEl, { opacity: 0.0, duration: 1.2, ease: 'power2.out' }, 2.8);
  tl.to(bloomPass, { strength: 0.28, duration: 1.4, ease: 'power2.out' }, 2.8);

  tl.to(skyUniforms.uSunrise, { value: 1.0, duration: 4.8, ease: 'power2.inOut' }, 2.75);
  tl.to(scene.fog.color, { r: 0.48, g: 0.28, b: 0.22, duration: 4.5, ease: 'power2.inOut' }, 3.1);

  tl.to(
    camRig,
    { x: 10, y: 15, z: -438, tx: 0, ty: 10, tz: -492, roll: -0.025, fovOffset: 0, duration: 5.2, ease: 'sine.inOut' },
    2.8
  );
  tl.to(
    camRig,
    { x: 0, y: 24, z: -468, tx: 0, ty: 28, tz: -512, roll: 0, duration: 4.1, ease: 'power2.inOut' },
    7.9
  );

  tl.call(() => {
    showSceneOverlay(sceneOverlays.s4, 0.45);
    animateCharsIn('#title-scene-4 .line-eyebrow-gold', { delay: 0.0, duration: 0.8, stagger: 0.04 });
    animateCharsIn('#title-scene-4 .line-lg-light', { delay: 0.65, duration: 1.0, stagger: 0.032 });
  }, null, 3.6);
  tl.call(() => hideSceneOverlay(sceneOverlays.s4, 0.85), null, 10.6);

  // 3. SCENE 5: THE GRAND FINALE — "2027"
  tl.call(() => {
    finale.group.visible = true;
    audio.triggerFinaleClimaxScore();
  }, null, 11.2);

  tl.to(skyUniforms.uFinale, { value: 1.0, duration: 3.8, ease: 'power2.inOut' }, 11.2);
  tl.to(scene.fog.color, { r: 0.14, g: 0.07, b: 0.22, duration: 3.4, ease: 'power2.inOut' }, 11.2);
  tl.to(scene.fog, { density: 0.0026, duration: 3.2 }, 11.2);

  tl.to(
    camRig,
    {
      x: 0, y: 47.6,
      z: () => (camera.aspect < 0.7 ? -494.5 : camera.aspect < 1.0 ? -496.2 : -497.2),
      tx: 0, ty: 48.0, tz: -510,
      roll: 0,
      fovOffset: 0,
      duration: 3.8,
      ease: 'power3.out',
    },
    11.2
  );

  tl.to(finale.state, { coalesce: 1.0, duration: 2.7, ease: 'power3.inOut' }, 11.3);
  tl.to(finale.state, { solidReveal: 1.0, duration: 0.95, ease: 'power2.out' }, 13.55);
  tl.to(finale.state, { shockwave: 1.0, haloGlow: 1.0, duration: 1.65, ease: 'power2.out' }, 14.0);
  tl.to(bloomPass, { strength: 0.32, duration: 0.32, ease: 'power2.out' }, 13.95);
  tl.to(bloomPass, { strength: 0.2, duration: 1.6, ease: 'power2.out' }, 14.3);

  tl.call(() => finale.enableFireworks(true), null, 14.0);

  tl.call(() => {
    showSceneOverlay(sceneOverlays.s5, 0.4);
    animateCharsIn('#title-scene-5 .finale-eyebrow', { delay: 0.15, duration: 0.9, stagger: 0.042 });
    gsap.to('.finale-year-echo', { opacity: 1, duration: 0.95, delay: 1.2, ease: 'power2.out' });
    animateCharsIn('#title-scene-5 .finale-quote-1', { delay: 2.1, duration: 0.85, stagger: 0.03 });
    animateCharsIn('#title-scene-5 .finale-quote-2', { delay: 3.15, duration: 0.85, stagger: 0.028 });
    gsap.to('.finale-divider', { scaleX: 1, duration: 0.9, delay: 4.05, ease: 'power3.inOut' });
    gsap.to('.finale-signature', { opacity: 1, y: 0, duration: 1.2, delay: 4.5, ease: 'power3.out' });
  }, null, 14.25);

  tl.call(() => {
    finaleActions.classList.add('is-visible');
  }, null, 20.8);
}

// ============================================================================
// INTERACTION CONTROLS & MODES
// ============================================================================
function setVerticalMode(enabled) {
  isVerticalMode = enabled;
  appEl.classList.toggle('vertical-mode', enabled);
  btnVertical.classList.toggle('active', enabled);
  btnStartVertical.classList.toggle('active', enabled);

  if (enabled) {
    reelBadge.classList.add('show');
    clearTimeout(reelBadgeTimer);
    reelBadgeTimer = setTimeout(() => reelBadge.classList.remove('show'), 2300);
  } else {
    reelBadge.classList.remove('show');
  }

  requestAnimationFrame(updateViewport);
  setTimeout(updateViewport, 280);
  setTimeout(updateViewport, 540);
}

function setAudioMuted(muted) {
  isAudioMuted = muted;
  audio.setMuted(muted);
  iconSoundOn.style.display = muted ? 'none' : 'block';
  iconSoundOff.style.display = muted ? 'block' : 'none';
  startAudioLabel.textContent = muted ? 'SOUND OFF' : 'SOUND ON';
  startAudioIcon.textContent = muted ? '✕' : '♪';
  btnStartAudio.classList.toggle('active', !muted);
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

document.addEventListener('fullscreenchange', () => {
  const isFs = Boolean(document.fullscreenElement);
  iconFsEnter.style.display = isFs ? 'none' : 'block';
  iconFsExit.style.display = isFs ? 'block' : 'none';
});

btnStart.addEventListener('click', startExperience);
btnStartVertical.addEventListener('click', () => setVerticalMode(!isVerticalMode));
btnStartAudio.addEventListener('click', () => setAudioMuted(!isAudioMuted));

btnOpenDoor.addEventListener('click', triggerOpenDoor);
doorCtaWrap.addEventListener('mouseenter', () => {
  if (doorAutoTween) doorAutoTween.pause();
});
doorCtaWrap.addEventListener('mouseleave', () => {
  if (doorAutoTween && awaitingDoorChoice) doorAutoTween.resume();
});

btnMute.addEventListener('click', () => {
  audio.init();
  setAudioMuted(!isAudioMuted);
});
btnVertical.addEventListener('click', () => setVerticalMode(!isVerticalMode));
btnExitReel.addEventListener('click', () => setVerticalMode(false));
btnReelFinale.addEventListener('click', () => setVerticalMode(!isVerticalMode));
btnFullscreen.addEventListener('click', toggleFullscreen);
btnReplay.addEventListener('click', () => startExperience());
btnReplayFinale.addEventListener('click', () => startExperience());

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    if (!experienceStarted) {
      e.preventDefault();
      startExperience();
    } else if (awaitingDoorChoice) {
      e.preventDefault();
      triggerOpenDoor();
    }
  } else if (key === 'm') {
    audio.init();
    setAudioMuted(!isAudioMuted);
  } else if (key === 'v') {
    setVerticalMode(!isVerticalMode);
  } else if (key === 'f') {
    toggleFullscreen();
  } else if (key === 'r' && experienceStarted) {
    startExperience();
  } else if (key === 'escape' && isVerticalMode) {
    setVerticalMode(false);
  }
});

// ============================================================================
// MAIN ANIMATION LOOP
// ============================================================================
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  pointer.x += (pointer.tx - pointer.x) * 0.04;
  pointer.y += (pointer.ty - pointer.y) * 0.04;

  skyUniforms.uTime.value = elapsed;
  skyDome.position.copy(camera.position);

  if (awakening.group.visible) awakening.update(elapsed);
  if (corridor.group.visible) corridor.update(elapsed);
  if (chosenDoor.group.visible) chosenDoor.update(elapsed);
  if (fantasyWorld.group.visible) fantasyWorld.update(elapsed);
  if (finale.group.visible) finale.update(elapsed, dt);

  const px = idleMode ? Math.sin(elapsed * 0.25) * 1.4 : pointer.x * 0.42;
  const py = idleMode ? Math.cos(elapsed * 0.18) * 0.45 : -pointer.y * 0.25;
  const breath = Math.sin(elapsed * 0.65) * 0.08;

  camera.position.set(camRig.x + px, camRig.y + py + breath, camRig.z);
  camera.lookAt(camRig.tx, camRig.ty, camRig.tz);
  if (Math.abs(camRig.roll) > 0.0001) {
    camera.rotation.z += camRig.roll;
  }

  const desiredFov = currentBaseFov + camRig.fovOffset;
  if (Math.abs(camera.fov - desiredFov) > 0.05) {
    camera.fov = desiredFov;
    camera.updateProjectionMatrix();
  }

  progressFill.style.width = `${Math.min(100, storyProgress.value * 100)}%`;

  composer.render();
}

animate();
