export const vertexShader = `
attribute vec4 a_strip;
attribute vec2 a_look;
uniform vec2 u_canvas;
uniform vec2 u_offset;
varying mediump vec2 v_line;
varying mediump vec2 v_look;
void main() {
  vec2 clip = (a_strip.xy + u_offset) / u_canvas * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_line = a_strip.zw;
  v_look = a_look;
}`

// The blur is worked out for each pixel from its distance to the line, so there are no blur
// filters or extra passes. Below the lens it grows in smooth steps of 1.2, 2.6 and 4.2px.
export const fragmentShader = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
// Everything is in CSS px. The waves have a box of their own, 'u_size', set at 'u_offset' in the canvas.
uniform vec2 u_canvas;
uniform vec2 u_offset;
uniform vec2 u_size;
uniform vec2 u_lens;
uniform vec3 u_colour;
uniform float u_pixel;
uniform float u_opacity;
uniform float u_reveal;
varying mediump vec2 v_line;
varying mediump vec2 v_look; // A blur of its own in px, or 0 for the lens, and its strength.

float erf(float x) {
  float a = abs(x);
  float t = 1.0 / (1.0 + 0.3275911 * a);
  float p = (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
  return sign(x) * (1.0 - p * exp(-a * a));
}
float blurred(float sigma) {
  float s = sqrt(sigma * sigma + u_pixel * u_pixel / 12.0) * 1.41421356237;
  return clamp(0.5 * (erf((v_line.x + v_line.y) / s) - erf((v_line.x - v_line.y) / s)), 0.0, 1.0);
}
void main() {
  vec2 point = vec2(gl_FragCoord.x * u_pixel, u_canvas.y - gl_FragCoord.y * u_pixel) - u_offset;
  float below = dot(point - u_lens, normalize(vec2(-u_size.x, u_size.y))) / (length(u_size) * 0.5);

  // The share of the pixel the line covers, which keeps thin lines smooth and even.
  float alpha = clamp((min(v_line.x + u_pixel * 0.5, v_line.y) - max(v_line.x - u_pixel * 0.5, -v_line.y)) / u_pixel, 0.0, 1.0);
  if (v_look.x > 0.0) {
    alpha = blurred(v_look.x);
  } else if (below > 0.0) {
    if (below < 0.12) alpha = mix(alpha, blurred(1.2), smoothstep(0.0, 0.12, below));
    else if (below < 0.42) alpha = mix(blurred(1.2), blurred(2.6), smoothstep(0.12, 0.42, below));
    else alpha = mix(blurred(2.6), blurred(4.2), smoothstep(0.42, 1.0, below));
    alpha *= 1.0 - 0.16 * smoothstep(0.0, 0.6, below);
  }

  // Drawn in from the bottom left to the top right.
  float place = (point.x / u_size.x + 1.0 - point.y / u_size.y) * 0.5;
  float edge = mix(-0.08, 1.2, u_reveal);
  alpha *= u_opacity * v_look.y * (1.0 - smoothstep(edge - 0.2, edge, place));
  gl_FragColor = vec4(u_colour * alpha, alpha);
}`
