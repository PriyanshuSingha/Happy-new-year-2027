import * as THREE from 'three';

/**
 * Builds crisp, sculptural, beveled Hollywood-luxury 3D Shapes for the digits "2", "0", "2", "7".
 * Uses pure geometric Bezier contours so there is zero external font dependency
 * and every bevel reflects metallic gold light gloriously.
 */
function buildDigit2Shape() {
  const s = new THREE.Shape();
  // Clean geometric luxury "2" (width ~2.0, height ~3.2, centered)
  s.moveTo(-0.98, 0.88);
  s.quadraticCurveTo(-0.98, 1.58, 0.0, 1.62);
  s.quadraticCurveTo(0.98, 1.62, 0.98, 0.82);
  s.quadraticCurveTo(0.98, 0.25, 0.42, -0.25);
  s.lineTo(-0.42, -1.04);
  s.lineTo(1.0, -1.04);
  s.lineTo(1.0, -1.56);
  s.lineTo(-1.02, -1.56);
  s.lineTo(-1.02, -1.08);
  s.lineTo(0.12, -0.02);
  s.quadraticCurveTo(0.46, 0.32, 0.46, 0.78);
  s.quadraticCurveTo(0.46, 1.12, -0.02, 1.14);
  s.quadraticCurveTo(-0.46, 1.14, -0.48, 0.74);
  s.lineTo(-0.98, 0.88);
  return s;
}

function buildDigit0Shape() {
  const s = new THREE.Shape();
  // Outer graceful oval
  s.absellipse(0, 0.02, 1.02, 1.60, 0, Math.PI * 2, false, 0);
  // Inner counter hole
  const hole = new THREE.Path();
  hole.absellipse(0, 0.02, 0.50, 1.08, 0, Math.PI * 2, true, 0);
  s.holes.push(hole);
  return s;
}

function buildDigit7Shape() {
  const s = new THREE.Shape();
  // Sleek regal "7" with slight dramatic taper
  s.moveTo(-1.0, 1.58);
  s.lineTo(1.02, 1.58);
  s.lineTo(1.02, 1.10);
  s.quadraticCurveTo(0.32, 0.0, 0.08, -1.56);
  s.lineTo(-0.50, -1.56);
  s.quadraticCurveTo(-0.24, -0.05, 0.42, 1.06);
  s.lineTo(-1.0, 1.06);
  s.closePath();
  return s;
}

/**
 * Creates a group containing the four giant sculpted beveled 3D metallic gold digits "2027".
 * Also returns densely sampled 3D surface positions for particle coalescence!
 */
export function create2027Group(goldMaterial, trimMaterial) {
  const group = new THREE.Group();
  const extrudeSettings = {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.09,
    bevelOffset: 0,
    bevelSegments: 5,
    curveSegments: 32,
  };

  const specs = [
    { shape: buildDigit2Shape(), x: -3.65 },
    { shape: buildDigit0Shape(), x: -1.22 },
    { shape: buildDigit2Shape(), x: 1.22 },
    { shape: buildDigit7Shape(), x: 3.65 },
  ];

  const meshes = [];
  specs.forEach(({ shape, x }) => {
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geo.translate(0, 0, -extrudeSettings.depth / 2);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, goldMaterial);
    mesh.position.x = x;
    group.add(mesh);
    meshes.push(mesh);

    // Subtle crisp champagne front outline glow plate slightly behind
    const backGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.13,
      bevelSegments: 2,
      curveSegments: 24,
    });
    backGeo.translate(0, 0, -0.26);
    const backMesh = new THREE.Mesh(backGeo, trimMaterial);
    backMesh.position.x = x;
    group.add(backMesh);
  });

  // Sample thousands of points accurately from the front/side triangle faces of the 3D digits
  const samplePoints = (count = 5200) => {
    const targets = new Float32Array(count * 3);
    const tris = [];
    let totalArea = 0;

    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const cross = new THREE.Vector3();

    meshes.forEach((mesh) => {
      const pos = mesh.geometry.attributes.position;
      const ox = mesh.position.x;
      for (let i = 0; i < pos.count; i += 3) {
        a.fromBufferAttribute(pos, i);
        b.fromBufferAttribute(pos, i + 1);
        c.fromBufferAttribute(pos, i + 2);
        ab.subVectors(b, a);
        ac.subVectors(c, a);
        const area = cross.crossVectors(ab, ac).length() * 0.5;
        if (area < 0.0001) continue;
        tris.push({
          ax: a.x + ox, ay: a.y, az: a.z,
          bx: b.x + ox, by: b.y, bz: b.z,
          cx: c.x + ox, cy: c.y, cz: c.z,
          cumArea: (totalArea += area),
        });
      }
    });

    for (let i = 0; i < count; i++) {
      const r = Math.random() * totalArea;
      // Binary search for triangle weighted by area
      let lo = 0;
      let hi = tris.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (tris[mid].cumArea < r) lo = mid + 1;
        else hi = mid;
      }
      const t = tris[lo];
      let u = Math.random();
      let v = Math.random();
      if (u + v > 1) {
        u = 1 - u;
        v = 1 - v;
      }
      const w = 1 - u - v;
      targets[i * 3] = t.ax * w + t.bx * u + t.cx * v;
      targets[i * 3 + 1] = t.ay * w + t.by * u + t.cy * v;
      targets[i * 3 + 2] = t.az * w + t.bz * u + t.cz * v;
    }
    return targets;
  };

  return { group, meshes, samplePoints };
}
