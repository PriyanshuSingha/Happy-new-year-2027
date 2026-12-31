import * as THREE from 'three';
import { createCloudTexture } from '../utils/textures.js';
import { oceanVertexShader, oceanFragmentShader } from '../shaders/portalShader.js';
import { particleVertexShader, particleFragmentShader } from '../shaders/particleShader.js';

/**
 * SCENE 4: BEYOND THE DOOR (19 - 28s)
 * Breathtaking fantasy universe revealed when flying through the Chosen Door:
 * floating islands above magical volumetric clouds, cascading waterfalls,
 * glowing golden/crystal forests, majestic mountain silhouettes, a futuristic
 * golden sky-city citadel, shimmering ocean reflecting the golden sunrise,
 * and drifting stardust particles.
 */
export class FantasyWorldScene {
  constructor(brushedMap) {
    this.group = new THREE.Group();
    // Placed spatially in its own realm so camera emerges cleanly out of the golden flash
    this.group.position.set(0, 0, -400);

    this.sunDir = new THREE.Vector3(0, 0.16, -1).normalize();

    this.goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#f5cb6e'),
      metalness: 0.9,
      roughness: 0.22,
      roughnessMap: brushedMap,
      emissive: new THREE.Color('#996214'),
      emissiveIntensity: 0.28,
    });

    this.rockMat = new THREE.MeshStandardMaterial({
      color: '#2c2240',
      roughness: 0.88,
      metalness: 0.14,
      flatShading: true,
    });

    this.meadowMat = new THREE.MeshStandardMaterial({
      color: '#284a45',
      roughness: 0.75,
      metalness: 0.08,
      emissive: '#103628',
      emissiveIntensity: 0.28,
      flatShading: true,
    });

    this.crystalTreeMat = new THREE.MeshStandardMaterial({
      color: '#ffd98a',
      emissive: '#ffaa38',
      emissiveIntensity: 0.58,
      roughness: 0.25,
      metalness: 0.2,
    });

    this.cyanTreeMat = new THREE.MeshStandardMaterial({
      color: '#8cf0e0',
      emissive: '#28b8a8',
      emissiveIntensity: 0.48,
      roughness: 0.3,
    });

    // 1. Glistening Fantasy Ocean stretching to the golden horizon
    const oceanGeo = new THREE.PlaneGeometry(580, 580, 72, 72);
    oceanGeo.rotateX(-Math.PI / 2);
    this.oceanMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: this.sunDir },
        uDeepColor: { value: new THREE.Color('#0c1836') },
        uSkyColor: { value: new THREE.Color('#4a3066') },
        uSunColor: { value: new THREE.Color('#ffd07a') },
        uOpacity: { value: 0.96 },
      },
      vertexShader: oceanVertexShader,
      fragmentShader: oceanFragmentShader,
      transparent: true,
    });
    const ocean = new THREE.Mesh(oceanGeo, this.oceanMat);
    ocean.position.set(0, -18, -95);
    this.group.add(ocean);

    // 2. Majestic Horizon Mountain Ranges framing the sunrise valley
    this.buildMountains();

    // 3. Sculptural Floating Islands + Glowing Forests + Waterfalls
    this.islands = [];
    this.waterfalls = [];
    const islandSpecs = [
      // Grand Central Sky-City Citadel Island (hero focal point!)
      { pos: [0, 4, -82], scale: 1.9, hasCity: true, hasWaterfall: true },
      // Flanking foreground & mid islands creating parallax depth
      { pos: [-26, 2, -48], scale: 1.15, hasCity: false, hasWaterfall: true },
      { pos: [28, 7, -56], scale: 1.25, hasCity: false, hasWaterfall: true },
      { pos: [-38, 12, -108], scale: 1.4, hasCity: true, hasWaterfall: false },
      { pos: [42, 10, -118], scale: 1.5, hasCity: true, hasWaterfall: false },
      { pos: [-16, 16, -135], scale: 0.85, hasCity: false, hasWaterfall: false },
      { pos: [20, 22, -148], scale: 0.95, hasCity: false, hasWaterfall: false },
      { pos: [-54, -2, -78], scale: 0.95, hasCity: false, hasWaterfall: false },
      { pos: [52, -3, -84], scale: 0.9, hasCity: false, hasWaterfall: false },
    ];
    islandSpecs.forEach((spec, idx) => this.buildFloatingIsland(spec, idx));

    // 4. Soft Magical Volumetric Cloud Sea around island bases
    this.buildClouds();

    // 5. Shimmering Golden Fireflies & Rising Stardust
    this.buildFireflies();

    // 6. Lighting: Golden Sunrise Key + Royal Violet Fill
    this.sunLight = new THREE.DirectionalLight('#ffd691', 1.85);
    this.sunLight.position.set(0, 24, -180);
    this.group.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight('#c4a0ff', '#1b2042', 0.78);
    this.group.add(this.hemiLight);

    this.cityLight = new THREE.PointLight('#ffd27a', 16, 95, 1.2);
    this.cityLight.position.set(0, 18, -76);
    this.group.add(this.cityLight);
  }

  buildMountains() {
    const mtnMat = new THREE.MeshStandardMaterial({
      color: '#20183a',
      roughness: 0.85,
      metalness: 0.16,
      flatShading: true,
    });
    const peakCount = 26;
    for (let i = 0; i < peakCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const spread = 42 + Math.random() * 140;
      const x = side * spread;
      const z = -155 - Math.random() * 110;
      const height = 34 + Math.random() * 68;
      const radius = 22 + Math.random() * 28;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 6), mtnMat);
      cone.position.set(x, -18 + height * 0.42, z);
      cone.rotation.y = Math.random() * Math.PI;
      this.group.add(cone);

      // Sun-kissed golden peak rim cap
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 0.36, height * 0.28, 6),
        this.goldMat
      );
      cap.position.set(x, -18 + height * 0.78, z);
      cap.rotation.y = cone.rotation.y;
      this.group.add(cap);
    }
  }

  buildFloatingIsland({ pos, scale, hasCity, hasWaterfall }, idx) {
    const isl = new THREE.Group();
    isl.position.set(...pos);
    isl.scale.setScalar(scale);

    // Sculpted inverted jagged mountain underside
    const bodyGeo = new THREE.ConeGeometry(7.2, 10.5, 9, 2);
    const bp = bodyGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const y = bp.getY(i);
      if (y < 4.5) {
        bp.setX(i, bp.getX(i) * (0.78 + Math.random() * 0.42));
        bp.setZ(i, bp.getZ(i) * (0.78 + Math.random() * 0.42));
      }
    }
    bodyGeo.computeVertexNormals();
    const body = new THREE.Mesh(bodyGeo, this.rockMat);
    body.rotation.x = Math.PI;
    body.position.y = -5.2;
    isl.add(body);

    // Lush emerald plateau crown
    const top = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7.0, 1.15, 11), this.meadowMat);
    top.position.y = 0;
    isl.add(top);

    // Magical glowing gold levitation ring encircling the island
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(8.2, 0.08, 8, 48),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color('#ffd980').multiplyScalar(1.3),
        transparent: true,
        opacity: 0.55,
      })
    );
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = -1.6;
    isl.add(haloRing);

    // Glowing Fantasy Trees (crystal gold & luminous jade)
    const treeCount = hasCity ? 10 : 18;
    for (let t = 0; t < treeCount; t++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = (hasCity ? 3.8 : 0.8) + Math.random() * (hasCity ? 2.6 : 5.4);
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.14, 1.1, 6),
        this.rockMat
      );
      trunk.position.y = 0.55;
      tree.add(trunk);

      const mat = t % 3 === 0 ? this.cyanTreeMat : this.crystalTreeMat;
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.55 + Math.random() * 0.35, 1.7 + Math.random() * 0.8, 6), mat);
      canopy.position.y = 1.65;
      tree.add(canopy);
      tree.position.set(Math.cos(ang) * rad, 0.55, Math.sin(ang) * rad);
      tree.scale.setScalar(0.75 + Math.random() * 0.55);
      isl.add(tree);
    }

    // Futuristic Golden Sky-City Citadel
    if (hasCity) {
      const city = new THREE.Group();
      city.position.y = 0.6;
      const towerCount = idx === 0 ? 11 : 6;
      for (let i = 0; i < towerCount; i++) {
        const isCenter = i === 0;
        const h = isCenter ? 13.5 : 3.5 + Math.random() * 6.5;
        const w = isCenter ? 1.65 : 0.65 + Math.random() * 0.65;
        const ang = (i / Math.max(1, towerCount - 1)) * Math.PI * 2;
        const rad = isCenter ? 0 : 1.9 + Math.random() * 2.2;

        const spire = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.25, w, h, 8), this.goldMat);
        spire.position.set(Math.cos(ang) * rad, h / 2, Math.sin(ang) * rad);
        city.add(spire);

        // Luminous sky-tower beacon orb
        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(w * 0.22, 10, 10),
          new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1c2').multiplyScalar(2.0) })
        );
        beacon.position.set(Math.cos(ang) * rad, h + 0.35, Math.sin(ang) * rad);
        city.add(beacon);
      }

      // Iconic floating royal golden sky-ring circling the main citadel spire
      if (idx === 0) {
        const skyHalo = new THREE.Mesh(
          new THREE.TorusGeometry(3.8, 0.14, 12, 64),
          this.goldMat
        );
        skyHalo.position.set(0, 9.2, 0);
        skyHalo.rotation.x = Math.PI * 0.42;
        city.add(skyHalo);
        this.citadelHalo = skyHalo;
      }

      isl.add(city);
    }

    // Shimmering Cascading Waterfall pouring off the island rim into the clouds!
    if (hasWaterfall) {
      const wfGeo = new THREE.PlaneGeometry(1.9, 23, 6, 18);
      const wfMat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uOffset: { value: idx * 1.7 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uOffset;
          varying vec2 vUv;
          void main() {
            float flow1 = sin((vUv.y * 22.0 + uTime * 5.2 + uOffset) + sin(vUv.x * 16.0) * 1.2);
            float flow2 = sin((vUv.y * 34.0 + uTime * 7.6 - uOffset) + vUv.x * 24.0);
            float streak = 0.52 + 0.28 * flow1 + 0.20 * flow2;
            float edge = sin(vUv.x * 3.14159265);
            float fadeBot = smoothstep(0.0, 0.22, vUv.y);
            float fadeTop = smoothstep(1.0, 0.90, vUv.y);
            float foam = smoothstep(0.28, 0.0, vUv.y) * 0.55;
            vec3 col = mix(vec3(0.45, 0.88, 1.0), vec3(1.0, 0.95, 0.82), smoothstep(0.55, 1.0, streak + foam));
            float alpha = (streak * 0.58 + foam) * pow(max(edge, 0.0), 0.7) * fadeBot * fadeTop;
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const wf = new THREE.Mesh(wfGeo, wfMat);
      const wSide = idx === 1 ? 5.6 : idx === 2 ? -5.6 : 2.6;
      wf.position.set(wSide, -11.4, 4.4);
      wf.rotation.y = idx === 1 ? 0.5 : -0.4;
      isl.add(wf);
      this.waterfalls.push(wf);
    }

    isl.userData.baseY = pos[1];
    isl.userData.phase = idx * 1.1;
    this.group.add(isl);
    this.islands.push(isl);
  }

  buildClouds() {
    const tex = createCloudTexture();
    const cloudMat = new THREE.SpriteMaterial({
      map: tex,
      color: '#e2bc96',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.clouds = [];
    for (let i = 0; i < 65; i++) {
      const sprite = new THREE.Sprite(cloudMat);
      const x = (Math.random() - 0.5) * 185;
      const y = -13 + Math.random() * 20;
      const z = -10 - Math.random() * 190;
      const sc = 16 + Math.random() * 28;
      sprite.position.set(x, y, z);
      sprite.scale.set(sc * 1.9, sc * 0.72, 1);
      sprite.userData = { baseX: x, speed: 0.35 + Math.random() * 0.55, phase: Math.random() * 6.28 };
      this.group.add(sprite);
      this.clouds.push(sprite);
    }
  }

  buildFireflies() {
    const count = 1800;
    const pos = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const phase = new Float32Array(count);
    const col = new Float32Array(count * 3);

    const pal = ['#fff5cc', '#ffd573', '#9cf2e6', '#d8a6ff'];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 120;
      pos[i * 3 + 1] = -8 + Math.random() * 48;
      pos[i * 3 + 2] = -Math.random() * 165;
      size[i] = 0.45 + Math.random() * 1.25;
      phase[i] = Math.random() * Math.PI * 2;
      const c = new THREE.Color(pal[Math.floor(Math.random() * pal.length)]);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    this.fireflyMat = new THREE.ShaderMaterial({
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
    this.fireflies = new THREE.Points(geo, this.fireflyMat);
    this.group.add(this.fireflies);
  }

  update(time) {
    this.oceanMat.uniforms.uTime.value = time;
    this.fireflyMat.uniforms.uTime.value = time;

    // Gentle buoyant levitation of floating islands
    this.islands.forEach((isl) => {
      isl.position.y = isl.userData.baseY + Math.sin(time * 0.55 + isl.userData.phase) * 0.65;
    });

    if (this.citadelHalo) {
      this.citadelHalo.rotation.z = time * 0.35;
    }

    // Flowing animated waterfall shader streaks
    this.waterfalls.forEach((wf) => {
      wf.material.uniforms.uTime.value = time;
    });

    // Soft drifting cloud sea
    this.clouds.forEach((c) => {
      c.position.x = c.userData.baseX + Math.sin(time * 0.08 * c.userData.speed + c.userData.phase) * 4.5;
    });

    // Gentle rising sparkle drift
    this.fireflies.position.y = Math.sin(time * 0.25) * 1.1;
  }

  setPixelRatio(pr) {
    this.fireflyMat.uniforms.uPixelRatio.value = pr;
  }
}
