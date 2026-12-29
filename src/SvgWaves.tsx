import { BARRIER_WIDTH } from './orbitTrack.ts'
import { revealClip, revealProgress } from './preloader.ts'
import { isolation, setRendererInfo } from './perf'
import { animate } from './animation'
import { useId, useLayoutEffect, useRef, useState } from 'react'
import {
  advance,
  focusPlane,
  focusRegion,
  focusMaskRegion,
  focusWeights,
  focusContrast,
  FOCUS_BLURS,
  FOCUS_BANDS,
  FOCUS_STOPS,
  taperedPath,
  type Line,
} from './waves.ts'

export function SvgWaves({ lines, paused, states, reason, revealElapsed = 500, externalBarrier = false }: {
  lines: Line[]; paused: boolean
  states: { current: { travel: number; bend: number }[] }
  externalBarrier?: boolean; revealElapsed?: number; reason: string
}) {
  const id = useId().replace(/:/g, '')
  const [size, setSize] = useState({ width: 390, height: 840 })
  const shapes = useRef<(SVGPathElement | null)[]>([])
  const plane = focusPlane(size.width, size.height, lines)
  const blurs = FOCUS_BLURS
  const bands = FOCUS_BANDS
  const stops = FOCUS_STOPS
  const stopped = paused
  const svg = useRef<SVGSVGElement>(null)
  const current = useRef(lines)
  const revealTime = useRef(revealElapsed)
  const revealValue = useRef(-1)
  function draw(dt: number) {
    revealTime.current = stopped ? 500 : Math.min(500, revealTime.current + dt * 1000)
    const progress = revealProgress(revealTime.current)
    if (svg.current && progress !== revealValue.current) {
      svg.current.style.clipPath = revealClip(progress)
      revealValue.current = progress
    }
    current.current.forEach((line, i) => {
      const state = (states.current[i] ??= { travel: 0, bend: 0 })
      advance(state, line, dt)
      shapes.current[i]?.setAttribute(
        'd',
        taperedPath(line, state.travel, state.bend, size.width, size.height, true),
      )
    })
  }
  useLayoutEffect(() => {
    const element = svg.current!
    const resize = () => {
      const { width, height } = element.getBoundingClientRect()
      if (!width || !height) return
      setSize((old) =>
        old.width === width && old.height === height ? old : { width, height },
      )
    }
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    resize()
    return () => observer.disconnect()
  }, [lines.length])
  useLayoutEffect(() => {
    setRendererInfo({ renderer: 'svg', reason, backing: null, vertices: null })
    current.current = lines
    states.current.length = lines.length
    draw(0)
  }, [lines, size, stopped])
  useLayoutEffect(() => {
    if (stopped) return
    return animate(delta => { draw(delta / 1000) }, false, 'waves')
  }, [stopped, size])
  return (
    <svg
      ref={svg}
      data-renderer="svg"
      data-renderer-reason={reason}
      aria-hidden="true"
      width="100%"
      height="100%"
      viewBox={`0 0 ${size.width} ${size.height}`}
      preserveAspectRatio="none"
      fill="none"
      stroke="black"
    >
      <defs>
        {blurs.map((blur, i) => (
          <g key={i}>
            <linearGradient
              id={id + '-ramp-' + i}
              gradientUnits="userSpaceOnUse"
              x1={plane.origin[0]}
              y1={plane.origin[1]}
              x2={plane.bottom[0]}
              y2={plane.bottom[1]}
            >
              {stops.map((t) => (
                <stop
                  key={t}
                  offset={t}
                  stopColor="white"
                  stopOpacity={focusWeights(t)[i] * focusContrast(t)}
                />
              ))}
            </linearGradient>
            <mask
              id={id + '-mask-' + i}
              maskUnits="userSpaceOnUse"
              {...focusMaskRegion(size.width, size.height, plane.axis, plane.length, i)}
              style={{ maskType: 'alpha' }}
            >
              <rect
                {...focusMaskRegion(size.width, size.height, plane.axis, plane.length, i)}
                fill={'url(#' + id + '-ramp-' + i + ')'}
              />
            </mask>
            {blur > 0 && (
              <filter
                id={id + '-blur-' + i}
                filterUnits="userSpaceOnUse"
                {...focusRegion(
                  size.width,
                  size.height,
                  plane.axis,
                  bands[i][0] * plane.length,
                  bands[i][1] * plane.length,
                  4 * FOCUS_BLURS[3] + 1,
                )}
                colorInterpolationFilters="sRGB"
              >
                <feGaussianBlur stdDeviation={blur} />
              </filter>
            )}
          </g>
        ))}
        {lines.map((_, i) => (
          <path
            key={i}
            id={id + '-line-' + i}
            ref={(el) => {
              shapes.current[i] = el
            }}
          />
        ))}
      </defs>
      <g style={{ isolation: 'isolate' }}>
        {blurs.map((blur, i) => (
          <g
            key={i}
            mask={'url(#' + id + '-mask-' + i + ')'}
            style={{ mixBlendMode: 'plus-lighter' }}
          >
            <g filter={blur && isolation !== 'no-filters' ? 'url(#' + id + '-blur-' + i + ')' : undefined}>
              {lines.map((line, j) => (
                <use
                  key={j}
                  href={'#' + id + '-line-' + j}
                  fill="black"
                  stroke="none"
                  opacity={line.opacity / 100}
                />
              ))}
            </g>
          </g>
        ))}
      </g>
      {!externalBarrier && <line
        x1={plane.start[0]}
        x2={plane.end[0]}
        y1={plane.start[1]}
        y2={plane.end[1]}
        strokeWidth={BARRIER_WIDTH}
        strokeOpacity="0.22"
      />}
    </svg>
  )
}
