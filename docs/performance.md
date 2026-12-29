> Current intro update: the normal entry now runs the inline Kountry eye comet
> preloader before the unchanged WebGL reveal. See [preloader.md](preloader.md)
> for its specification and current validation. The waves-only entry and old
> one-stroke intro descriptions below are historical.

# Current renderer: WebGL ribbons, waves-only root

The actual iPhone still stuttered after the scheduler, mask-bound and preloader
changes. The default is now a WebGL 1 canvas, with one triangle strip per wave
and one strip for the existing slanted barrier. The normal root has no preloader.
SVG is mounted only for explicit `?renderer=svg` or a failed/lost WebGL context.
Both are bundled for immediate fallback, but never mounted or animated together.
Controls and the background styling remain unchanged; the canvas itself is
transparent, cleared to RGBA zero and composited with premultiplied alpha.

## Geometry, focus and cost

- All six defaults, rates/directions, phase, responsive diagonal/spread, spline
  source rounding, two samples per quadratic, normals, taper and guard planes
  are retained. Numeric centerlines match the approved SVG ribbon midpoints
  within the old final two-decimal rounding tolerance. No motion quantization,
  frame gate, delta clamp, adaptive speed or per-frame React update is used.
- `ribbonGeometry.ts` fills reusable typed arrays; one fixed GPU buffer is
  updated with `bufferSubData`. No per-frame SVG path/mask/filter mutations,
  Gaussian render passes, textures, offscreen framebuffers or CSS filters run
  on the default path. The canvas is the single transparent compositing layer.
- `ribbonShaders.ts` integrates a Gaussian across each ribbon's width using an
  erf approximation. It blends the same sigma values **0 / 0.8 / 1.6 / 2.6 CSS
  pixels** with the original complementary smoothstep weights at **0 / 0.25 /
  0.6 / 1**. The focus coordinate uses the same diagonal axis and origin
  `(2w/3, h/3)`. At and above the barrier the profile is absolutely unblurred;
  pixel coverage antialiasing preserves the energy of subpixel lines. Below
  the barrier, Gaussian profiles include a pixel footprint correction.
- Feather strips extend four maximum sigmas plus a pixel beyond the physical
  half width. Tails beyond that support contribute under 0.007% of the Gaussian
  integral. The half width/opacity remain the originals. Normal-profile blur
  approximates a local 2D Gaussian; curved sections, crossings and analytic AA
  will not be pixel-identical to SVG rasterization. In particular, SVG blurs
  each already-composited wave group before adding focus layers; WebGL blends
  each wave's final profile. Device A/B screenshots must judge those differences.
- Backing DPR is capped at **2**, and backing area at **2,000,000 pixels**,
  respecting `MAX_RENDERBUFFER_SIZE`. A 390×844 DPR-3 device uses **780×1688 =
  1,316,640 pixels**, versus 2,962,440 at native DPR 3. These are buffer sizes,
  not GPU timing/memory measurements. No depth/stencil/MSAA or retained
  backbuffer is requested. Shader coverage supplies AA.
- Initialization, compilation/link/allocation failure and context loss switch
  to the original SVG. The GPU scheduler stops before fallback; accumulated
  travel/bend survive. There is no automatic context retry loop. SVG fallback
  can have the same performance limits as before, identified in the readout.
- Hidden documents cancel callbacks and exclude hidden time on resume. Pause
  and reduced motion leave static geometry; parameter edits still redraw it.
  Explicit Play remains the existing reduced-motion override. Resizes update
  buffers and uniforms only when actual dimensions or effective DPR change.

The API choices and context-loss handling follow
[MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)
and the documented
[context-loss event](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextlost_event).
Canvas2D was rejected because reproducing this focus field with blur passes
would keep the expensive multipass raster/filter architecture. The local
normal profile avoids that cost with WebGL 1 core features and no extensions.

## Measurements and verification limits

