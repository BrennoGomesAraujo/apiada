# Motion — Alpha.5

## Ada, the mascot
- `public/watcher.js`. Eyes, cheeks and mouth are points on one sphere; one turn (yaw, pitch) is the state. Hop, press, tuft and sleep are springs on the same loop. Damping is raised to `dt` (frames, not milliseconds). The loop parks when everything has settled, when the tab is hidden and when she is off screen.
- Reactions: `document.dispatchEvent(new CustomEvent('apiada:react',{detail:{kind:'like'|'copy'|'save'|'nav'}}))`. Only visible mascots answer. The interactive one (account welcome panel) also says a line.
- Moods: smile on hover or while talking, laugh on a reaction, wink on copy, smirk when `html[data-mode=dark]`, asleep after 45 s without input (any input wakes her).
- Accessibility: the decorative header mascot is `aria-hidden`; the interactive one is a labelled button; the bubble types into an `aria-hidden` span and carries the whole line in a visually hidden copy so a screen reader hears it once. Reduced motion and Save-Data: static face, no loop, the line appears at once.

## Fluid layer
- `public/motion.js`: one MutationObserver on `#page`. Cards get `--enter-delay` (45 ms steps, capped at 360 ms) and the class `enter`; plain-text `h1` split into words that rise; a pill in the main navigation follows `aria-current`.
- `experience.css`: a spring-eased press (`--ease-spring`) on buttons, tabs and the view switch.
- Everything is disabled by `prefers-reduced-motion` and Save-Data.

## Licence note
Only the Eye tracker source supplied by the project owner (MIT) is adapted. The Bencho licence page could not be read when this was written, so the other Bencho blocks were not copied; the motion layer is original code. Confirm the licence terms at bencho.dev/licence before publishing.

## Manual acceptance
1. `npm.cmd install`, `npm.cmd run check`, `npm.cmd test`, `npm.cmd run dev`.
2. Header: move the pointer around, press like and copy on a card, change page. On /conta click the welcome mascot five times quickly.
3. Check 1440, 820, 390 and 320 px, light, Dark mode and reduced motion.
4. Explorar: scroll to load more; cards cascade in; filters never show empty boxes.
