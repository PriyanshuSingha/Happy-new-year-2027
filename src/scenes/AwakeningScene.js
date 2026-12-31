import * as THREE from 'three';
import {
  particleVertexShader,
  particleFragmentShader,
  rayVertexShader,
  rayFragmentShader,
} from '../shaders/particleShader.js';

/**
 * SCENE 1: THE AWAKENING (0 - 5s)
 * Absolute darkness -> single golden particle seed -> thousands of swirling stardust
 * particles -> mysterious floating golden staircase bathed in volumetric light rays.
 */
export class AwakeningScene {
  constructor(brushedMap) {
    this.group = new THREE.Group();
    this.group.position.set(0, 0, 0);

    // State driven by master GSAP timeline
    this.state = {
      sparkScale: 0.0,
      gather: 0.0,       // 0 = tight center seed, 1 = vast cosmic spiral
      stairsReveal: 0.0, // 0 = hidden, 1 = glowing golden staircase visible
      raysOpacity: 0.0,
    };

    // 1. Center Seed Star Spark
    const seedGeo = new THREE.SphereGeometry(0.18, 24, 24);
    const seedMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fff5d0').multiplyScalar(1.55),
      transparent: true,
      opacity: 1,
    });
    this.seed = new THREE.Mesh(seedGeo, seedMat);
    this.seed.position.set(0, 0.2, -6);
    this.group.add(this.seed);

    // Seed glowing halo sprite
    const haloMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 1 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      },
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const singleGeo = new THREE.BufferGeometry();
    singleGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.2, -6], 3));
    singleGeo.setAttribute('aSize', new THREE.Float32BufferAttribute([3.8], 1));
    singleGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute([0], 1));
    singleGeo.setAttribute('aColor', new THREE.Float32BufferAttribute([1.0, 0.86, 0.48], 3));
    this.seedHalo = new THREE.Points(singleGeo, haloMat);
    this.group.add(this.seedHalo);

    // 2. Cosmic Gathering Stardust (2,800 particles spiraling outward into depth)
    this.particleCount = 2800;
    const positions = new Float32Array(this.particleCount * 3);
    this.baseSeeds = new Float32Array(this.particleCount * 3);
    this.targetCosmos = new Float32Array(this.particleCount * 3);
    this.speeds = new Float32Array(this.particleCount);
    const sizes = new Float32Array(this.particleCount);
    const phases = new Float32Array(this.particleCount);
    const colors = new Float32Array(this.particleCount * 3);

    const palette = [
      new THREE.Color('#fff2c4'),
      new THREE.Color('#f0c259'),
      new THREE.Color('#d290ff'),
      new THREE.Color('#7ca8ff'),
      new THREE.Color('#ffda85'),
    ];

    for (let i = 0; i < this.particleCount; i++) {
      // Seed clustered tightly around origin spark
      const sr = Math.pow(Math.random(), 2.2) * 0.45;
      const st = Math.random() * Math.PI * 2;
      const sp = Math.acos(2 * Math.random() - 1);
      this.baseSeeds[i * 3] = sr * Math.sin(sp) * Math.cos(st);
      this.baseSeeds[i * 3 + 1] = 0.2 + sr * Math.cos(sp);
      this.baseSeeds[i * 3 + 2] = -6 + sr * Math.sin(sp) * Math.sin(st);

      // Expanded cosmic spiral tunnel
      const arm = (i % 3) * ((Math.PI * 2) / 3);
      const radius = 1.6 + Math.pow(Math.random(), 0.72) * 24;
      const angle = arm + radius * 0.28 + (Math.random() - 0.5) * 2.2;
      const depth = 6 - Math.random() * 52;
      this.targetCosmos[i * 3] = Math.cos(angle) * radius;
      this.targetCosmos[i * 3 + 1] = Math.sin(angle) * radius * 0.72 + (Math.random() - 0.5) * 6;
      this.targetCosmos[i * 3 + 2] = depth;

      positions[i * 3] = this.baseSeeds[i * 3];
      positions[i * 3 + 1] = this.baseSeeds[i * 3 + 1];
      positions[i * 3 + 2] = this.baseSeeds[i * 3 + 2];

      sizes[i] = Math.random() * 1.45 + 0.35;
      phases[i] = Math.random() * Math.PI * 2;
      this.speeds[i] = 0.25 + Math.random() * 0.75;

      const c = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    pGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    pGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.particlesMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uOpacity: { value: 0.72 },
      },
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.particles = new THREE.Points(pGeo, this.particlesMat);
    this.group.add(this.particles);

    // 3. Mysterious Floating Golden Staircase ascending toward the Infinite Corridor
    this.stairGroup = new THREE.Group();
    this.stairGroup.position.set(0, -3.2, -16);
    this.goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f0c25c'),
      metalness: 0.92,
      roughness: 0.22,
      roughnessMap: brushedMap,
      emissive: new THREE.Color('#8f5d14'),
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0,
    });
    this.stepGlowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffe8a3').multiplyScalar(1.12),
      transparent: true,
      opacity: 0,
    });

    const stepCount = 26;
    this.steps = [];
    const stepGeo = new THREE.BoxGeometry(5.6, 0.22, 1.05);
    const lipGeo = new THREE.BoxGeometry(5.68, 0.045, 0.06);
    const postGeo = new THREE.CylinderGeometry(0.04, 0.055, 1.55, 8);

    for (let i = 0; i < stepCount; i++) {
      const sWrap = new THREE.Group();
      const widthScale = 1 - i * 0.012;
      const step = new THREE.Mesh(stepGeo, this.goldMat);
      step.scale.x = widthScale;
      sWrap.add(step);

      // Luminous leading edge strip on every step
      const lip = new THREE.Mesh(lipGeo, this.stepGlowMat);
      lip.scale.x = widthScale;
      lip.position.set(0, 0.11, 0.52);
      sWrap.add(lip);

      // Graceful balustrade posts flanking the stairs
      if (i % 2 === 0) {
        [-2.62 * widthScale, 2.62 * widthScale].forEach((px) => {
          const post = new THREE.Mesh(postGeo, this.goldMat);
          post.position.set(px, 0.85, 0);
          sWrap.add(post);

          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.09, 10, 10),
            this.stepGlowMat
          );
          orb.position.set(px, 1.66, 0);
          sWrap.add(orb);
        });
      }

      // Gentle regal curve rising straight toward the portal horizon
      const z = -i * 1.15;
      const y = i * 0.34;
      const x = Math.sin(i * 0.14) * 0.35;
      sWrap.position.set(x, y, z);
      sWrap.userData.baseY = y;
      sWrap.userData.idx = i;
      this.stairGroup.add(sWrap);
      this.steps.push(sWrap);
    }

    // Sweeping arched golden halo crown waiting at top of the staircase
    const crownGeo = new THREE.TorusGeometry(4.2, 0.14, 16, 64, Math.PI);
    this.crownArch = new THREE.Mesh(crownGeo, this.goldMat);
    this.crownArch.position.set(0, stepCount * 0.34 + 0.5, -stepCount * 1.15 - 1.0);
    this.stairGroup.add(this.crownArch);

    this.group.add(this.stairGroup);

    // 4. Dramatic Volumetric God-Ray Cones behind the Golden Staircase
    this.rayMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColorA: { value: new THREE.Color('#ffcf6e') },
        uColorB: { value: new THREE.Color('#7a3fe0') },
      },
      vertexShader: rayVertexShader,
      fragmentShader: rayFragmentShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const rayGeo = new THREE.ConeGeometry(16, 38, 32, 1, true);
    this.rayCone = new THREE.Mesh(rayGeo, this.rayMat);
    this.rayCone.position.set(0, 8, -42);
    this.rayCone.rotation.x = Math.PI * 0.36;
    this.group.add(this.rayCone);

    // Secondary cosmic volumetric fan rays
    const fanGeo = new THREE.PlaneGeometry(34, 24);
    this.rayFan = new THREE.Mesh(fanGeo, this.rayMat);
    this.rayFan.position.set(0, 5.5, -45);
    this.group.add(this.rayFan);

    // Soft local lights illuminating the metallic gold stairs
    this.warmLight = new THREE.PointLight('#ffd27a', 0, 55, 1.5);
    this.warmLight.position.set(0, 8, -32);
    this.group.add(this.warmLight);

    this.violetLight = new THREE.PointLight('#8b52ff', 0, 48, 1.5);
    this.violetLight.position.set(-10, 4, -18);
    this.group.add(this.violetLight);
  }

  update(time) {
    this.particlesMat.uniforms.uTime.value = time;
    this.seedHalo.material.uniforms.uTime.value = time;
    this.rayMat.uniforms.uTime.value = time;

    // Seed spark pulse & scale
    const pulse = 1 + Math.sin(time * 5.2) * 0.14;
    this.seed.scale.setScalar(Math.max(0.001, this.state.sparkScale * pulse));
    this.seed.visible = this.state.sparkScale > 0.01;
    this.seedHalo.visible = this.state.sparkScale > 0.01;
    this.seedHalo.material.uniforms.uOpacity.value = Math.min(0.68, this.state.sparkScale * 0.95) * (1 - this.state.stairsReveal * 0.8);

    // Morph particles from center seed out into swirling cosmic universe
    const pos = this.particles.geometry.attributes.position.array;
    const g = this.state.gather;
    const easeG = g < 0.5 ? 2 * g * g : 1 - Math.pow(-2 * g + 2, 2) / 2;
    for (let i = 0; i < this.particleCount; i++) {
      const i3 = i * 3;
      const sx = this.baseSeeds[i3];
      const sy = this.baseSeeds[i3 + 1];
      const sz = this.baseSeeds[i3 + 2];

      const swirl = time * 0.14 * this.speeds[i] * easeG;
      const tx = this.targetCosmos[i3];
      const ty = this.targetCosmos[i3 + 1];
      const rx = tx * Math.cos(swirl) - ty * Math.sin(swirl);
      const ry = tx * Math.sin(swirl) + ty * Math.cos(swirl);
      const rz = this.targetCosmos[i3 + 2];

      pos[i3] = sx + (rx - sx) * easeG;
      pos[i3 + 1] = sy + (ry - sy) * easeG;
      pos[i3 + 2] = sz + (rz - sz) * easeG;
    }
    this.particles.geometry.attributes.position.needsUpdate = true;

    // Staircase progressive reveal with graceful floating drift
    const rev = this.state.stairsReveal;
    this.goldMat.opacity = rev;
    this.stepGlowMat.opacity = rev * 0.92;
    this.goldMat.emissiveIntensity = 0.16 + rev * 0.22;
    this.warmLight.intensity = rev * 8.5;
    this.violetLight.intensity = rev * 5.0;
    this.rayMat.uniforms.uOpacity.value = this.state.raysOpacity;

    this.steps.forEach((s) => {
      const idx = s.userData.idx;
      const wave = Math.sin(time * 1.4 - idx * 0.25) * 0.08 * rev;
      const drop = (1 - rev) * (1.8 + idx * 0.09);
      s.position.y = s.userData.baseY + wave - drop;
    });
  }

  setPixelRatio(pr) {
    this.particlesMat.uniforms.uPixelRatio.value = pr;
    this.seedHalo.material.uniforms.uPixelRatio.value = pr;
  }
}
