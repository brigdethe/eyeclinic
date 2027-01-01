import { useEffect, useId, useRef, useState } from 'react'
import { bookFor } from '../../links.js'
import useSeen from '../../useSeen.js'
import { GLASSES, GLASSES_LARGE } from '../../photos.js'
import Action from '../Action/Action.jsx'
import Button from '../Button/Button.jsx'
import './GlassesPicker.css'

// The two lenses, traced from the picture in its own size, 1100 by 450. The menu's `--lenses` is
// the same shape: new glasses need a new trace in both.
const LENSES = 'M474 225 468 244 462 261 456 278 449 295 440 311 429 325 416 337 401 347 385 354 368 358 352 361 336 362 321 363 306 363 292 363 277 362 263 361 248 359 233 356 218 352 203 346 189 339 177 328 167 316 157 303 150 288 145 273 140 257 137 241 134 225 132 208 131 191 131 173 134 155 142 139 153 124 169 115 186 108 203 103 219 99 235 97 250 97 264 95 278 94 292 94 305 94 319 94 334 95 349 96 365 98 382 100 400 105 419 110 438 119 455 130 470 146 479 164 482 184 480 205ZM965 225 962 241 958 257 954 272 947 287 940 301 933 316 923 328 910 338 897 346 882 351 867 356 852 359 837 361 823 362 809 363 794 363 779 363 764 362 748 361 732 358 714 354 699 347 683 338 669 326 659 312 650 295 643 279 637 261 631 244 625 225 618 205 617 184 620 164 629 145 643 130 662 119 681 110 700 105 718 100 735 98 751 96 766 95 781 94 795 94 809 94 822 94 836 95 850 97 865 97 881 99 897 104 914 108 930 115 945 126 957 139 965 155 968 173 968 191 967 208Z'

// The one pair of olive green glasses, recoloured.
const FRAMES = [
  { name: 'Olive', swatch: '#66783a' },
  { name: 'Black', swatch: '#1c1d1c', filter: 'grayscale(1) brightness(0.5) contrast(1.25)' },
  { name: 'Grey', swatch: '#a7aaac', filter: 'grayscale(1) brightness(1.45)' },
  { name: 'Brown', swatch: '#7d4a37', filter: 'hue-rotate(-62deg) saturate(1.1) brightness(0.95)' },
  { name: 'Amber', swatch: '#c08d4b', filter: 'hue-rotate(-38deg) saturate(1.7) brightness(1.15)' },
  { name: 'Teal', swatch: '#35736e', filter: 'hue-rotate(85deg) saturate(1.3) brightness(0.95)' },
  { name: 'Blue', swatch: '#3f6f93', filter: 'hue-rotate(128deg) saturate(1.1)' },
  { name: 'Purple', swatch: '#76559a', filter: 'hue-rotate(200deg) saturate(1.3) brightness(0.95)' },
  { name: 'Burgundy', swatch: '#7c3550', filter: 'hue-rotate(-100deg) saturate(1.1) brightness(0.9)' },
  { name: 'Red', swatch: '#ab3d45', filter: 'hue-rotate(-82deg) saturate(2) brightness(0.9)' },
]

// The tints, each with its strength: the bright ones are weaker, or they would look like paint.
const TINTS = [
  ['Grey', '#2d3234', 0.84],
  ['Brown', '#5b3a22', 0.84],
  ['Green', '#2c4a38', 0.84],
  ['Teal', '#1b5a60', 0.8],
  ['Blue', '#1f4c7a', 0.8],
  ['Purple', '#54407a', 0.78],
  ['Rose', '#b8607a', 0.6],
  ['Red', '#8f2f33', 0.82],
  ['Orange', '#cc7327', 0.62],
  ['Yellow', '#dcb02c', 0.56],
]

