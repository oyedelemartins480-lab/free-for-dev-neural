/* GLSL for the neural network. Kept tiny and branch-free so cheap Android GPUs stay smooth. */

export const nodeVert = /* glsl */ `
attribute vec3 aColor;
attribute float aAlpha;
varying vec3 vColor;
varying float vAlpha;
varying vec3 vN;
varying vec3 vV;
void main() {
  vColor = aColor;
  vAlpha = aAlpha;
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

export const nodeFrag = /* glsl */ `
uniform float uLight;
varying vec3 vColor;
varying float vAlpha;
varying vec3 vN;
varying vec3 vV;
void main() {
  float facing = max(dot(normalize(vN), normalize(vV)), 0.0);
  float rim = pow(1.0 - facing, 2.2);
  float core = pow(facing, 6.0);
  vec3 darkCol = vColor * (0.28 + 1.35 * rim) + vec3(1.0) * core * 0.6;
  vec3 lightCol = mix(vColor, vec3(1.0), 0.12) * (0.78 + 0.32 * facing) + vec3(1.0) * rim * 0.1;
  vec3 col = mix(darkCol, lightCol, uLight);
  float a = vAlpha * mix(0.5 + 0.7 * rim + 0.45 * core, 0.95, uLight);
  if (a < 0.004) discard;
  gl_FragColor = vec4(col, a);
}`;

export const shellFrag = /* glsl */ `
uniform float uLight;
varying vec3 vColor;
varying float vAlpha;
varying vec3 vN;
varying vec3 vV;
void main() {
  float a = vAlpha * mix(0.32, 0.45, uLight);
  if (a < 0.004) discard;
  gl_FragColor = vec4(vColor * mix(1.2, 0.9, uLight), a);
}`;

export const haloVert = /* glsl */ `
attribute vec3 aColor;
attribute float aAlpha;
attribute float aSize;
uniform float uScale;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vColor = aColor;
  vAlpha = aAlpha;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = clamp(aSize * uScale / max(-mv.z, 0.1), 0.0, 640.0);
  if (aAlpha < 0.003) gl_PointSize = 0.0;
  gl_Position = projectionMatrix * mv;
}`;

export const haloFrag = /* glsl */ `
uniform float uLight;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p) * 2.0;
  float g = exp(-d * d * 3.6) * (1.0 - smoothstep(0.85, 1.0, d));
  float a = g * vAlpha * mix(1.0, 0.22, uLight);
  if (a < 0.003) discard;
  gl_FragColor = vec4(vColor, a);
}`;

export const edgeVert = /* glsl */ `
attribute vec3 aColor;
attribute float aAlpha;
attribute float aT;
attribute float aPhase;
attribute float aDelay;
varying vec3 vColor;
varying float vAlpha;
varying float vT;
varying float vPhase;
varying float vDelay;
void main() {
  vColor = aColor; vAlpha = aAlpha; vT = aT; vPhase = aPhase; vDelay = aDelay;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const edgeFrag = /* glsl */ `
uniform float uTime;
uniform float uAwake;
uniform float uLight;
uniform float uMotion;
varying vec3 vColor;
varying float vAlpha;
varying float vT;
varying float vPhase;
varying float vDelay;
void main() {
  float reveal = clamp((uAwake * 1.9 - vDelay) * 1.5, 0.0, 1.0);
  if (vT > reveal || vAlpha < 0.003) discard;
  float head = fract(uTime * 0.16 + vPhase);
  float pd = vT - head;
  float pulse = exp(-pd * pd * 700.0) * uMotion;
  vec3 col = mix(vColor * (0.75 + 1.4 * pulse), vColor * 0.85, uLight);
  float a = vAlpha * (0.5 + 2.4 * pulse) * mix(1.0, 0.75, uLight);
  gl_FragColor = vec4(col, a);
}`;

export const dustVert = /* glsl */ `
attribute float aSize;
attribute float aSeed;
uniform float uTime;
uniform vec2 uMouse;
uniform float uPx;
varying float vTw;
void main() {
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vec2 ndc = clip.xy / clip.w;
  vec2 d = ndc - uMouse;
  float l = length(d);
  float push = smoothstep(0.32, 0.0, l) * 0.07;
  clip.xy += normalize(d + 1e-5) * push * clip.w;
  vTw = 0.55 + 0.45 * sin(uTime * (0.6 + aSeed * 1.6) + aSeed * 40.0);
  gl_PointSize = aSize * uPx * (0.7 + 0.3 * vTw);
  gl_Position = clip;
}`;

export const dustFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vTw;
void main() {
  vec2 p = gl_PointCoord - 0.5;
  float d = length(p) * 2.0;
  float a = (1.0 - smoothstep(0.2, 1.0, d)) * vTw * uOpacity;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor, a);
}`;
