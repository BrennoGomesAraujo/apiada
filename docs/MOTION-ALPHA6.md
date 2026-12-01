# Motion — Alpha.6

## The mascot (`public/watcher.js`)
- The smile from the home ticket: a ring (r 58 in a 150 box), two short eyes, the ticket's curve. Eyes and mouth are points on one sphere inside the ring; one turn (yaw, pitch) is the state, sprung toward the pointer. Foreshortening narrows the eye that heads for the rim. Eyes are written as sizes, never scales, so corners stay round.
- One loop for every mascot. Damping is raised to `dt` (frames, not milliseconds). The loop parks when everything has settled, when the tab is hidden, and for any mascot that is off screen. Reduced motion and Save-Data: a static face.
- Where she appears: header (butter tile, decorative), the home ticket (bare ring), the account welcome panel (cream tile, interactive: press her and she answers; five fast presses make her dizzy).
- `document.dispatchEvent(new CustomEvent('apiada:react',{detail:{kind:'like'|'copy'|'save'|'nav'}}))` makes visible mascots hop, laugh or wink.
- Based on Bencho's MIT Eye tracker; the mapped tokens (`--card`, `--fill-slab`, `--fill-on`, `--font-ui`) live on the mascot's own root. Confirm the licence at bencho.dev/licence before publishing.

## Dark mode ignition (`public/theme-motion.js`)
- `transitionTheme(commit, origin, {effect:'fire'|'sun'})`. The page is revealed by the View Transition circle from the button; the fire is a canvas that rides the same transition as its own named layer (`fx-fire`) so it paints above both snapshots, and it reads the circle's real progress from the animation so the burning edge is always where the new page begins.
- Without View Transitions the commit happens with a short palette fade. Reduced motion and Save-Data use the quiet path.

## Manual acceptance
1. `npm.cmd install`, `npm.cmd run check`, `npm.cmd test`, `npm.cmd run dev`.
2. Header and home ticket: move the pointer around, the eyes follow. Press like and copy on a card.
3. Dark mode: click the flame. Check 1440, 820, 390 px; then turn on reduced motion and click again.
4. Login with e-mail, with `usuario` and with `@usuario`; a wrong username and a wrong password show the same message. Apply `supabase/migrations/202612020001_login_by_username.sql` first.
5. Press "Mostrar" on the password field: it stays centred.
