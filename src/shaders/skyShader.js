// Custom GLSL Cosmic-to-Sunrise Sky Dome Shader
export const skyVertexShader = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const skyFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uSunrise;    // 0.0 = cosmic night/purple, 1.0 = golden fantasy sunrise
  uniform float uFinale;     // 0.0 = bright sunrise, 1.0 = royal indigo-gold finale sky
  uniform vec3 uSunDir;

  varying vec3 vWorldDir;

  // Compact simplex-style hash & value noise
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x),
        f.y
      ),
      mix(
        mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x),
        f.y
      ),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.07 + vec3(1.7, 9.2, 4.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = dir.y;
    float h = clamp(y * 0.5 + 0.5, 0.0, 1.0);

    // 1. COSMIC NIGHT PALETTE
    vec3 nightZenith  = vec3(0.015, 0.010, 0.045);
    vec3 nightMid     = vec3(0.085, 0.035, 0.180);
    vec3 nightHorizon = vec3(0.180, 0.070, 0.300);
    vec3 nightCol = mix(nightHorizon, nightMid, smoothstep(0.0, 0.42, max(y, 0.0)));
    nightCol = mix(nightCol, nightZenith, smoothstep(0.28, 0.95, max(y, 0.0)));

    // Swirling nebula clouds for night sky
    float neb1 = fbm(dir * 2.6 + vec3(uTime * 0.012, -uTime * 0.008, uTime * 0.009));
    float neb2 = fbm(dir * 5.2 - vec3(uTime * 0.015, uTime * 0.010, -uTime * 0.012));
    float nebMask = smoothstep(0.38, 0.85, neb1 * 0.72 + neb2 * 0.38);
    vec3 nebulaTint = mix(vec3(0.28, 0.08, 0.52), vec3(0.14, 0.30, 0.68), neb2);
    vec3 nebulaGold = vec3(0.85, 0.56, 0.20) * smoothstep(0.66, 0.95, neb1 * neb2 * 1.9);
    nightCol += (nebulaTint * nebMask * 0.42 + nebulaGold * 0.36);

    // 2. GOLDEN FANTASY SUNRISE PALETTE
    vec3 sunDir = normalize(uSunDir);
    float sunDot = max(dot(dir, sunDir), 0.0);

    vec3 dawnZenith  = vec3(0.055, 0.08, 0.24);
    vec3 dawnMid     = vec3(0.24, 0.15, 0.34);
    vec3 dawnHorizon = vec3(0.68, 0.42, 0.22);
    vec3 dawnLow     = vec3(0.11, 0.07, 0.18);

    vec3 sunriseCol = mix(dawnHorizon, dawnMid, smoothstep(0.0, 0.38, max(y, 0.0)));
    sunriseCol = mix(sunriseCol, dawnZenith, smoothstep(0.25, 0.95, max(y, 0.0)));
    if (y < 0.0) {
      sunriseCol = mix(dawnHorizon * 0.75, dawnLow, smoothstep(0.0, -0.5, y));
    }

    // Golden atmospheric clouds in sunrise
    float cloudBand = fbm(vec3(dir.x * 3.8, dir.y * 8.0 + uTime * 0.02, dir.z * 3.8 + uTime * 0.015));
    float cloudMask = smoothstep(0.42, 0.80, cloudBand) * smoothstep(-0.08, 0.18, y) * smoothstep(0.78, 0.12, y);
    sunriseCol = mix(sunriseCol, vec3(0.86, 0.66, 0.40), cloudMask * 0.32);

    // Sun disc + refined golden corona (dramatic without washing out typography)
    float sunDisc = smoothstep(0.9965, 0.9988, sunDot);
    float sunHalo = pow(sunDot, 10.0) * 0.38 + pow(sunDot, 48.0) * 0.62;
    float sunWide = pow(sunDot, 3.0) * 0.18;
    sunriseCol += vec3(1.0, 0.78, 0.38) * sunWide;
    sunriseCol += vec3(1.0, 0.86, 0.54) * sunHalo;
    sunriseCol += vec3(1.0, 0.98, 0.90) * sunDisc * 1.25;

    // 3. GRAND FINALE PALETTE (Deep Regal Midnight-Indigo behind 2027 + Soft Warm Horizon)
    vec3 finZenith  = vec3(0.018, 0.018, 0.068);
    vec3 finMid     = vec3(0.055, 0.028, 0.135);
    vec3 finHorizon = vec3(0.28, 0.14, 0.12);
    vec3 finCol = mix(finHorizon, finMid, smoothstep(-0.08, 0.26, y));
    finCol = mix(finCol, finZenith, smoothstep(0.18, 0.85, y));
    finCol += nebulaTint * nebMask * 0.14;
    finCol += vec3(0.95, 0.72, 0.36) * pow(sunDot, 12.0) * 0.12 * smoothstep(0.28, -0.05, y);

    // Blend seamlessly across narrative stages
    vec3 color = mix(nightCol, sunriseCol, smoothstep(0.0, 1.0, uSunrise));
    color = mix(color, finCol, smoothstep(0.0, 1.0, uFinale));

    // Horizon warm shimmer line (kept gentle during finale)
    float horizonGlow = exp(-abs(y - 0.01) * 9.0) * (0.20 * uSunrise * (1.0 - uFinale * 0.7) + 0.08 * uFinale);
    color += vec3(1.0, 0.72, 0.34) * horizonGlow;

    // Subtle deep-sky twinkling stars (always visible in darker upper regions)
    float starFade = 1.0 - smoothstep(0.15, 0.85, uSunrise * (1.0 - uFinale * 0.85));
    vec3 starCell = floor(dir * 260.0);
    float s = hash(starCell);
    if (s > 0.9962) {
      float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + s * 628.0);
      float intensity = smoothstep(0.9962, 1.0, s) * twinkle * starFade * smoothstep(-0.1, 0.25, y);
      color += vec3(0.95, 0.90, 1.0) * intensity * 1.4;
    }

    gl_FragColor = vec4(color, 1.0);
  }
`;
