// Custom GLSL shaders for the Chosen Door energy halo & Fantasy Ocean

export const portalRingVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const portalRingFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorPrimary;
  uniform vec3 uColorSecondary;

  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Dual swirling energy rings
    float ring1 = exp(-pow((r - 0.72) * 14.0, 2.0));
    float ring2 = exp(-pow((r - 0.86) * 22.0, 2.0));
    float swirl1 = 0.5 + 0.5 * sin(angle * 8.0 + uTime * 2.1 + r * 6.0);
    float swirl2 = 0.5 + 0.5 * cos(angle * 16.0 - uTime * 1.4 - r * 8.0);

    // Geometric tick marks echoing a 365-day astrolabe
    float ticks = smoothstep(0.92, 0.99, cos(angle * 60.0 + uTime * 0.22)) * exp(-pow((r - 0.79) * 32.0, 2.0));
    float rays = pow(max(0.0, sin(angle * 12.0 - uTime * 0.5)), 6.0) * smoothstep(1.0, 0.45, r) * smoothstep(0.35, 0.72, r) * 0.45;

    float coreGlow = exp(-pow((r - 0.72) * 4.5, 2.0)) * 0.32;
    float intensity = (ring1 * (0.65 + 0.45 * swirl1) + ring2 * (0.4 + 0.6 * swirl2) + ticks * 0.9 + rays + coreGlow) * uIntensity;
    intensity *= smoothstep(1.02, 0.88, r);

    vec3 col = mix(uColorSecondary, uColorPrimary, clamp(ring1 + ticks, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(intensity, 0.0, 1.0));
  }
`;

export const oceanVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vWave;

  void main() {
    vec3 pos = position;
    float w1 = sin(pos.x * 0.09 + uTime * 1.1) * cos(pos.z * 0.07 + uTime * 0.8) * 0.6;
    float w2 = sin((pos.x + pos.z) * 0.16 - uTime * 1.4) * 0.32;
    float wave = w1 + w2;
    pos.y += wave;
    vWave = wave;
    vec4 wp = modelMatrix * vec4(pos, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const oceanFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uDeepColor;
  uniform vec3 uSkyColor;
  uniform vec3 uSunColor;
  uniform float uOpacity;

  varying vec3 vWorldPos;
  varying float vWave;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    // Procedural micro-wave normal perturbation
    float nx = cos(vWorldPos.x * 0.24 + uTime * 1.3) * 0.11 + cos(vWorldPos.z * 0.38 - uTime * 1.7) * 0.07;
    float nz = sin(vWorldPos.z * 0.22 + uTime * 1.0) * 0.11 + sin(vWorldPos.x * 0.42 + uTime * 1.5) * 0.07;
    vec3 normal = normalize(vec3(nx, 1.0, nz));

    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.4);
    vec3 col = mix(uDeepColor, uSkyColor, fresnel * 0.82);

    // Glistening golden sunpath reflection
    vec3 sunDir = normalize(uSunDir);
    vec3 halfVec = normalize(sunDir + viewDir);
    float specBroad = pow(max(dot(normal, halfVec), 0.0), 28.0) * 0.42;
    float specSharp = pow(max(dot(normal, halfVec), 0.0), 190.0) * 1.1;
    col += uSunColor * (specBroad + specSharp);

    // Distance atmospheric fade into golden horizon mist
    float dist = length(vWorldPos.xz - cameraPosition.xz);
    float fogFactor = smoothstep(55.0, 290.0, dist);
    col = mix(col, mix(uSkyColor, uSunColor, 0.35), fogFactor * 0.85);

    gl_FragColor = vec4(col, uOpacity * (1.0 - fogFactor * 0.35));
  }
`;