`node tests/ribbon.bench.mjs` measures only six-wave geometry in Node at 390×844:
100 warmups, 600 samples, alternating SVG/WebGL twice. A local run measured:

| Geometry only | p50 | p95 |
| --- | ---: | ---: |
| SVG path generation | 0.99–1.00ms | 1.85–1.89ms |
| Numeric ribbon generation | 0.406–0.407ms | 0.75–0.89ms |

This excludes DOM writes, WebGL upload/driver cost, paints, GPU work and browser
compositing. It cannot demonstrate iPhone presented FPS or guarantee a speedup.
No browser executable, Playwright package, WebKit, or rasterizing DOM was found
in this environment; nothing was installed. Shader scalar math is tested, but
actual shader compilation, canvas presentation, screenshots, Safari rendering,
visual fidelity, and device FPS remain unverified. The WebGL path's testable
assumption is that a few narrow strips and a single canvas cost materially less
than four masked SVG layers with three Gaussian passes on the target iPhone.

Validation performed:

```sh
npm test
node --test --test-isolation=none tests/*.test.ts  # 36 individual regressions
npm run build
node tests/ribbon.bench.mjs
node --check tests/root.browser.mjs
```

Regressions cover original SVG hashes, all sampled centerlines/taper, viewport
coverage, DPR/pixel budgets, barrier geometry, shipping shader continuity and
energy, every fractional callback/elapsed time, pause/edit/reverse, hidden
resume, cleanup, shader/link/allocation failure and context loss. Server-rendered
React tests assert mutually exclusive renderer trees and opt-in readout markup.
GPU lifecycle tests use a mock WebGL context and cannot prove raster correctness.

## Real iPhone A/B on the existing private forwarded port 3000

Use these exact path/query suffixes on the same forwarded preview origin:

| Check | URL |
| --- | --- |
| Normal default, no overlay | `/` |
| Moving WebGL + timings | `/?renderer=webgl&perf=1` |
| Moving original SVG + timings | `/?renderer=svg&perf=1` |
| WebGL + timings + controls | `/?renderer=webgl&perf=1&controls=1` |
| Original SVG + timings + controls | `/?renderer=svg&perf=1&controls=1` |
| Matched initial WebGL still | `/?renderer=webgl&perf=1&isolate=static` |
| Matched initial SVG still | `/?renderer=svg&perf=1&isolate=static` |

Open fresh navigations for each comparison. For moving runs, wait 10–20 seconds
in each, under the same orientation, Safari UI/viewport size and power mode,
then send a screenshot including the readout and describe any visible hitching.
Confirm the first line says `webgl`; `svg` plus an unavailability/loss reason
means fallback. Compare the two static URLs for arrangement, barrier, crisp
thickness, blur progression, intensity and crossings. Try rotation, background/
foreground, controls, pause/Play, and the system reduced-motion setting.
Use Safari Web Inspector's Timelines if available to investigate presentation
hitches even when callback cadence looks normal. Do not infer GPU smoothness
from callback FPS alone.

The `?perf=1` readout updates once per second, outside React, and shows renderer,
run/pause status, viewport/native DPR, rolling callback FPS, mean frame interval,
interval p95, JS submission p95, buffer dimensions, sample count and fallback
reason. Without `perf=1` there is no readout, timer or sampling. The existing
`window.eyePerf.report()` / `.reset()` API remains available only with `perf=1`.
The window is at most 1200 callbacks; zero-gap startup/resume samples do not
bias intervals. Paused readouts retain their last running statistics and say
`paused`. FPS describes **callback cadence**, not presented frames; JS timing
includes CPU geometry and GL submission but excludes GPU completion.

An optional real-browser regression uses an **existing** Playwright installation:

```sh
PLAYWRIGHT_MODULE=/absolute/existing/playwright/index.mjs BROWSER_ENGINE=webkit node --test tests/root.browser.mjs
# Omit BROWSER_ENGINE for existing Chromium. No installs or paid services.
```

