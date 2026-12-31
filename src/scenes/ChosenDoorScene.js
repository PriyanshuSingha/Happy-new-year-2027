import * as THREE from 'three';
import {
  createChosenDoorLeafTexture,
  createChosenDoorRuneTexture,
} from '../utils/textures.js';
import {
  portalRingVertexShader,
  portalRingFragmentShader,
} from '../shaders/portalShader.js';
import {
  particleVertexShader,
  particleFragmentShader,
  rayVertexShader,
  rayFragmentShader,
} from '../shaders/particleShader.js';

/**
 * SCENE 3: THE CHOSEN DOOR (12 - 19s)
 * Colossal monumental golden double door at the end of the infinite corridor.
 * Ancient runes illuminate across its leaves, golden energy swirls around its
 * astrolabe frame, handles ignite, doors swing open physically, blazing god-rays
 * pour out, and 3,200 golden sparks explode outward as the camera enters!
 */
export class ChosenDoorScene {
  constructor(brushedMap) {
    this.group = new THREE.Group();
    // Anchored majestically at the grand end of the Infinite Corridor
    this.group.position.set(0, 0, -214);

    this.state = {
      runeGlow: 0.0,       // 0 -> 1.6 illumination buildup
      energyIntensity: 0.25,
      handleGlow: 0.0,
      doorOpen: 0.0,       // 0 = closed, 1 = wide open
      lightBurst: 0.0,     // blinding golden interior portal wash
      explosion: 0.0,      // 0 -> 1 particle burst wave
    };

    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f2c866'),
      metalness: 0.94,
      roughness: 0.18,
      roughnessMap: brushedMap,
      emissive: new THREE.Color('#7a4d0e'),
      emissiveIntensity: 0.25,
    });
    this.goldMat = goldMat;

    // 1. Colossal Stepped Archway Portal Frame
    const pillarGeo = new THREE.BoxGeometry(1.4, 12.8, 1.8);
    [-4.85, 4.85].forEach((px) => {
      const p = new THREE.Mesh(pillarGeo, goldMat);
      p.position.set(px, 3.2, 0);
      this.group.add(p);

      // Fluted ornamental column capitals & bases
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 2.2), goldMat);
      cap.position.set(px, 9.6, 0);
      this.group.add(cap);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 2.3), goldMat);
      base.position.set(px, -2.8, 0);
      this.group.add(base);
    });

    // Grand crowned arch lintel spanning the top
    const archGeo = new THREE.TorusGeometry(4.85, 0.68, 18, 64, Math.PI);
    const arch = new THREE.Mesh(archGeo, goldMat);
    arch.position.set(0, 9.4, 0);
    this.group.add(arch);

    // Inner gleaming bevel frame
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.8, 2.0), goldMat);
    lintel.position.set(0, 9.4, 0);
    this.group.add(lintel);

    // Royal dais platform steps leading up to the Chosen Door
    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(13.6 - i * 1.4, 0.35, 3.6 - i * 0.6),
        goldMat
      );
      step.position.set(0, -3.1 + i * 0.32, 1.2 - i * 0.4);
      this.group.add(step);
    }

    // Solid golden doorway threshold sill anchoring the double doors
    const sill = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.22, 1.85), goldMat);
    sill.position.set(0, -2.26, 0.1);
    this.group.add(sill);

    // 2. Rotating Celestial Astrolabe Rings behind the Door
    this.astrolabe1 = new THREE.Mesh(
      new THREE.TorusGeometry(7.2, 0.14, 14, 96),
      goldMat
    );
    this.astrolabe1.position.set(0, 3.6, -0.8);
    this.group.add(this.astrolabe1);

    this.astrolabe2 = new THREE.Mesh(
      new THREE.TorusGeometry(8.5, 0.08, 10, 96),
      goldMat
    );
    this.astrolabe2.position.set(0, 3.6, -1.2);
    this.group.add(this.astrolabe2);

    // 3. Swirling GLSL Golden Energy Portal Halo
    this.energyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.25 },
        uColorPrimary: { value: new THREE.Color('#ffe291') },
        uColorSecondary: { value: new THREE.Color('#9e52ff') },
      },
      vertexShader: portalRingVertexShader,
      fragmentShader: portalRingFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.energyHalo = new THREE.Mesh(new THREE.PlaneGeometry(21, 21), this.energyMat);
    this.energyHalo.position.set(0, 3.6, -0.6);
    this.group.add(this.energyHalo);

    // 4. Twin Hinged Double Door Leaves (realistic pivot at outer edges!)
    const leafWidth = 4.12;
    const leafHeight = 11.4;
    const leafDepth = 0.38;

    const buildLeaf = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side === 'left' ? -leafWidth : leafWidth, 3.55, 0.18);

      const leafMat = new THREE.MeshStandardMaterial({
        map: createChosenDoorLeafTexture(side),
        metalness: 0.72,
        roughness: 0.28,
        roughnessMap: brushedMap,
        emissive: new THREE.Color('#2a150a'),
        emissiveIntensity: 0.15,
      });

      const leafMesh = new THREE.Mesh(new THREE.BoxGeometry(leafWidth, leafHeight, leafDepth), leafMat);
      leafMesh.position.set(side === 'left' ? leafWidth / 2 : -leafWidth / 2, 0, 0);
      pivot.add(leafMesh);

      // Glowing ancient runes overlay hovering 0.015 units above the front surface
      const runeMat = new THREE.MeshBasicMaterial({
        map: createChosenDoorRuneTexture(side),
        transparent: true,
        opacity: 0.25,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const runePlane = new THREE.Mesh(new THREE.PlaneGeometry(leafWidth, leafHeight), runeMat);
      runePlane.position.set(side === 'left' ? leafWidth / 2 : -leafWidth / 2, 0, leafDepth / 2 + 0.02);
      pivot.add(runePlane);

      // Ornate glowing ring handle
      const handleMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#ffda75'),
        metalness: 0.96,
        roughness: 0.14,
        emissive: new THREE.Color('#ffbd3b'),
        emissiveIntensity: 0.3,
      });
      const handlePivot = new THREE.Group();
      const hx = side === 'left' ? leafWidth - 0.85 : -leafWidth + 0.85;
      handlePivot.position.set(hx, -0.2, leafDepth / 2 + 0.18);

      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), handleMat);
      handlePivot.add(boss);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 12, 28), handleMat);
      ring.position.set(0, -0.24, 0.08);
      handlePivot.add(ring);
      pivot.add(handlePivot);

      return { pivot, runeMat, handleMat, handlePivot };
    };

    this.leftLeaf = buildLeaf('left');
    this.rightLeaf = buildLeaf('right');
    this.group.add(this.leftLeaf.pivot, this.rightLeaf.pivot);

    // Central luminous seam glow pulsing before opening
    this.seamGlowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fff2be').multiplyScalar(1.4),
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const seamGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.24, leafHeight), this.seamGlowMat);
    seamGlow.position.set(0, 3.55, 0.42);
    this.group.add(seamGlow);

    // 5. Blinding Golden Light Portal Sheet sitting inside doorway
    this.portalCoreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fff4d0').multiplyScalar(1.35),
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    });
    this.portalCore = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 12.2), this.portalCoreMat);
    this.portalCore.position.set(0, 3.55, -0.32);
    this.group.add(this.portalCore);

    // Volumetric light beam bursting straight forward out of the opening doors
    this.burstRayMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColorA: { value: new THREE.Color('#fff0bd') },
        uColorB: { value: new THREE.Color('#ffaa33') },
      },
      vertexShader: rayVertexShader,
      fragmentShader: rayFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const burstCone = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 12.5, 36, 32, 1, true), this.burstRayMat);
    burstCone.rotation.x = Math.PI / 2;
    burstCone.position.set(0, 3.55, 17);
    this.group.add(burstCone);

    // 6. 3,200 Outward-Exploding Golden Particles when the door opens
    this.burstCount = 3200;
    const bPos = new Float32Array(this.burstCount * 3);
    this.bVel = new Float32Array(this.burstCount * 3);
    const bSize = new Float32Array(this.burstCount);
    const bPhase = new Float32Array(this.burstCount);
    const bCol = new Float32Array(this.burstCount * 3);

    const sparkColors = ['#fffbe6', '#ffe38a', '#ffb845', '#d79bff', '#ffffff'];
    for (let i = 0; i < this.burstCount; i++) {
      bPos[i * 3] = (Math.random() - 0.5) * 6.5;
      bPos[i * 3 + 1] = 3.55 + (Math.random() - 0.5) * 9.5;
      bPos[i * 3 + 2] = 0.0;

      // Explode forward toward camera & radially outward
      const angle = Math.random() * Math.PI * 2;
      const spread = 4 + Math.random() * 24;
      this.bVel[i * 3] = Math.cos(angle) * spread;
      this.bVel[i * 3 + 1] = Math.sin(angle) * spread * 0.85;
      this.bVel[i * 3 + 2] = 10 + Math.random() * 38;

      bSize[i] = 0.55 + Math.random() * 1.9;
      bPhase[i] = Math.random() * Math.PI * 2;
      const c = new THREE.Color(sparkColors[Math.floor(Math.random() * sparkColors.length)]);
      bCol[i * 3] = c.r;
      bCol[i * 3 + 1] = c.g;
      bCol[i * 3 + 2] = c.b;
    }

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    bGeo.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));
    bGeo.setAttribute('aPhase', new THREE.BufferAttribute(bPhase, 1));
    bGeo.setAttribute('aColor', new THREE.BufferAttribute(bCol, 3));
    this.burstMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uOpacity: { value: 0 },
      },
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.burstPoints = new THREE.Points(bGeo, this.burstMat);
    this.group.add(this.burstPoints);

    // 7. Hero Lights framing the Chosen Door
    this.keyLight = new THREE.PointLight('#ffd685', 12, 55, 1.3);
    this.keyLight.position.set(0, 8, 12);
    this.group.add(this.keyLight);

    this.rimLight = new THREE.PointLight('#9e52ff', 10, 52, 1.4);
    this.rimLight.position.set(-10, 6, 4);
    this.group.add(this.rimLight);

    this.portalLight = new THREE.PointLight('#ffdf88', 0, 90, 1.2);
    this.portalLight.position.set(0, 4, 2.5);
    this.group.add(this.portalLight);
  }

  update(time) {
    this.energyMat.uniforms.uTime.value = time;
    this.energyMat.uniforms.uIntensity.value = this.state.energyIntensity;
    this.burstRayMat.uniforms.uTime.value = time;
    this.burstMat.uniforms.uTime.value = time;

    // Majestic slow counter-rotating astrolabe rings
    this.astrolabe1.rotation.z = time * 0.14 + this.state.doorOpen * 1.4;
    this.astrolabe2.rotation.z = -time * 0.09 - this.state.doorOpen * 1.8;

    // Glowing ancient runes sweeping up in brightness
    const rGlow = this.state.runeGlow;
    const pulse = 0.88 + 0.12 * Math.sin(time * 3.1);
    this.leftLeaf.runeMat.opacity = Math.min(1, rGlow * pulse);
    this.rightLeaf.runeMat.opacity = Math.min(1, rGlow * pulse);

    // Seam glow intensifies before unlocking
    this.seamGlowMat.opacity = Math.min(1, this.state.runeGlow * 0.7 + this.state.handleGlow * 0.8);

    // Handles ignite like molten gold
    const hGlow = this.state.handleGlow;
    this.leftLeaf.handleMat.emissiveIntensity = 0.3 + hGlow * 2.8;
    this.rightLeaf.handleMat.emissiveIntensity = 0.3 + hGlow * 2.8;
    this.leftLeaf.handlePivot.rotation.z = -hGlow * 0.25;
    this.rightLeaf.handlePivot.rotation.z = hGlow * 0.25;

    // Heavy realistic double-door swing inward away from camera
    const open = this.state.doorOpen;
    const openAngle = open * (Math.PI * 0.62);
    this.leftLeaf.pivot.rotation.y = openAngle;
    this.rightLeaf.pivot.rotation.y = -openAngle;

    // Blinding golden interior light & volumetric forward shaft
    const burst = this.state.lightBurst;
    this.portalCoreMat.opacity = Math.min(0.9, burst);
    this.burstRayMat.uniforms.uOpacity.value = burst * 0.44;
    this.portalLight.intensity = burst * 42;

    // Exploding golden particle burst
    const ex = this.state.explosion;
    this.burstPoints.visible = ex > 0.001 && ex < 1.0;
    if (this.burstPoints.visible) {
      const pos = this.burstPoints.geometry.attributes.position.array;
      const t = Math.pow(ex, 0.78) * 1.45;
      for (let i = 0; i < this.burstCount; i++) {
        const i3 = i * 3;
        pos[i3] = this.bVel[i3] * t;
        pos[i3 + 1] = 3.55 + this.bVel[i3 + 1] * t - 1.2 * t * t * 0.4;
        pos[i3 + 2] = this.bVel[i3 + 2] * t;
      }
      this.burstPoints.geometry.attributes.position.needsUpdate = true;
      this.burstMat.uniforms.uOpacity.value = Math.sin(ex * Math.PI) * 1.25;
    }
  }

  setPixelRatio(pr) {
    this.burstMat.uniforms.uPixelRatio.value = pr;
  }
}