// Each kind of lens and its colours. A colour runs from `top` to `bottom`, each with its strength.
const solid = (colour, strength) => ({ top: [colour, strength], bottom: [colour, strength] })
const KINDS = [
  { kind: 'Clear', colours: [{ name: 'Clear', words: 'clear lenses', ...solid('#8f9a9a', 0.1) }] },
  {
    kind: 'Solid tint',
    colours: TINTS.map(([name, colour, strength]) => ({ name, words: `${name.toLowerCase()} tinted lenses`, ...solid(colour, strength) })),
  },
  {
    kind: 'Gradient tint',
    colours: TINTS.map(([name, colour, strength]) => ({
      name, words: `${name.toLowerCase()} gradient lenses`, top: [colour, strength + 0.08], bottom: [colour, 0.1],
    })),
  },
  {
    kind: 'Light-reactive',
    shades: 'Where you are',
    colours: [
      { name: 'Indoors', words: 'light-reactive lenses', ...solid('#8f9a9a', 0.16) },
      { name: 'Outdoors', words: 'light-reactive lenses', ...solid('#34393a', 0.86) },
    ],
  },
]

// A colour over white, as red, green and blue from 0 to 255.
const over = ([colour, strength]) => [1, 3, 5].map((i) => {
  const part = parseInt(colour.slice(i, i + 2), 16)
  return Math.round(255 - (255 - part) * Math.max(strength, 0.16))
})
const see = (shade) => `rgb(${over(shade).join(' ')})`
const swatchOf = ({ top, bottom }) => `linear-gradient(${see(top)}, ${see(bottom)})`

