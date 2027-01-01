import * as THREE from 'three'

// Original refractive surface, inspired by the reference's liquid motion.
// No remote scenes, textures, images or third-party animation runtime.
const fragmentShader = `
  precision highp float;
  varying vec2 vUv;
  uniform float time;
  uniform float aspect;
  uniform vec2 pointer;
  uniform vec3 blue;
  uniform vec3 pearl;
  uniform vec3 violet;

  vec2 flow(vec2 p, float t) {
    p += 0.85 * vec2(sin(p.y * 1.25 + t * 0.38), cos(p.x * 1.1 - t * 0.33));
    p += 0.55 * vec2(cos(p.y * 1.55 - p.x * 0.45 - t * 0.31),
      sin(p.x * 1.4 + p.y * 0.4 + t * 0.36));
    p += 0.2 * sin(p.yx * 1.9 + vec2(t * 0.21, -t * 0.26));
    return p;
  }

  float height(vec2 p) {
    vec2 q = flow(p, time);
    return sin(q.x * 1.6 + q.y * 0.65 + time * 0.35)
      + 0.7 * cos(q.y * 1.8 - q.x * 0.55 - time * 0.28)
      + 0.12 * sin(q.x * 3.4 - q.y * 2.1 + time * 0.45);
  }

  void main() {
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * 3.2;
    p += (pointer - 0.5) * 0.45;
    float h = height(p);
    vec2 slope = vec2(height(p + vec2(0.015, 0.0)) - h,
      height(p + vec2(0.0, 0.015)) - h) / 0.015;
    vec3 normal = normalize(vec3(-slope * 0.5, 1.0));
    vec2 refracted = p + normal.xy * 1.1;

    // A broad pale reflection bends through the surface; no contour lines.
    float reflection = smoothstep(-0.6, 1.6,
      refracted.x * 0.75 + refracted.y * 0.12 + normal.x * 0.9);
    reflection = pow(reflection, 1.5);
    reflection *= smoothstep(-0.1, 0.7, vUv.x);
    float sheen = pow(max(0.0, dot(normal, normalize(vec3(-0.5, 0.6, 1.0)))), 5.0);
    float iridescence = pow(max(0.0, 1.0 - abs(normal.y + 0.12)), 8.0)
      * smoothstep(-0.6, 0.7, refracted.x) * (1.0 - reflection);
    vec3 colour = mix(blue, pearl, reflection * 0.94);
    colour = mix(colour, violet, iridescence * sheen * 0.2);
    colour = mix(colour, pearl, sheen * 0.06);
    float glint = pow(max(0.0, dot(normal, normalize(vec3(0.3, -0.65, 1.0)))), 22.0);
    colour = mix(colour, pearl, glint * (0.12 + reflection * 0.2));

    gl_FragColor = vec4(colour, 1.0);
  }
`

export function createLiquidScene(surface, target) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, depth: false, stencil: false })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.domElement.setAttribute('aria-hidden', 'true')
  const css = getComputedStyle(surface)
  const token = name => new THREE.Color(css.getPropertyValue(name).trim()).convertLinearToSRGB()
  const uniforms = {
    time: { value: 0 },
    aspect: { value: 1 },
    pointer: { value: new THREE.Vector2(0.5, 0.5) },
    blue: { value: token('--stat-liquid-blue') },
    pearl: { value: token('--stat-liquid-pearl') },
    violet: { value: token('--stat-liquid-violet') },
  }
  const geometry = new THREE.PlaneGeometry(2, 2)
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  })
  const scene = new THREE.Scene()
  scene.add(new THREE.Mesh(geometry, material))
  const camera = new THREE.Camera()
  surface.appendChild(renderer.domElement)
  let frame = 0
  let previous = 0
  let still = false
  let running = false

  const draw = now => {
    const dt = previous ? Math.min((now - previous) / 1000, 0.05) : 0
    previous = now
    if (!still) {
      uniforms.time.value += dt * 1.25
      uniforms.pointer.value.lerp(target, 1 - Math.exp(-dt * 2.5))
    }
    renderer.render(scene, camera)
    if (running && !still) frame = requestAnimationFrame(draw)
  }
  const resize = () => {
    const bounds = surface.getBoundingClientRect()
    const { width, height } = bounds
    renderer.setSize(Math.max(1, width), Math.max(1, height), false)
    uniforms.aspect.value = width / Math.max(1, height)
    if (still) draw(performance.now())
  }
  const observer = new ResizeObserver(resize)
  observer.observe(surface)
  resize()

  return {
    start(reduceMotion) {
      cancelAnimationFrame(frame)
      still = reduceMotion
      running = true
      previous = 0
      draw(performance.now())
    },
    stop() {
      running = false
      previous = 0
      cancelAnimationFrame(frame)
    },
    dispose() {
      running = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