It checks page identity/errors, exclusive renderer DOM, screenshot evidence,
static/reduced motion, control edits, DPR budgets, Play/pause, actual context
loss (via WEBGL_lose_context when present), unavailability fallback, and no
readout by default. Mobile and desktop screenshots go to
`/tmp/eyeclinic-renderers`, or `PERF_OUTPUT`. This browser test was authored and
syntax checked, **not executed** here. It requires a working WebGL backend.
The older `perf-effects.mjs` probe remains SVG-only: its DOM harness has no
rasterizing canvas, so it will naturally take SVG fallback. The original intro
harness at `/tests/preloader.html` and its tests remain intact and separate.

The existing detached private Vite preview was verified HTTP 200 on port 3000,
including the new transformed renderer modules. Local sandbox loopback is
isolated; checking that host server requires the host network permission.
No port visibility settings, dependency versions, deployment or Git state were
changed. All work remains uncommitted.

# Historical audit before the WebGL replacement

The sections below record the earlier SVG-only/preloader audit. Their decision
to retain SVG and intro/isolation instructions have been superseded above.
The numeric measurements remain historical, non-rasterizing measurements.

# Animation performance review

The evidence here distinguishes scheduling/JavaScript from rasterization. No
Playwright, WebKit, Chromium or physical iPhone was available. Nothing was
installed. Browser screenshots, actual presented frame rates, paint and GPU
costs have **not** been measured. iPhone smoothness remains to be verified.

## Confirmed causes and changes

- `Waves.tsx` gated geometry updates at 32ms, deliberately yielding only 30
  updates per second on a 60Hz callback stream. The gate is removed. Animation
  follows the browser's own callback cadence, including low-power cadence.
- Preloader deltas were capped at 50ms and wave deltas at 100ms. This slowed
  simulation under load. Both now consume actual visible elapsed time. The
  first mark frame establishes its time origin at zero, so delayed startup
  cannot expose a partially drawn mark. The logical sequence remains 2650ms.
- A shared scheduler cancels hidden work, resets the timestamp on return, and
  cleans up on pause, completion and unmount. Hidden time is intentionally
  excluded; visible dropped-frame time is never discarded.
- Four focus masks covered the whole viewport. Each now covers its gradient's
  nonzero support plus the existing padding. Crisp content above the barrier
  and the final blur layer below it are included. Gaussian sigma, blur filter
  regions, gradient stops, additive blending and every wave parameter remain
  unchanged.
- Ribbons included half a viewport-diagonal of overscan at each end. Only
  original vertices between diagonal guard planes are now submitted, with a
  neighbor beyond each end and a 32 CSS-pixel guard (over twelve times the
  largest Gaussian sigma). Normals and taper still use original neighbors.
  Original in-viewport vertices are identical; no sampling resolution is lost.
- Mark updates keep the stable exact contained path and fractional dash
  interval. Drawing updates only dash length; erase advances the start while
  preserving the final tip. Visibility changes only at empty/nonempty bounds.

## Before/after effects measurements

`tests/perf-effects.mjs` bundles actual React components and uses the existing
external linkedom installation. Strict Mode is enabled. It delivers synthetic
fractional rAF timestamps; DOM bounds are 390×844. This does not rasterize.
Ten seconds of sustained waves, pause/control edits, static reduced-motion
props and complete intro sequences are exercised. Callback JS costs include
React/DOM effects and test-driver overhead; timings are noisy Node results.

| Check | Before | After |
| --- | ---: | ---: |
| Wave updates in 10s with 60Hz callbacks | 300 | 600 |
| Wave update JS p50 | 1.74ms | 1.06ms |
| Wave update JS p95 | 4.10ms | 1.98ms |
| Total callback JS in those 10s | 665ms | 791ms |
| Wave elapsed motion with 200ms gaps | loses half the time | matches elapsed time |
| Intro completion with 100ms gaps | 5300ms | 2800ms |
| Intro completion with 60Hz callbacks | 2667ms | 2683ms |
| Submitted ribbon vertices, six defaults | 4044 | 2172 |
| Sum of mask rectangle areas × DPR 3² | 11.85M pixels | 7.26M pixels |

