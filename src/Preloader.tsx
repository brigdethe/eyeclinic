import { morphFrame, outlinePath, morphStart } from './merge.ts'
import { defaults, type Line } from './waves.ts'
import { animate } from './animation'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { advanceIntroTime, introFrame, cyanCometPath, greenCometPath, handoffTime, sweepStart, flattenStart, introTiming } from './preloader.ts'

// Only the short single-comet morph updates paths. Stop before waves mount;
// retain the same SVG as a static barrier with resize-only geometry updates.
export function Preloader({ skip, children, lines = defaults }: {
  skip: boolean; lines?: Line[]; children: (revealElapsed: number, externalBarrier?: boolean) => ReactNode
}) {
  const mark = useRef<SVGSVGElement>(null)
  const activeLines = useRef(lines)
  activeLines.current = lines
  const progress = useRef(0)
  const bypass = useRef(skip)
  if(skip) bypass.current=true
  const finished = useRef(skip)
  const [revealElapsed, reveal] = useState<number | null>(skip ? 500 : null)

  useLayoutEffect(() => {
    if (finished.current || skip) {
      finished.current = true
      if (skip) reveal(500)
      return
    }
    const element = mark.current!
    let {width,height}=element.parentElement!.getBoundingClientRect()
    const iris=element.querySelector<SVGGElement>('.intro-iris')!
    const groups=element.querySelectorAll<SVGGElement>('.intro-comet')
    const paths=Array.from(groups,group=>group.querySelector('path')!)
    let morphing=false
    const paint = () => {
      const ease=(t:number)=>{const v=Math.max(0,Math.min(1,t));return v*v*(3-2*v)}
      const combine=ease((progress.current-morphStart)/introTiming.approach)
      const sweep=ease((progress.current-sweepStart)/introTiming.sweep)
      const flatten=ease((progress.current-flattenStart)/introTiming.flatten)
      const frame=morphFrame(width,height,activeLines.current,combine,sweep,flatten)
      if(!morphing) {
        Object.assign(element.style,{width:'100%',height:'100%',left:'0px',top:'0px',transform:'none'})
        groups.forEach(group=>{group.style.transform='none';group.firstElementChild!.removeAttribute('transform')})
        morphing=true
      }
      element.setAttribute('viewBox',`0 0 ${width} ${height}`)
      element.dataset.phase=progress.current<morphStart?'rest':flatten===1?'barrier':flatten>0?'flatten':sweep>0?'sweep':'combine'
      const scale=Math.min(width<768?142.857:171.429,width*.9,height*.9)/480
      iris.setAttribute('transform',`translate(${width/2-166*scale} ${height/2-159*scale}) scale(${scale})`)
      iris.style.opacity=String(frame.eyeOpacity)
      paths.forEach((path,i)=>{
        path.setAttribute('d',outlinePath(frame.points[i]))
        path.setAttribute('fill',frame.fills[i]);path.setAttribute('opacity',String(frame.opacity*frame.opacities[i]))
      })
    }
    const observer=new ResizeObserver(()=>{
      const rect=element.parentElement!.getBoundingClientRect()
      width=rect.width;height=rect.height;paint()
    })
    observer.observe(element.parentElement!)
    paint()
    // Retain only this cheap resize observer after handoff; no intro rAF.
    const onResizeCleanup=()=>observer.disconnect()
    let elapsed = 0
    let started = false
    // Pause compositor animation along with the scheduler when Safari hides
    // the page. Hidden time must not consume the settled-logo interval.
    const visibility = () => {
      element.style.animationPlayState = started && !document.hidden ? 'running' : 'paused'
    }
    document.addEventListener('visibilitychange', visibility)
    const stop = animate(delta => {
      if (!started) { started = true; visibility() }
      elapsed = advanceIntroTime(elapsed, delta)
      progress.current=elapsed
      paint()
      if (elapsed >= handoffTime) {
        document.removeEventListener('visibilitychange', visibility)
        finished.current = true
        // Carry dropped-frame overshoot into the existing wave reveal clock.
        reveal(elapsed - handoffTime)
        return false
      }
      const phase = introFrame(elapsed).phase
      if (elapsed < morphStart && element.dataset.phase !== phase) element.dataset.phase = phase
    }, true, 'intro')
    return () => { stop(); onResizeCleanup(); document.removeEventListener('visibilitychange', visibility) }
  }, [skip])

  if (bypass.current) return children(500, false)
  return (
    <>
    <svg ref={mark} className="intro-mark" data-phase="rest" viewBox="0 0 480 480" aria-hidden="true"
      >
      <g className="intro-iris" transform="translate(74 81)">
        <circle cx="166" cy="159" r="82" fill="#33B1CA" />
        <circle cx="166" cy="159" r="45" fill="#000000" />
        <circle cx="136" cy="132" r="14" fill="#FFFFFF" />
      </g>
      <g className="intro-comet intro-comet-cyan">
        <g transform="translate(74 81)">
          <path d={cyanCometPath} fill="#33B1CA" />
        </g>
      </g>
      <g className="intro-comet intro-comet-green">
        <g transform="translate(74 81)">
          <path d={greenCometPath} fill="#77A341" />
        </g>
      </g>
    </svg>
    {revealElapsed !== null && children(revealElapsed, true)}
    </>
  )
}
