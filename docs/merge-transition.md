# Predetermined circular track and true tangent

This supersedes shape blending, forced-center flattening, and repeated spins.
The pupil remains at viewport center. Two equal, opposite tapered comet windows
sit on one analytic circle for the first 1000ms. Radius scales with the existing
small mobile/desktop size, with a clear gap around the fixed iris.

`orbitTrack.ts` defines the shared CSS-pixel geometry:
C=(w/2,h/2), U=(w,-h)/hypot(w,h), V=(-Uy,Ux), T=C+R*U.
For signed arc length s<=0, P=C+R*(cos(theta+s/R),sin(theta+s/R)).
For s>=0, P=T+s*V. Both P and its unit tangent agree at s=0.
V points down-right and is perpendicular to the forward wave axis U.

- 0–1000ms: symmetric, still comets and fixed eye.
- 1000–1480ms: cyan advances half a circumference into stationary green.
  Equal windows align exactly; cyan blends to green and retires smoothly so
  only one path remains visible at alignment, without double width/opacity.
- 1480–1880ms: the green window follows the predetermined path. Both head and
  tail traverse circle then tangent; the iris fades as the window exits.
- 1880–2360ms: once the whole segment is straight, extend along that same
  tangent (including its backward continuation) to span the wave bundle.
  The tapered/rounded width profile smoothly becomes a constant 2.2px, black
  with .22 opacity. No spatial chord interpolation or replacement line.
- 2360–2860ms: existing 500ms wave reveal; same static barrier stays visible.

Each window uses the same arc-length parameter and width profile, with 65
samples on each side (130 points total). A tapered tail and semicircular-like
rounded head use normal offsets from the shared unit tangent. Stage clocks
use smoothstep distance easing; phase velocities reach zero at the joins.
Only two bounded paths update during the brief loader, with no layout reads
per frame. Rest is painted from this same track before browser presentation.
No independent SVG rotation, masks, filters, glow, or full-screen effects.

focusPlane uses T as correction origin and V as the barrier direction.
SVG region clipping uses that origin; WebGL receives the same coordinates via
u_focusOrigin on resize. Bypasses and renderer fallback use identical line
endpoints/width/color/opacity. Same SVG/path nodes persist after handoff and
resize from shared geometry, while duplicate renderer barrier draws are disabled.
There is no loader animation loop after waves mount. Wave equations, spacing,
thickness, motion, correction weights, reveal shader and DPR budgets remain.

Hidden time, cleanup, permanent reduced-motion bypass, intro=0, renderer=svg,
controls and existing port visibility behavior are preserved. Future readiness
can gate the deterministic choreography; no simulated network dependency.

Validation includes shared-track opposition symmetry, arc-length speed and C1
continuity, stationary green, exact alignment, stage-boundary position/color/
width continuity, responsive bounds and final endpoints, same GPU focus uniform,
SVG duplicate suppression, hidden pause and one-loop handoff. npm test and the
individual regression suite pass; npm run build passes. Browser smoke requires
existing Playwright; Safari raster appearance and device smoothness need live QA.

Thickness update: COMET_HALF_WIDTH=6.4 source-scaled CSS units restores twice
the previous head width. BARRIER_WIDTH=2.2 CSS px is shared by the persistent
outline, SVG stroke and GPU strip. Width eases continuously into this value;
centerline, orbit radius, timings, colors and wave thicknesses are unchanged.

Measured-width refinement: the final middle-ground width constant produces a
maximum sampled head width of 7.00 CSS px at 390×844 and 8.40 CSS px at
1440×900 (within .001px). The regression measures opposite ribbon edges
directly. Taper, round caps, iris clearance and 2.2px barrier are unchanged.
