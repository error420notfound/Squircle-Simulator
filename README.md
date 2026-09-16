# Squircle Lab

An interactive, local-only learning instrument for superellipses, motion derivatives, curvature, and optional browser-native sonification.

## Run

```sh
npm install
npm run dev
```

Run checks with `npm test`, `npm run check`, and `npm run build`.

## Model

The primary learning model is the superellipse:

`|x/a|^n + |y/b|^n = 1`, using `a = b = 1`.

It is sampled with `x(t) = sign(cos t)|cos t|^(2/n)` and `y(t) = sign(sin t)|sin t|^(2/n)`. The app derives velocity, acceleration, and jerk by periodic central differences. Those quantities depend on how `t` moves around the outline; they describe simulated motion. Curvature uses velocity and acceleration but is geometric: it measures how sharply the outline turns.

The graph axis can instead use cumulative normalized arc length, the distance along the perimeter. This mirrors the distinction explained in Figma’s [Desperately seeking squircles](https://www.figma.com/blog/desperately-seeking-squircles/).

`n = 1` is a diamond with true corners. Other non-circle exponents can create non-regular samples at axis crossings under this parameterization. Squircle Lab marks those as singular/undefined rather than drawing misleading huge finite values.

## Comparison and sources

The rounded-rectangle mode deliberately has zero edge curvature, constant circular-arc curvature, and undefined join points. The article’s central observation is that smoothly constructed corners ease their curvature instead of abruptly joining line to arc.

The article also explains that Figma’s production construction uses cubic Bézier curves and corner smoothing. This app does **not** claim that a superellipse is Figma’s or Apple’s exact curve, and it intentionally does not include an unverified Bézier reconstruction.

## Sound

Sound is disabled until **Enable sound** is pressed. Each graph is independently normalized from its finite 5th–95th-percentile range and mapped into a restrained logarithmic frequency range. Curvature is the clearest warm tone; jerk is deliberately clamped and restrained. Invalid values never reach Web Audio parameters. Audio uses the browser Web Audio API only—no files or audio library.

Keyboard: Arrow keys scrub; Shift+Arrow moves farther; Space plays/pauses; `M` mutes. The same explanations and live readouts remain available without sound.
