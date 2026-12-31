import * as THREE from 'three';
import { create2027Group } from '../utils/numerals2027.js';
import { particleVertexShader, particleFragmentShader } from '../shaders/particleShader.js';

/**
 * SCENE 5: THE GRAND FINALE (28 - 40s+)
 * Thousands of golden particles swirl inward from a cosmic nebula and coalesce into
 * gigantic, beveled, metallic glowing 3D numbers "2027" floating high in the sky.
 * Followed by a dazzling golden shockwave ring and continuous organic 3D fireworks!
 */
export class FinaleScene {
  constructor(brushedMap, onFireworkBurst) {
    this.group = new THREE.Group();
    // Placed high above the sunrise realm so camera tilts majestically skyward!
    this.group.position.set(0, 48, -510);
    this.onFireworkBurst = onFireworkBurst;

    this.state = {
      coalesce: 0.0,     // 0 = swirling cosmic nebula, 1 = locked into 2027 silhouette
      solidReveal: 0.0,  // 0 = particles only, 1 = gleaming metallic 3D "2027"
      shockwave: 0.0,    // 0 -> 1 expanding gold burst ring
      haloGlow: 0.0,
    };

    // 1. Sculpted Razor-Sharp Metallic 3D "2027" Numerals with dark obsidian bevel backing
    this.goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e0aa3e'),
      metalness: 0.9,
      roughness: 0.24,
      roughnessMap: brushedMap,
      emissive: new THREE.Color('#422605'),
      emissiveIntensity: 0.14,
      transparent: true,
      opacity: 0,
    });
    this.trimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#160d0a'),
      metalness: 0.78,
      roughness: 0.34,
      emissive: new THREE.Color('#241206'),
      emissiveIntensity: 0.08,
      transparent: true,
      opacity: 0,
    });

    const { group: numGroup, samplePoints } = create2027Group(this.goldMat, this.trimMat);
    this.numGroup = numGroup;
    this.group.add(this.numGroup);

    // 2. 5,200 Golden Coalescing Morph Particles
    this.morphCount = 5200;
    this.targets = samplePoints(this.morphCount);
    this.starts = new Float32Array(this.morphCount * 3);
    const curPos = new Float32Array(this.morphCount * 3);
    const sizes = new Float32Array(this.morphCount);
    const phases = new Float32Array(this.morphCount);
    const colors = new Float32Array(this.morphCount * 3);

    const pal = ['#fffbe8', '#ffe38e', '#f5b841', '#c78cff', '#ffffff'];
    for (let i = 0; i < this.morphCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 6 + Math.random() * 24;
      const depth = (Math.random() - 0.5) * 26;
      this.starts[i * 3] = Math.cos(ang) * rad;
      this.starts[i * 3 + 1] = Math.sin(ang) * rad * 0.65;
      this.starts[i * 3 + 2] = depth;

      curPos[i * 3] = this.starts[i * 3];
      curPos[i * 3 + 1] = this.starts[i * 3 + 1];
      curPos[i * 3 + 2] = this.starts[i * 3 + 2];

      sizes[i] = 0.5 + Math.random() * 1.4;
      phases[i] = Math.random() * Math.PI * 2;
      const c = new THREE.Color(pal[Math.floor(Math.random() * pal.length)]);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const morphGeo = new THREE.BufferGeometry();
    morphGeo.setAttribute('position', new THREE.BufferAttribute(curPos, 3));
    morphGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    morphGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    morphGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.morphMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uOpacity: { value: 0.95 },
      },
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.morphPoints = new THREE.Points(morphGeo, this.morphMat);
    this.group.add(this.morphPoints);

    // 3. Expanding Golden Shockwave Ring when "2027" solidifies
    this.shockMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffeaad').multiplyScalar(1.2),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.shockRing = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.38, 96), this.shockMat);
    this.shockRing.position.z = -0.5;
    this.group.add(this.shockRing);

    // Delicate orbital halo rings framing 2027
    this.haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.045, 10, 96),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ffe08c').multiplyScalar(1.3),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.haloRing.rotation.x = Math.PI * 0.44;
    this.haloRing.rotation.y = 0.2;
    this.haloRing.position.z = -1.2;
    this.group.add(this.haloRing);

    // 4. Sculptural Studio Lighting for Crisp Metallic Bevels (NO front white glare!)
    this.sweepLight = new THREE.PointLight('#ffe299', 14, 38, 1.4);
    this.sweepLight.position.set(-7, 5, 9);
    this.group.add(this.sweepLight);

    this.rimLight = new THREE.PointLight('#8855ff', 14, 48, 1.3);
    this.rimLight.position.set(8, -4, -6);
    this.group.add(this.rimLight);

    this.keyFill = new THREE.DirectionalLight('#ffda91', 1.45);
    this.keyFill.position.set(-4, 6, 10);
    this.group.add(this.keyFill);

    this.backEdge = new THREE.DirectionalLight('#8caeff', 0.9);
    this.backEdge.position.set(6, -3, -10);
    this.group.add(this.backEdge);

    // 5. Realistic Multi-Burst 3D Fireworks System
    this.fireworks = [];
    this.fwTimer = 0;
    this.fireworksEnabled = false;
    this.fwPalettes = [
      ['#fff6d1', '#ffd063', '#ff9f2e'], // Champagne Gold Willow
      ['#f3dbff', '#b56bff', '#7a3cff'], // Royal Violet Chrysanthemum
      ['#d6ecff', '#6cb2ff', '#ffe08a'], // Cosmic Sapphire & Gold
      ['#ffe0ea', '#ff7aa8', '#fff2c4'], // Rose Pearl & Champagne
      ['#e6fff8', '#6cf2d8', '#ffd97a'], // Celestial Aqua & Gold
    ];
  }

  enableFireworks(enabled) {
    this.fireworksEnabled = enabled;
    if (enabled && this.fireworks.length === 0) {
      // Immediate celebratory opening volley flanking 2027!
      this.spawnFirework(-9.5, 4.2, -10, 0);
      this.spawnFirework(9.2, 5.1, -12, 1);
      setTimeout(() => {
        if (this.fireworksEnabled) this.spawnFirework(0, 7.6, -15, 2);
      }, 360);
    }
  }

  clearFireworks() {
    this.fireworks.forEach((fw) => {
      this.group.remove(fw.points);
      fw.points.geometry.dispose();
      fw.points.material.dispose();
    });
    this.fireworks = [];
  }

  spawnFirework(ox, oy, oz, palIdx = null) {
    const count = 190;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const col = new Float32Array(count * 3);

    const palette = this.fwPalettes[palIdx !== null ? palIdx % this.fwPalettes.length : Math.floor(Math.random() * this.fwPalettes.length)];
    const isWillow = Math.random() > 0.55;

    for (let i = 0; i < count; i++) {
      pos[i * 3] = ox;
      pos[i * 3 + 1] = oy;
      pos[i * 3 + 2] = oz;

      // Spherical Fibonacci-ish uniform burst
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = (isWillow ? 3.2 : 4.6) * (0.65 + Math.random() * 0.58);
      vel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      vel[i * 3 + 1] = Math.cos(phi) * speed;
      vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      size[i] = 0.75 + Math.random() * 1.1;
      phase[i] = Math.random() * Math.PI * 2;
      const c = new THREE.Color(palette[i % palette.length]);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uOpacity: { value: 1.0 },
      },
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geo, mat);
    this.group.add(points);
    this.fireworks.push({
      points,
      vel,
      age: 0,
      life: 2.3 + Math.random() * 1.1,
      drag: isWillow ? 0.962 : 0.955,
      gravity: isWillow ? 2.8 : 1.7,
    });

    if (this.onFireworkBurst) this.onFireworkBurst(0.1 + Math.random() * 0.08);
  }

  update(time, dt) {
    this.morphMat.uniforms.uTime.value = time;

    // 1. Coalesce swirling cosmic particles directly into 3D "2027"
    const c = this.state.coalesce;
    const ease = c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
    const pos = this.morphPoints.geometry.attributes.position.array;
    const swirlAmt = (1 - ease) * 1.8;

    for (let i = 0; i < this.morphCount; i++) {
      const i3 = i * 3;
      const sx = this.starts[i3];
      const sy = this.starts[i3 + 1];
      const sz = this.starts[i3 + 2];

      const ang = swirlAmt + time * 0.12 * (1 - ease);
      const rsx = sx * Math.cos(ang) - sz * Math.sin(ang);
      const rsz = sx * Math.sin(ang) + sz * Math.cos(ang);

      const tx = this.targets[i3];
      const ty = this.targets[i3 + 1];
      const tz = this.targets[i3 + 2];

      pos[i3] = rsx + (tx - rsx) * ease;
      pos[i3 + 1] = sy + (ty - sy) * ease;
      pos[i3 + 2] = rsz + (tz - rsz) * ease;
    }
    this.morphPoints.geometry.attributes.position.needsUpdate = true;

    // Fade surface particles cleanly away once solid "2027" forms so edges stay razor-sharp!
    this.morphMat.uniforms.uOpacity.value = Math.max(0.06, 0.72 * (1 - Math.pow(this.state.solidReveal, 0.85)));

    // 2. Solid metallic 3D "2027" reveal & crisp moving bevel gleam
    const sr = this.state.solidReveal;
    this.goldMat.opacity = sr;
    this.trimMat.opacity = sr * 0.96;
    this.numGroup.visible = sr > 0.01;
    this.numGroup.position.y = Math.sin(time * 0.9) * 0.18;
    this.numGroup.rotation.y = Math.sin(time * 0.42) * 0.055;

    // Gentle angled moving highlight sweeping cleanly across gold bevels
    this.sweepLight.position.x = Math.sin(time * 0.75) * 11;
    this.sweepLight.position.y = Math.cos(time * 0.52) * 3.5 + 3.2;
    this.sweepLight.intensity = 10 + sr * 9;

    // 3. Expanding shockwave flash ring
    const sw = this.state.shockwave;
    this.shockRing.visible = sw > 0.001 && sw < 1.0;
    if (this.shockRing.visible) {
      const sc = 0.5 + sw * 18;
      this.shockRing.scale.setScalar(sc);
      this.shockMat.opacity = Math.pow(1 - sw, 1.5) * 0.9;
    }

    // Subtle royal orbital ring behind 2027 (gentle, never washes out digits)
    this.haloRing.material.opacity = this.state.haloGlow * 0.24;
    this.haloRing.rotation.z = time * 0.16;

    // 4. Ongoing organic fireworks
    if (this.fireworksEnabled) {
      this.fwTimer -= dt;
      if (this.fwTimer <= 0) {
        this.fwTimer = 0.72 + Math.random() * 0.9;
        const side = Math.random() > 0.5 ? 1 : -1;
        const fx = side * (4.5 + Math.random() * 9.5) + (Math.random() - 0.5) * 3;
        const fy = 2.0 + Math.random() * 7.5;
        const fz = -9 - Math.random() * 14;
        this.spawnFirework(fx, fy, fz);
      }
    }

    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.age += dt;
      const p = fw.points.geometry.attributes.position.array;
      const v = fw.vel;
      const count = v.length / 3;
      const norm = fw.age / fw.life;

      for (let j = 0; j < count; j++) {
        const j3 = j * 3;
        v[j3] *= fw.drag;
        v[j3 + 1] = v[j3 + 1] * fw.drag - fw.gravity * dt;
        v[j3 + 2] *= fw.drag;
        p[j3] += v[j3] * dt;
        p[j3 + 1] += v[j3 + 1] * dt;
        p[j3 + 2] += v[j3 + 2] * dt;
      }
      fw.points.geometry.attributes.position.needsUpdate = true;
      fw.points.material.uniforms.uTime.value = time;
      fw.points.material.uniforms.uOpacity.value = Math.max(0, 1 - Math.pow(norm, 1.45));

      if (fw.age >= fw.life) {
        this.group.remove(fw.points);
        fw.points.geometry.dispose();
        fw.points.material.dispose();
        this.fireworks.splice(i, 1);
      }
    }
  }

  setPixelRatio(pr) {
    this.morphMat.uniforms.uPixelRatio.value = pr;
  }
}
