# Optical boundary refinement

One delegated GPT-6.1 Sol subagent (high reasoning) implemented and tested the
wave changes. The user's final instruction restored the exact original organic
six-wave trajectories and responsive .65 mobile spread cap. No spatial fan,
lane offsets, amplitude suppression, frequency changes or curvature replacement
remain. Original geometry hash:
96af6e5d8da1db4ab6e04f1a83603c68c2fa5d2e9463f6c6da06c22143e43880.

Accepted visual changes: focus nodes [0,.12,.42,1], blur sigmas [0,1.2,2.6,4.2]
CSS px, smooth contrast from 1 at the true tangent to .84 below it, default
upper opacities 90–98%. At and above the tangent, waves are exactly crisp.
The SVG fallback and WebGL shader share focus parameters; existing static
SVG stop interpolation is within .003 opacity of the analytic profile. The
existing three blur filters get adequate four-sigma padding; no added layers,
per-frame React state or dynamic masks/filters. GPU buffers remain reusable.

The tangent track, correction plane, endpoints, 2.2px barrier and .22 opacity
remain intact, including persistent same-path handoff. Separate user-directed
comet width calibration measures 7px at390×844 and8.4px at1440×900, enforced
by a direct opposite-edge regression. Timing, radius, taper and caps are intact.
Actual browser/Safari raster quality and iPhone presentation speed require live
verification; local Playwright is unavailable and no packages were installed.
