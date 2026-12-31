import * as THREE from 'three';
import { createDoorPanelTexture, createCorridorFloorTexture } from '../utils/textures.js';
import { particleVertexShader, particleFragmentShader } from '../shaders/particleShader.js';

/**
 * SCENE 2: THE INFINITE CORRIDOR (5 - 12s)
 * Colossal surreal hall lined with literally 365 magical 3D doors in jewel-toned
 * lacquers, glowing edges, carved arcane symbols, metallic gold frames, arched
 * vaults, reflective obsidian-marble floor & volumetric violet/gold light.
 */
export class CorridorScene {
  constructor(brushedMap) {
    this.group = new THREE.Group();
    // Positioned seamlessly beyond the Awakening staircase along -Z
    this.group.position.set(0, 0, -56);
    this.corridorLength = 152;
    this.halfWidth = 8.4;

    // Rich royal jewel-tone palettes representing 365 unique moods/days
    const themes = [
      { base: '#1e1040', accent: '#3d1e72', glow: '#f5cb6e', em: '#7b43e0' }, // Royal Amethyst
      { base: '#0c1f42', accent: '#1a3f78', glow: '#ffd98a', em: '#3d7eff' }, // Cosmic Sapphire
      { base: '#0b2c2a', accent: '#16524c', glow: '#ffe196', em: '#26b89e' }, // Emerald Myst
      { base: '#380f22', accent: '#681d3e', glow: '#ffcf7a', em: '#d64c82' }, // Burgundy Rose
      { base: '#1e182e', accent: '#3e2d52', glow: '#fff0be', em: '#c99b44' }, // Midnight Gold
      { base: '#2b1c12', accent: '#52341c', glow: '#ffe49e', em: '#e09638' }, // Antique Bronze
      { base: '#181448', accent: '#2f2978', glow: '#b8d4ff', em: '#6b75ff' }, // Astral Indigo
      { base: '#2e1636', accent: '#582864', glow: '#ffd4e5', em: '#b052c4' }, // Nebula Orchid
    ];

    // Pre-generate textured panel materials for crisp visual richness
    this.panelMats = themes.map((t, idx) => {
      const tex = createDoorPanelTexture({
        baseColor: t.base,
        accentColor: t.accent,
        glowColor: t.glow,
        variant: idx,
      });
      return new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.32,
        metalness: 0.42,
        emissive: new THREE.Color(t.em),
        emissiveIntensity: 0.24,
      });
    });

    // Metallic gold frame material
    this.frameMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#e8bc5c'),
      metalness: 0.92,
      roughness: 0.22,
      roughnessMap: brushedMap,
      emissive: new THREE.Color('#5a390a'),
      emissiveIntensity: 0.22,
    });

    // Subtle glowing door rim material
    this.glowEdgeMats = themes.map(
      (t) =>
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(t.glow).multiplyScalar(0.95),
          transparent: true,
          opacity: 0.56,
        })
    );

    // 1. Reflective Obsidian-Marble Corridor Floor
    const floorTex = createCorridorFloorTexture();
    const floorGeo = new THREE.PlaneGeometry(this.halfWidth * 2 + 8, this.corridorLength + 24);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.16,
      metalness: 0.72,
      envMapIntensity: 1.25,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -3.2, -this.corridorLength / 2);
    this.group.add(floor);

    // Reflective ceiling canopy
    const ceilGeo = new THREE.PlaneGeometry(this.halfWidth * 2 + 12, this.corridorLength + 24);
    const ceilMat = new THREE.MeshStandardMaterial({
      color: '#080412',
      roughness: 0.5,
      metalness: 0.4,
    });
    const ceil = new THREE.Mesh(ceilGeo, ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(0, 14.5, -this.corridorLength / 2);
    this.group.add(ceil);

    // 2. Monumental Vaulted Gold Arches running down the hall
    const archCount = 19;
    const archGeo = new THREE.TorusGeometry(this.halfWidth + 0.35, 0.26, 10, 40, Math.PI);
    const pillarGeo = new THREE.BoxGeometry(0.62, 10.2, 0.62);
    const archInst = new THREE.InstancedMesh(archGeo, this.frameMat, archCount);
    const pillarInst = new THREE.InstancedMesh(pillarGeo, this.frameMat, archCount * 2);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < archCount; i++) {
      const z = -i * (this.corridorLength / (archCount - 1));
      dummy.position.set(0, 6.2, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 0.92, 1);
      dummy.updateMatrix();
      archInst.setMatrixAt(i, dummy.matrix);

      [-this.halfWidth - 0.3, this.halfWidth + 0.3].forEach((px, sideIdx) => {
        dummy.position.set(px, 1.9, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pillarInst.setMatrixAt(i * 2 + sideIdx, dummy.matrix);
      });
    }
    archInst.instanceMatrix.needsUpdate = true;
    pillarInst.instanceMatrix.needsUpdate = true;
    this.group.add(archInst, pillarInst);

    // 3. LITERALLY 365 MAGICAL DOORS arranged across 3 majestic gallery tiers on both walls
    //    Tier 0 (floor level), Tier 1 (balcony mid level), Tier 2 (high celestial gallery)
    //    Plus floating upper halo doors creating infinite vertical & horizontal scale!
    const doorGeo = new THREE.BoxGeometry(2.05, 4.15, 0.14);
    const frameOuterGeo = new THREE.BoxGeometry(2.38, 4.48, 0.24);
    const glowTrimGeo = new THREE.BoxGeometry(2.22, 4.32, 0.06);
    const knobGeo = new THREE.SphereGeometry(0.085, 8, 8);

    const totalDoors = 365;
    // Bucket doors by theme (8 themes) for super-fast instanced drawing
    const buckets = Array.from({ length: themes.length }, () => []);
    const allFrames = [];
    const allKnobs = [];

    const rows = 61; // 61 stations * 2 sides * 3 tiers = 366 -> capped precisely at 365
    let placed = 0;
    for (let r = 0; r < rows && placed < totalDoors; r++) {
      const z = -1.5 - r * 2.48;
      for (let side = -1; side <= 1 && placed < totalDoors; side += 2) {
        for (let tier = 0; tier < 3 && placed < totalDoors; tier++) {
          placed++;
          const y = -1.05 + tier * 5.25;
          const x = side * (this.halfWidth - 0.1 + tier * 0.28);
          const rotY = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          const themeIdx = (placed * 3 + tier * 2 + r) % themes.length;
          // Subtle surreal tilt on upper gallery tiers for dreamlike grandeur
          const slightTilt = tier === 2 ? Math.sin(r * 0.7 + side) * 0.035 : 0;

          buckets[themeIdx].push({ x, y, z, rotY, slightTilt });
          allFrames.push({ x: x + side * 0.04, y, z, rotY, slightTilt });
          allKnobs.push({
            x: x - side * 0.14,
            y: y - 0.15,
            z: z + (side === -1 ? 0.65 : -0.65),
          });
        }
      }
    }

    // Build instanced door panels + glow rims per theme
    buckets.forEach((items, themeIdx) => {
      if (!items.length) return;
      const pInst = new THREE.InstancedMesh(doorGeo, this.panelMats[themeIdx], items.length);
      const gInst = new THREE.InstancedMesh(glowTrimGeo, this.glowEdgeMats[themeIdx], items.length);
      items.forEach((it, idx) => {
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.rotY, it.slightTilt);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pInst.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(it.x + (it.rotY > 0 ? 0.03 : -0.03), it.y, it.z);
        dummy.scale.set(1.01, 1.01, 1);
        dummy.updateMatrix();
        gInst.setMatrixAt(idx, dummy.matrix);
      });
      pInst.instanceMatrix.needsUpdate = true;
      gInst.instanceMatrix.needsUpdate = true;
      this.group.add(pInst, gInst);
    });

    // Gold frames for all 365 doors
    const fInst = new THREE.InstancedMesh(frameOuterGeo, this.frameMat, allFrames.length);
    allFrames.forEach((it, idx) => {
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(0, it.rotY, it.slightTilt);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fInst.setMatrixAt(idx, dummy.matrix);
    });
    fInst.instanceMatrix.needsUpdate = true;
    this.group.add(fInst);

    // Metallic golden doorknobs for all 365 doors
    const kInst = new THREE.InstancedMesh(knobGeo, this.frameMat, allKnobs.length);
    allKnobs.forEach((it, idx) => {
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      kInst.setMatrixAt(idx, dummy.matrix);
    });
    kInst.instanceMatrix.needsUpdate = true;
    this.group.add(kInst);

    // 4. Featured Hero Numbered Doors protruding cleanly ahead of wall (no Z-fighting)
    const heroNumbers = ['001', '088', '182', '275', '364'];
    heroNumbers.forEach((num, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const t = themes[i % themes.length];
      const tex = createDoorPanelTexture({
        baseColor: t.base,
        accentColor: t.accent,
        glowColor: '#ffe8a3',
        variant: i,
        dayLabel: `DAY ${num}`,
      });
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.24,
        metalness: 0.45,
        emissive: new THREE.Color(t.em),
        emissiveIntensity: 0.42,
      });
      const heroWrap = new THREE.Group();
      heroWrap.position.set(side * (this.halfWidth - 0.34), -1.05, -20 - i * 24);
      heroWrap.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.12, 4.22, 0.16), mat);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.44, 4.54, 0.22), this.frameMat);
      trim.position.z = -0.05;
      heroWrap.add(trim, panel);
      this.group.add(heroWrap);
    });

    // 5. Horizontal Luminous Golden Balcony Rails between tiers
    const railGeo = new THREE.BoxGeometry(0.16, 0.12, this.corridorLength + 4);
    const railGlowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffd980').multiplyScalar(1.4),
      transparent: true,
      opacity: 0.52,
    });
    [-1, 1].forEach((side) => {
      [1.55, 6.8].forEach((ry) => {
        const rail = new THREE.Mesh(railGeo, railGlowMat);
        rail.position.set(side * (this.halfWidth - 0.25), ry, -this.corridorLength / 2);
        this.group.add(rail);
      });
    });

    // 6. Floating Corridor Magic Motes & Lantern Lights
    const moteCount = 1100;
    const mPos = new Float32Array(moteCount * 3);
    const mSize = new Float32Array(moteCount);
    const mPhase = new Float32Array(moteCount);
    const mColor = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      mPos[i * 3] = (Math.random() - 0.5) * (this.halfWidth * 1.8);
      mPos[i * 3 + 1] = -2.4 + Math.random() * 14.5;
      mPos[i * 3 + 2] = -Math.random() * this.corridorLength;
      mSize[i] = 0.45 + Math.random() * 1.15;
      mPhase[i] = Math.random() * Math.PI * 2;
      const isGold = Math.random() > 0.35;
      const c = new THREE.Color(isGold ? '#ffdf88' : '#b27bff');
      mColor[i * 3] = c.r;
      mColor[i * 3 + 1] = c.g;
      mColor[i * 3 + 2] = c.b;
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    mGeo.setAttribute('aSize', new THREE.BufferAttribute(mSize, 1));
    mGeo.setAttribute('aPhase', new THREE.BufferAttribute(mPhase, 1));
    mGeo.setAttribute('aColor', new THREE.BufferAttribute(mColor, 3));
    this.motesMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uOpacity: { value: 0.62 },
      },
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.group.add(new THREE.Points(mGeo, this.motesMat));

    // Dramatic rhythmic alternating violet & gold corridor lighting
    this.lights = [];
    for (let i = 0; i < 6; i++) {
      const z = -12 - i * 24;
      const col = i % 2 === 0 ? '#9c5cff' : '#ffc857';
      const pt = new THREE.PointLight(col, 14, 42, 1.4);
      pt.position.set(i % 2 === 0 ? -3.2 : 3.2, 5.5, z);
      this.group.add(pt);
      this.lights.push(pt);
    }
  }

  update(time) {
    this.motesMat.uniforms.uTime.value = time;
    // Gentle mystical pulse on doorway rim aura
    this.panelMats.forEach((mat, i) => {
      mat.emissiveIntensity = 0.22 + 0.1 * Math.sin(time * 1.4 + i * 0.9);
    });
    this.lights.forEach((l, i) => {
      l.intensity = 7 + 2 * Math.sin(time * 1.6 + i * 1.2);
    });
  }

  setPixelRatio(pr) {
    this.motesMat.uniforms.uPixelRatio.value = pr;
  }
}