The new intro includes the first coherent zero-progress frame and completes
on the first callback after its 2650ms timeline; frame quantization explains
the small normal-cadence difference. The slow-stream result is not a change to
phase durations. More wave updates increase total JavaScript and DOM writes;
per-update cost falls. Estimated mask area is **not** allocated GPU memory or
measured paint savings. No claim of doubled presented FPS is justified.

## End-to-end audit and architecture decision

- `main.tsx`, `index.html`, `style.css`: no production Strict Mode wrapper,
  duplicate renderer, service worker or stale asset cache logic. The probe
  additionally tests Strict Mode cleanup. Existing Vite transformed modules
  return HTTP 200; reload the private preview when comparing HMR changes.
- `Preloader.tsx`, `preloader.ts`: contained mark/path/viewBox, rounded fine
  stroke, forward erase and phase continuity retained. Waves remain unmounted
  until reveal; there are no hidden wave filters/loops during mark stages.
- `Waves.tsx`, `waves.ts`: no per-frame React state or layout reads. Size is
  observed and duplicate dimensions are ignored. SVG size changes still need
  geometry/filter updates; mobile dynamic viewport resizing may cost paint.
- The diagonal reveal keeps its soft CSS mask and releases it to `none` at
  completion. It can still require a viewport-sized offscreen surface during
  the 500ms reveal. This has not been profiled in Safari.
- Three animated Gaussian passes, four alpha masks and additive compositing
  remain plausible raster bottlenecks at high DPR. They are not proven to be
  the reported iPhone root cause. Switching blindly to Canvas would require
  reproducing four weighted blur passes, taper, alpha accumulation, DPR and
  resize handling, with browser-specific filter behavior. Retaining bounded
  SVG preserves the approved appearance; no unverified Canvas replacement or
  reduced-resolution blur was shipped.
- Geometry generation still uses the approved sampling/rounding. Guard-plane
  trimming was selected over a polygon-clipping attempt because the effects
  probe showed the latter increased JavaScript cost substantially.

## Reproduce and isolate on the existing private preview

Normal page behavior does not enable profiling. With `?perf=1`, inspect
`window.eyePerf.report()` for bounded rolling callback/JS statistics,
viewport/DPR, module URL and surface estimates. `window.eyePerf.reset()` clears
samples. These statistics do not time GPU rendering.

Use `?perf=1&isolate=mark`, `waves`, `static`, or `no-filters` to separate mark
work, sustained filtered waves, static geometry and moving unfiltered waves.
Use `?perf=1` for the full mark/reveal/wave sequence. Isolation settings are
ignored without `perf=1`. Reduced-motion and controls remain on their existing
routes; the profiler must not be used to infer physical device performance.

```sh
npm test
npm run build
DOM_MODULE=/absolute/existing/linkedom/esm/index.js node tests/perf-effects.mjs
# Optional baseline source directory as final argument; no dependency installs.
PLAYWRIGHT_MODULE=/absolute/existing/playwright/index.mjs node --test tests/preloader.browser.mjs
PLAYWRIGHT_MODULE=/absolute/existing/playwright/index.mjs node tests/perf.browser.mjs
```

The optional browser collector uses 390×844, DPR 3 and Chromium CPU slowdown
4 (configurable with `CPU_SLOWDOWN`). It captures early/transition/sustained
screenshots plus Chrome trace Paint/RasterTask/PrePaint durations for all five
isolations. Set `BROWSER_ENGINE=webkit` for an existing WebKit engine; CPU
throttling and Chrome trace metrics are then unavailable. Files go to `/tmp`
unless `PERF_OUTPUT` is set. Trace tasks may overlap and must not be summed as
wall-clock frame time. No browser or package is installed by either script.
