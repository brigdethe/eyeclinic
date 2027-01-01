// Writes src/sky.css: the hero's green sky and the prefooter's blue one, and how each fades
// into the white beside it. Change the colours or distances here, then run `node scripts/sky.mjs`.
//
// Each fade runs across the border between two sections, so it never ends at an edge. Colours
// are mixed in OKLab, which matches how the eye sees them, and bend through a light tint of
// the sky, because a straight mix to white turns grey halfway, which real sky never does.
import { writeFileSync } from 'node:fs'

const WHITE = '#fbfcf5' // --paper

// Green: `height` is the hero's, in svh, and `intoWhite` and `intoSky` are how much of the fade
// lies on each side of the border. White text has to stay clear of it: in the hero it ends
// 25svh above the border, where the green is still deep enough.
// Blue: a clear day. As in a real sky it is deepest high up, then pales slowly all the way down
// to a white horizon, and turns from true blue towards the logo's #38abc6 as it does. `reach`
// is how far it starts above the section, and each colour is given its place, both in svh from
// the section's top. They are written out as shares of the whole, so the sky stretches to fit. `lit` is the same sky on the side nearer the sun.
const SKIES = {
  green: { near: '#76a040', middle: '#67903a', far: '#4a7a24', deepest: '#35641b', tint: '#cfe39c', intoWhite: 38, intoSky: 42, height: 175 },
  // The blue heroes: the green sky's twin, as deep, in shades of the logo's blue.
  bluePage: { near: '#3b9fcb', middle: '#2490c4', far: '#0b74ad', deepest: '#06588a', tint: '#b4e0f2', intoWhite: 38, intoSky: 42, height: 100 },
  blue: {
    reach: 40,
    height: 120,
    sky: [[-40, WHITE], [-22, '#eef6f5'], [-6, '#d0e8f1'], [10, '#a0cfea'], [25, '#69b0de'], [40, '#4299d0'], [54, '#3f9fd0'], [69, '#57b2d5'], [83, '#85cadf'], [97, '#b9e0ea'], [109, '#e2f1f1'], [120, WHITE]],
    lit: [[-40, WHITE], [-22, '#f2f8f5'], [-6, '#dbedf3'], [10, '#b5daee'], [25, '#88c3e6'], [40, '#64afdb'], [54, '#60b3da'], [69, '#78c2de'], [83, '#a2d6e6'], [97, '#cce8ee'], [109, '#eaf5f2'], [120, WHITE]],
  },
}

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const gamma = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
const toLab = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
const toHex = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return '#' + [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.round(Math.min(Math.max(gamma(Math.max(v, 0)), 0), 1) * 255).toString(16).padStart(2, '0')).join('')
}
const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t)
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10)

// `depth` runs from the near end of the sky, 0, to its deepest, 1, along an even curve through
// its four colours. `shown` runs from white, 0, to the full sky, 1.
function colour({ near, middle, far, deepest, tint }, depth, shown) {
  const [white, n, m, f, d, light] = [WHITE, near, middle, far, deepest, tint].map(toLab)
  const u = 1 - depth
  const base = n.map((_, i) => u ** 3 * n[i] + 3 * u * u * depth * m[i] + 3 * u * depth * depth * f[i] + depth ** 3 * d[i])
  const t = smooth(Math.min(shown, 1))
  return toHex(mix(mix(white, light, t), mix(light, base, t), t))
}

// From the white end of the fade to the far end of the sky.
function greenStops(sky) {
  const fade = sky.intoWhite + sky.intoSky
  const length = sky.intoWhite + sky.height
  const places = []
  for (let i = 0; i <= 22; i++) places.push((fade * i) / 22)
  for (let i = 1; i <= 8; i++) places.push(fade + ((length - fade) * i) / 8)
  return places.map((at) => [colour(sky, at / length, at / fade), at])
}