// A button in the chosen colour. Its word is ink or white, whichever stands out more. A gradient is
// only light here, so that the word can be read, and a nearly white button gets an edge.
const FADE = 0.22
const toneOf = ({ top, bottom }) => {
  const fades = top[1] !== bottom[1]
  const [r, g, b] = over(top).map((part) => {
    const c = (fades ? part + (255 - part) * (FADE / 2) : part) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b // WCAG's relative luminance.
  return {
    backgroundColor: see(top),
    backgroundImage: fades ? `linear-gradient(transparent, rgb(255 255 255 / ${FADE}))` : undefined,
    color: light > 0.21 ? 'var(--ink)' : 'var(--white)',
    boxShadow: light > 0.7 ? 'inset 0 0 0 1px var(--line)' : undefined,
  }
}

// What is chosen: the frame, then the kind of lens and its colour, each by its place in the lists.
export const FIRST_LOOK = { frame: 0, kind: 0, colour: 0 }
const describe = ({ frame, kind, colour }) => `${FRAMES[frame].name} frame with ${KINDS[kind].colours[colour].words}`

// The glasses, for the page's hero, and under them the options that change their colours, after the
// "Style leads" section of vonder.ai. The page holds the `look` they share. They are examples, not
// a catalogue: nothing here says that the clinic has them.
export function Glasses({ look, onReady }) {
  const id = useId()
  return (
    <div className="picker-glasses" role="img" aria-label={`Glasses: ${describe(look)}`}>
      <span className="picker-shadow" />
      <svg viewBox="0 0 1100 450">
        <defs>
          <path id={`${id}lens`} d={LENSES} />
          <clipPath id={`${id}inside`}><use href={`#${id}lens`} /></clipPath>
          <linearGradient id={`${id}shine`} x1="0" x2="1" y1="0" y2="0.35">
            <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.42" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.05" />
            <stop offset="0.53" stopColor="#fff" stopOpacity="0.14" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {KINDS.flatMap(({ colours }, i) => colours.map(({ top, bottom }, j) => {
          const fill = `${id}${i}-${j}`
          return (
            <g className="picker-lens" data-on={(i === look.kind && j === look.colour) || undefined} key={fill}>
              <linearGradient id={fill} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="100" y2="355">
                <stop stopColor={top[0]} stopOpacity={top[1]} />
                <stop offset="1" stopColor={bottom[0]} stopOpacity={bottom[1]} />
              </linearGradient>
              <use href={`#${id}lens`} fill={`url(#${fill})`} />
            </g>
          )
        }))}
        <g clipPath={`url(#${id}inside)`} fill={`url(#${id}shine)`}>
          <rect x="120" y="80" width="370" height="300" />
          <rect x="610" y="80" width="370" height="300" />
        </g>
      </svg>
      {FRAMES.map(({ name, filter }, i) => (
        <img
          key={name}
          src={GLASSES}
          srcSet={`${GLASSES} 1100w, ${GLASSES_LARGE} 1900w`}
          sizes="(orientation: portrait) 97vw, min(75vw, 119vh)"
          alt=""
          fetchPriority="high"
          data-on={i === look.frame || undefined}
          onLoad={i === look.frame ? onReady : undefined}
          style={{ filter }}
        />
      ))}
    </div>
  )
}

const CLOSE = 350 // A moment to see the colour marked before its panel closes.

export function GlassesOptions({ look, onChange }) {
  const id = useId()
  const ref = useRef(null)
  const controlsRef = useRef(null)
  const [open, setOpen] = useState(null) // 'Frame', 'Lenses' or neither.
  const timer = useRef(0)
  useSeen(ref)
  const { frame, kind, colour } = look
  const words = describe(look)
  const { shades = 'Colour', colours } = KINDS[kind]

  // As in the menu: a press outside, or the Escape key, closes it.
  useEffect(() => {
    if (!open) return
    const onPress = (event) => { if (!controlsRef.current.contains(event.target)) setOpen(null) }
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setOpen(null)
      controlsRef.current.querySelector('[aria-expanded="true"]').focus()
    }
    document.addEventListener('pointerdown', onPress)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPress)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => () => clearTimeout(timer.current), [])

  const toggle = (name) => {
    clearTimeout(timer.current)
    setOpen(open === name ? null : name)
  }

  // A press on a colour closes its panel. The arrow keys, whose clicks have no `detail`, do not, as
  // they pass through the colours one by one.
  const closeSoon = ({ detail }) => {
    if (!detail) return
    clearTimeout(timer.current)
    timer.current = setTimeout(setOpen, CLOSE, null)
  }

  const tones = {
    Frame: toneOf(solid(FRAMES[frame].swatch, 1)),
    Lenses: toneOf(colours[colour]),
  }

  const panels = {
    Frame: (
      <Group label="Colour">
        {FRAMES.map(({ name, swatch }, i) => (
          <Swatch key={name} group={`${id}frame`} name={name} look={swatch} checked={i === frame} onChoose={() => onChange({ ...look, frame: i })} onPress={closeSoon} />
        ))}
      </Group>
    ),
    Lenses: (
      <>
        <Group label="Type" pills>
          {KINDS.map(({ kind: name, colours: { length } }, i) => (
            <label className="picker-pill" key={name} onClick={length === 1 ? closeSoon : undefined}>
              <input type="radio" name={`${id}type`} checked={i === kind} onChange={() => onChange({ frame, kind: i, colour: 0 })} />
              {name}
            </label>
          ))}
        </Group>
        <Group label={shades}>
          {colours.map((option, i) => (
            <Swatch key={option.name} group={`${id}colour`} name={option.name} look={swatchOf(option)} checked={i === colour} onChoose={() => onChange({ ...look, colour: i })} onPress={closeSoon} />
          ))}
        </Group>
      </>
    ),
  }

  return (
    <section className="picker" id="choose" aria-labelledby={`${id}title`} data-nav="pale" data-on="pale" ref={ref}>
      <p className="picker-words" aria-live="polite">{words}</p>
      <h2 id={`${id}title`}>Customize your glasses</h2>
      <div className="picker-controls" ref={controlsRef}>
        {Object.keys(panels).map((name) => (
          <Button
            key={name}
            className="button button-large picker-toggle"
            style={tones[name]}
            aria-expanded={open === name}
            aria-controls={`${id}${name}`}
            aria-label={open === name ? `Close ${name}` : name}
            onClick={() => toggle(name)}
          >
            <span className="picker-names">
              <span>{name}</span>
              <span>Close</span>
            </span>
            <svg viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="m1 1.25 5 5 5-5" />
            </svg>
          </Button>
        ))}
        {Object.entries(panels).map(([name, panel]) => (
          <div className="picker-panel" key={name} id={`${id}${name}`} data-open={open === name} inert={open !== name}>
            <div>{panel}</div>
          </div>
        ))}
      </div>
      <Action href={bookFor('frames', `I like the look of ${/^[AEIOU]/.test(words) ? 'an' : 'a'} ${words.toLowerCase()}.`)}>Book a Visit</Action>
    </section>
  )
}

function Group({ label, pills, children }) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className={pills ? 'picker-pills' : 'picker-swatches'}>{children}</div>
    </fieldset>
  )
}

function Swatch({ group, name, look, checked, onChoose, onPress }) {
  return (
    <label className="picker-swatch" onClick={onPress}>
      <input type="radio" name={group} checked={checked} onChange={onChoose} style={{ background: look }} />
      {name}
    </label>
  )
}
