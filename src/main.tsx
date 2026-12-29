import { isolation, perfEnabled } from './perf'
import { Preloader } from './Preloader.tsx'
import { PerfReadout } from './PerfReadout'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Waves, useReducedMotion } from './Waves'
import { defaults, edit, type Line } from './waves.ts'
import './style.css'

const sliders = [
  ['amplitude', 'Amplitude', 0, 180, 1, ''],
  ['wavelength', 'Wavelength', 180, 1200, 5, ''],
  ['speed', 'Travel speed', 0, 80, 1, '/s'],
  ['undulation', 'Undulation', 0, 120, 1, '°/s'],
  ['phase', 'Phase', 0, 360, 1, '°'],
  ['thickness', 'Thickness', 0.25, 4, 0.05, 'px'],
  ['opacity', 'Opacity', 0, 100, 1, '%'],
] as const

function App() {
  const [lines, setLines] = useState(defaults)
  const [selected, select] = useState(0)
  const [open, toggle] = useState(false)
  const [version, reset] = useState(0)
  const reduce = useReducedMotion()
  const controls = new URLSearchParams(window.location.search).get('controls') === '1'
  const [override, pause] = useState<boolean>()
  const paused = isolation === 'static' ? true : override ?? reduce
  const line = lines[selected]
  function update(change: Partial<Line>) {
    setLines((old) => edit(old, selected, change))
  }
  return (
    <main>
      <div className="preview">
        <Preloader lines={lines} skip={controls || reduce || new URLSearchParams(window.location.search).get('intro') === '0' || isolation === 'waves' || isolation === 'static' || isolation === 'no-filters'}>
          {(revealElapsed, externalBarrier) => isolation !== 'mark' && <Waves key={version} lines={lines} paused={paused} externalBarrier={externalBarrier} revealElapsed={revealElapsed} />}
        </Preloader>
      </div>
      {perfEnabled && <PerfReadout />}
      {controls && (
        <section>
          {open && (
            <div className="editor">
              <nav aria-label="Select line">
                {lines.map((_, i) => (
                  <button
                    key={i}
                    aria-label={'Line ' + (i + 1)}
                    aria-pressed={selected === i}
                    onClick={() => select(i)}
                  >
                    0{i + 1}
                  </button>
                ))}
              </nav>
              {sliders.map(([key, label, min, max, step, unit]) => (
                <label key={key}>
                  {label}
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={line[key]}
                    onChange={(e) => update({ [key]: e.target.valueAsNumber })}
                  />
                  <span>
                    {line[key]}
                    {unit}
                  </span>
                </label>
              ))}
              <div className="direction">
                Direction
                {([-1, 1] as const).map((d) => (
                  <button
                    key={d}
                    aria-pressed={line.direction === d}
                    onClick={() => update({ direction: d })}
                  >
                    {d === 1 ? '↓ Down' : '↑ Up'}
                  </button>
                ))}
              </div>
            </div>
          )}
          <footer>
            <button
              className="expand"
              aria-expanded={open}
              onClick={() => toggle(!open)}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="white"
                strokeWidth="1.7"
                strokeLinecap="round"
              >
                <path d="M3 8H21M3 16H21" />
                <circle cx="8" cy="8" r="2.6" />
                <circle cx="16" cy="16" r="2.6" />
              </svg>
              Wave controls
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              >
                <path d={open ? 'M3 6L8 11L13 6' : 'M3 10L8 5L13 10'} />
              </svg>
            </button>
            <button
              aria-label="Reset all lines"
              onClick={() => {
                setLines(defaults)
                reset(version + 1)
              }}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 4V10H10M4 10A8 8 0 1 1 5 16" />
              </svg>
            </button>
            <button
              className="play"
              aria-label={paused ? 'Play' : 'Pause'}
              onClick={() => pause(!paused)}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  d={paused ? 'M5 2V18L18 10Z' : 'M4 3H8V17H4ZM12 3H16V17H12Z'}
                />
              </svg>
            </button>
          </footer>
        </section>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