// A smooth curve through the given colours that never overshoots one and is level at both ends,
// so there is no band where one colour meets the next.
function blueStops(keys, { reach, height }) {
  const at = keys.map(([y]) => y)
  const labs = keys.map(([, hex]) => toLab(hex))
  const last = keys.length - 1
  const rise = (c, i) => (labs[i + 1][c] - labs[i][c]) / (at[i + 1] - at[i])
  const slope = (c, i) => {
    if (i === 0 || i === last) return 0
    const [a, b] = [rise(c, i - 1), rise(c, i)]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  return Array.from({ length: 41 }, (_, k) => {
    const y = -reach + ((reach + height) * k) / 40
    const i = Math.min(at.findLastIndex((place) => place <= y), last - 1)
    const h = at[i + 1] - at[i]
    const t = (y - at[i]) / h
    const lab = [0, 1, 2].map((c) => (
      labs[i][c] * (1 + 2 * t) * (1 - t) ** 2 + slope(c, i) * h * t * (1 - t) ** 2
      + labs[i + 1][c] * t * t * (3 - 2 * t) + slope(c, i + 1) * h * t * t * (t - 1)
    ))
    return [toHex(lab), k * 2.5]
  })
}

// The same green on a card that is full of small white text: from the deepest at its top down to the
// brightest that such text can still be read on, 4.5:1. In shares of the card, so it fits any.
function cardStops(sky) {
  const at = (depth) => colour(sky, depth, 1)
  let end = 1
  while (end > 0 && 1.05 / (luminance(at(end - 0.01)) + 0.05) >= 4.5) end -= 0.01
  return Array.from({ length: 13 }, (_, i) => [at(1 - ((1 - end) * i) / 12), (100 * i) / 12])
}

const luminance = (hex) => [1, 3, 5].reduce((sum, i, k) => sum + [0.2126, 0.7152, 0.0722][k] * linear(parseInt(hex.slice(i, i + 2), 16) / 255), 0)
const green = greenStops(SKIES.green)
const greenCard = cardStops(SKIES.green)
// The same sky for the other pages, whose hero is one screen: as deep at the top, only shorter.
const greenPage = greenStops({ ...SKIES.green, height: 100 })
const bluePage = greenStops(SKIES.bluePage)
const blue = blueStops(SKIES.blue.sky, SKIES.blue)
const lit = blueStops(SKIES.blue.lit, SKIES.blue)
const list = (stops, unit) => stops.map(([hex, at]) => `    ${hex} ${+at.toFixed(1)}${unit}`).join(',\n')

writeFileSync(new URL('../src/sky.css', import.meta.url), `/* Made by scripts/sky.mjs. Change the colours there, not here. */
:root {
  --green-deep: ${SKIES.green.deepest};
  --blue-deep: ${SKIES.bluePage.deepest};
  /* How far each sky reaches into the white section. */
  --green-overlap: ${SKIES.green.intoWhite}svh;
  --blue-overlap: ${SKIES.blue.reach}svh;
  --green-sky: linear-gradient(
    to top,
${list(green, 'svh')}
  );
  --green-sky-page: linear-gradient(
    to top,
${list(greenPage, 'svh')}
  );
  --green-sky-card: linear-gradient(
    to bottom,
${list(greenCard, '%')}
  );
  --blue-sky-page: linear-gradient(
    to top,
${list(bluePage, 'svh')}
  );
  --blue-sky: linear-gradient(
    to bottom,
${list(blue, '%')}
  );
  --blue-sky-lit: linear-gradient(
    to bottom,
${list(lit, '%')}
  );
}
`)

// Where large white text is readable (3:1) on each sky.
const readable = (stops) => stops.filter(([hex]) => 1.05 / (luminance(hex) + 0.05) >= 3).map(([, at]) => at)
for (const [name, sky] of [['the home page', green], ['the green pages', greenPage], ['the blue pages', bluePage]]) {
  console.log(`the hero takes white text from ${(readable(sky)[0] - SKIES.green.intoWhite).toFixed(0)}svh above the border on ${name}`)
}
for (const [side, sky] of [['blue', blue], ['its lit side', lit]]) {
  const places = readable(sky).map((at) => (at / 100) * (SKIES.blue.reach + SKIES.blue.height) - SKIES.blue.reach)
  console.log(`${side} takes white text ${places.length ? `from ${places[0].toFixed(0)}svh to ${places.at(-1).toFixed(0)}svh down its section` : 'nowhere'}`)
}
