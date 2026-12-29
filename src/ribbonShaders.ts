import { FOCUS_BLURS, FOCUS_NODES } from './waves.ts'

// WebGL 1 / GLSL ES 1.00, no extensions, textures, derivatives or render targets.
export const vertexShader = `
attribute vec4 a_ribbon;
uniform vec2 u_viewport;
varying mediump vec2 v_profile;
void main() {
  vec2 clip = a_ribbon.xy / u_viewport * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_profile = a_ribbon.zw;
}`
export const fragmentShader = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 u_viewport;
uniform vec2 u_backing;
uniform vec2 u_focusOrigin;
uniform float u_pixel;
uniform float u_opacity;
// 0: focused waves, 1: no-filters waves, 2: unchanged shared barrier.
uniform float u_crisp;
uniform float u_reveal;
varying mediump vec2 v_profile;

// Abramowitz-Stegun erf: integrated Gaussian over the actual ribbon width.
// Its area is the original width, so blur cannot make thin lines brighter.
float erfApprox(float x) {
  float a = abs(x);
  float t = 1.0 / (1.0 + 0.3275911 * a);
  float p = (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sign(x) * (1.0 - p * exp(-a * a));
}
float blurred(float distance, float halfWidth, float sigma) {
  // Include the pixel footprint, without introducing blur at the crisp plane.
  float s = sqrt(sigma * sigma + u_pixel * u_pixel / 12.0) * 1.41421356237;
  return clamp(0.5 * (erfApprox((distance + halfWidth) / s) - erfApprox((distance - halfWidth) / s)), 0.0, 1.0);
}
float focusContrast(float t) {
  return 1.0 - 0.16 * smoothstep(0.0, 0.6, t);
}
float profileContrast(float t) {
  return u_crisp > 1.5 ? 1.0 : focusContrast(t);
}
float focusProfile(float distance, float halfWidth, float t) {
  // Exact interval/pixel overlap keeps subpixel ribbons' energy and thickness.
  float crisp = clamp((min(distance + u_pixel * 0.5, halfWidth) - max(distance - u_pixel * 0.5, -halfWidth)) / u_pixel, 0.0, 1.0);
  float alpha = crisp;
  if (u_crisp < 0.5) {
    // Same complementary smoothstep weights, sigmas and barrier as SVG.
    // No step/quantization in either position or focus.
    if (t > 0.0 && t < ${FOCUS_NODES[1]}) {
      alpha = mix(crisp, blurred(distance, halfWidth, ${FOCUS_BLURS[1]}), smoothstep(0.0, ${FOCUS_NODES[1]}, t));
    } else if (t >= ${FOCUS_NODES[1]} && t < ${FOCUS_NODES[2]}) {
      alpha = mix(blurred(distance, halfWidth, ${FOCUS_BLURS[1]}), blurred(distance, halfWidth, ${FOCUS_BLURS[2]}), smoothstep(${FOCUS_NODES[1]}, ${FOCUS_NODES[2]}, t));
    } else if (t >= ${FOCUS_NODES[2]}) {
      alpha = mix(blurred(distance, halfWidth, ${FOCUS_BLURS[2]}), blurred(distance, halfWidth, ${FOCUS_BLURS[3]}), smoothstep(${FOCUS_NODES[2]}, 1.0, t));
    }
  }
  return alpha;
}
void main() {
  vec2 point = vec2(gl_FragCoord.x / u_backing.x, 1.0 - gl_FragCoord.y / u_backing.y) * u_viewport;
  vec2 axis = normalize(vec2(-u_viewport.x, u_viewport.y));
  float t = dot(point - u_focusOrigin, axis) / (length(u_viewport) * 0.5);
  // Bottom-left to top-right feather, applied to existing alpha only. The
  // barrier keeps its crisp profile and motion is independent of this sweep.
  float diagonal = (point.x / u_viewport.x + 1.0 - point.y / u_viewport.y) * 0.5;
  float edge = mix(-0.08, 1.08, u_reveal);
  float reveal = u_reveal >= 1.0 ? 1.0 : 1.0 - smoothstep(edge - 0.08, edge, diagonal);
  gl_FragColor = vec4(0.0, 0.0, 0.0, focusProfile(v_profile.x, v_profile.y, t) * u_opacity * profileContrast(t) * reveal);
}`
