import test from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Deterministic hook host tests the real component + scheduler without needing
// a browser/DOM package. The optional effects probe uses actual React as well.
test('mark scheduler stops before mounting waves and forwards dropped-frame overshoot', async () => {
  const result = await build({
    stdin: { contents: `
      import {Preloader} from './src/Preloader.tsx';
      import {animate} from './src/animation.ts';
      import * as hooks from 'react';
      export {hooks};
      export let received=null;
      export const render=(skip=false)=>{hooks.reset();return Preloader({skip,children:elapsed=>{
        received=elapsed;return animate(()=>{},false,'waves');
      }})};
    `, resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic',
    define: { 'import.meta.url': '"test://lifecycle"' },
    plugins: [{ name: 'hook-host', setup(b) {
      b.onResolve({ filter: /^react(?:\/jsx-runtime)?$/ }, args => ({ path: args.path, namespace: 'hooks' }))
      b.onLoad({ filter: /.*/, namespace: 'hooks' }, args => ({ contents: args.path === 'react' ? `
        let index=0; export const refs=[]; export const state={value:undefined};
        export let effect; export const reset=()=>{index=0};
        export const useRef=value=>refs[index++]??=( {current:value} );
        export const useState=initial=>{if(state.value===undefined)state.value=initial;return [state.value,value=>{state.value=value}]};
        export const useLayoutEffect=fn=>{effect=fn};
      ` : `export const Fragment="fragment";export const jsx=(type,props)=>({type,props});export const jsxs=jsx;` }))
    } }],
  })
  const original = Object.getOwnPropertyDescriptors(globalThis)
  let now=0, id=0, max=0, hidden=false
  const listeners=new Set<()=>void>()
  const queue=new Map<number,(now:number)=>void>()
  const module={exports:{} as any}
  Object.defineProperties(globalThis, {
    performance:{configurable:true,value:{now:()=>now}},
    document:{configurable:true,value:{get hidden(){return hidden},addEventListener:(_:string,fn:()=>void)=>listeners.add(fn),removeEventListener:(_:string,fn:()=>void)=>listeners.delete(fn)}},
    requestAnimationFrame:{configurable:true,value:(fn:(now:number)=>void)=>{queue.set(++id,fn);max=Math.max(max,queue.size);return id}},
    cancelAnimationFrame:{configurable:true,value:(key:number)=>queue.delete(key)},
    ResizeObserver:{configurable:true,value:class {observe(){} disconnect(){}}},
  })
  try {
    new Function('module','exports',result.outputFiles[0].text)(module,module.exports)
    const api=module.exports
    const mark=api.render().props.children[0]
    assert.equal(mark.type,'svg')
    assert.equal(mark.props.viewBox,'0 0 480 480')
    assert.equal(mark.props['data-phase'],'rest')
    const [iris,cyan,green]=mark.props.children
    assert.equal(iris.props.className,'intro-iris')
    assert.equal(iris.props.transform,'translate(74 81)')
    for(const [group,color] of [[cyan,'#33B1CA'],[green,'#77A341']]) {
      assert.equal(group.type,'g','rotation group is a direct SVG child')
      assert.ok(group.props.className.includes('intro-comet '))
      assert.equal(group.props.transform,undefined,'rotation uses unshifted root coordinates')
      assert.equal(group.props.children.type,'g')
      assert.equal(group.props.children.props.transform,'translate(74 81)')
      assert.equal(group.props.children.props.children.type,'path')
      assert.equal(group.props.children.props.children.props.fill,color)
    }

    const paths=[0,1].map(()=>({attrs:{} as Record<string,string>,setAttribute(k:string,v:string){this.attrs[k]=v}}))
    const irisNode={style:{},setAttribute(){}}
    const groups=paths.map(path=>({style:{},firstElementChild:{removeAttribute(){}},querySelector:()=>path}))
    const element={style:{animationPlayState:'paused'},dataset:{phase:'rest'},
      parentElement:{getBoundingClientRect:()=>({width:390,height:844})},
      setAttribute(){},querySelector:()=>irisNode,querySelectorAll:()=>groups}
    mark.props.ref.current=element
    const cleanup=api.hooks.effect()
    const step=(delta:number)=>{now+=delta;const batch=[...queue.values()];queue.clear();batch.forEach(fn=>fn(now))}
    step(0)
    assert.equal(element.style.animationPlayState,'running')
    step(650)
    hidden=true;listeners.forEach(fn=>fn())
    assert.equal(element.style.animationPlayState,'paused')
    assert.equal(queue.size,0)
    step(5000)
    hidden=false;listeners.forEach(fn=>fn())
    assert.equal(element.style.animationPlayState,'running')
    step(0);step(349)
    assert.equal(element.dataset.phase,'rest','complete eye stays still for the full first second')
    step(1)
    assert.equal(element.dataset.phase,'combine')
    step(480)
    assert.equal(element.dataset.phase,'combine')
    assert.equal(paths[0].attrs.opacity,'0')
    assert.equal(paths[1].attrs.fill,'rgb(119, 163, 65)')
    step(400)
    assert.equal(element.dataset.phase,'sweep')
    assert.equal(api.received,null,'waves remain unmounted while loader owns interpolation')
    step(580)
    assert.equal(element.dataset.phase,'barrier')
    assert.equal(paths[1].attrs.fill,'rgb(0, 0, 0)')
    assert.equal(paths[1].attrs.opacity,'0.22')
    assert.equal(api.hooks.state.value,100,'carry 100ms overshoot into reveal')
    assert.equal(queue.size,0,'intro scheduler has stopped before React commits the renderer')
    cleanup()
    const stopWaves=api.render().props.children[1]
    assert.equal(api.received,100)
    assert.equal(queue.size,1)
    assert.equal(max,1,'at most one pending animation callback across handoff')
    stopWaves();assert.equal(queue.size,0)
    assert.equal(listeners.size,0)

    // A reduced-motion/control/intro=0 bypass immediately mounts full waves.
    const bypass={exports:{} as any}
    new Function('module','exports',result.outputFiles[0].text)(bypass,bypass.exports)
    const stopBypass=bypass.exports.render(true)
    assert.equal(bypass.exports.received,500)
    assert.equal(queue.size,1)
    stopBypass()

    // Enabling reduced motion during cruise permanently cancels the intro.
    const changing={exports:{} as any}
    new Function('module','exports',result.outputFiles[0].text)(changing,changing.exports)
    const initial=changing.exports.render().props.children[0]
    initial.props.ref.current=element
    const dispose=changing.exports.hooks.effect()
    step(0);step(1600);dispose()
    const stopReduced=changing.exports.render(true)
    changing.exports.hooks.effect()
    assert.equal(changing.exports.received,500)
    stopReduced()
    const stopResumed=changing.exports.render(false)
    changing.exports.hooks.effect()
    assert.equal(changing.exports.received,500)
    assert.equal(queue.size,1,'only waves resume; intro remains finished')
    stopResumed()
    assert.equal(queue.size,0)
    assert.equal(listeners.size,0)
  } finally {
    for(const key of ['performance','document','requestAnimationFrame','cancelAnimationFrame','ResizeObserver']) {
      if(original[key])Object.defineProperty(globalThis,key,original[key]);else Reflect.deleteProperty(globalThis,key)
    }
  }
})
