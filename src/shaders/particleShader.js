// Custom GLSL shaders for sparkling golden dust & volumetric god-rays

export const particleVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uOpacity;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float twinkle = 0.55 + 0.45 * sin(uTime * 2.2 + aPhase);
    gl_PointSize = aSize * uPixelRatio * (260.0 / max(-mvPosition.z, 1.0)) * (0.82 + 0.3 * twinkle);
    gl_PointSize = clamp(gl_PointSize, 1.0, 68.0);
    vColor = aColor;
    vAlpha = twinkle * uOpacity;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const particleFragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    // Soft glowing bokeh halo + sharp hot star core + subtle 4-point cross sparkle
    float core = exp(-d * d * 28.0);
    float halo = smoothstep(0.5, 0.0, d) * 0.55;
    float flareX = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 6.5) * 0.32;
    float flareY = exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 6.5) * 0.32;

    float strength = core + halo + flareX + flareY;
    vec3 col = vColor * (0.8 + core * 1.15);
    gl_FragColor = vec4(col, strength * vAlpha);
  }
`;

// Volumetric God-Ray Shader
export const rayVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const rayFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    // Soft vertical fade & animated streak bands
    float fadeTop = smoothstep(1.0, 0.15, vUv.y);
    float fadeBot = smoothstep(0.0, 0.25, vUv.y);
    float edgeFade = sin(vUv.x * 3.14159265);
    edgeFade = pow(max(edgeFade, 0.0), 1.6);

    float streaks = 0.65 + 0.35 * sin(vUv.x * 26.0 + uTime * 0.45) * sin(vUv.x * 13.0 - uTime * 0.28);
    float alpha = fadeTop * fadeBot * edgeFade * streaks * uOpacity;

    // Soften grazing angles on cones/cylinders
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(abs(dot(normalize(vNormalView), viewDir)), 1.3);
    alpha *= mix(0.45, 1.0, fresnel);

    vec3 col = mix(uColorA, uColorB, vUv.y);
    gl_FragColor = vec4(col, alpha);
  }
`;
