# Kountry

A minimal React project with an oversized typographic hero on a sky gradient, built with Vite.

## Development

```sh
npm install
npm run dev
```

Edit `src/App.jsx` to start building the page.

The eye is in `src/components/Eyeball/`. Its procedural shaders come from the supplied `realistic-eyeball.zip`; the demo page and bundled offline Three.js copy are excluded.

The site uses Haffer Regular, a paid font from Displaay Type Foundry, hosted in `public/fonts/`. Its web licence must cover this site's domain.

The hero and its scroll movement are in `src/components/Hero/`. The statement's copy is in `Hero.jsx` and comes from the client's brochure.

The services section under the hero is in `src/components/Services/`. Its photos load from the client's ImageKit folder.

The navbar is in `src/components/Navbar/`. Its Menu button opens nothing yet. Every contact link lives in `src/contact.js`: every Book button opens a WhatsApp chat for now.

The approved phone and desktop settings are applied in `src/index.css` (phone below 768px, desktop from 768px) and preserved in `layout-settings.json`. The controller and its save endpoint have been removed; the layout works with a static production build.

A "kountry eyecare" preloader (`src/components/Preloader/`) covers the page while the 3D eye loads. Its O is a drawn eye. Once loaded, the 3D eye replaces it in place, then the text moves away and the 3D eye expands into the hero, with the headline moving out from behind it. Loading shows for at least 0.9 seconds and at most 6; both limits are at the top of `src/App.jsx`. If the 3D eye cannot load, the drawn eye stays in its place.

## Kiddie Eyecare and VisionCare tabs

`src/components/FeatureTabs/` shares the overlapping layout from flexibleaccordion.framer.website between Kiddie Eyecare and VisionCare. Both compact panels overlap from the left on desktop, with their photos on the right: Kiddie is sky blue and VisionCare is hero green. On phones both panels overlap the bottom of the photo. Haffer and the previous Feature heading/body sizes are preserved. The user removed both bottom navigation rows: the cards are controlled by their tabs only, with no Previous/Next buttons or slide counters. The panel colours are `--feature-panel-blue` and `--feature-panel-green`; the latter uses the generated `--green-deep` hero token.

`src/components/KiddieEyecare/` supplies Overview, Ages, August and All year; the Overview has no eyebrow label. `src/components/VisionCare/` supplies Overview, Basic, Plus and Premium, using the confirmed annual prices and benefits. Photo and copy move together. Each card reserves the tallest slide's space and has independent state. Tabs support Left/Right, Home and End. Only the selected panel and image are exposed to screen readers. Reduced motion removes transitions. Actions use `BOOK_CHILD` and `ASK_MEMBERSHIP` in `src/contact.js`.

## Optional interactive eye (not mounted)

`src/components/InteractiveEye/InteractiveEye.jsx` contains the separate SVG eye with a soft almond outline, pointer tracking, a "GET IN TOUCH" hover/focus transition, and 0.6-second blinks spaced 8–13 seconds apart. It inherits the page's font and text color, supports reduced motion, and cleans up its listeners and animation when unmounted.

It is intentionally not imported or rendered in the app, so it is not visible and starts no animation or event listeners. When it is needed, import it and render `<InteractiveEye href="mailto:your-address" />`. Its default size is 240px, capped at 70vw; override `--interactive-eye-size` on its wrapper or through `className` to resize it. It adds no dependencies.

## Stat card component

`src/components/StatCard/StatCard.jsx` recreates the Biograph fact card's hover interaction: a stationary card reveals an original, moving liquid background and white text. It uses Haffer and, at the user's request, the reference's blue, pearl and faint violet palette. These `--stat-liquid-*` tokens are in `src/index.css`. The procedural surface bends broad reflections through flowing folds, with gently delayed pointer movement. It is not mounted on the homepage. Open `/stat-card.html` during development or in the production preview to review it with confirmed clinic facts.

```jsx
import StatCard from './components/StatCard/StatCard.jsx'

<StatCard value="600" suffix="GHS">
  <p>Your Basic VisionCare plan, paid yearly.</p>
</StatCard>
```

`value`, optional `suffix`, `children`, and optional `className` are the component's props. Wrap three cards in `.stat-card-group` for the joined row. Below 1200px, the reference's centred, stacked layout replaces the desktop scene. Desktop keyboard focus reveals the same effect as hover; touch scrolling is untouched. Reduced motion shows a still background. WebGL is loaded on first interaction, pauses after exit or when hidden, and is disposed on unmount. If WebGL is unavailable, the surface uses solid blue. No reference site scripts or assets are used.

## Production build

```sh
npm run build
npm run preview
```
