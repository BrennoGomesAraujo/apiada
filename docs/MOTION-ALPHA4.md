# Motion & dashboard — Alpha.4

Based on the Alpha.3 project and supplied Bencho Eye Tracker source (MIT, https://bencho.dev/blocks/eye-tracker). Native SVG and DOM, not a React runtime. Existing Morphicons package remains unchanged.

- Shared Watcher in the header (decorative, link remains functional) and welcome panel (interactive). Eye and mouth points share yaw/pitch projection; direct SVG attributes, one spring frame loop, intersection and visibility pause, reduced motion.
- Dashboard metrics use explicit grid rows; mobile shows two metrics and a wide mode metric. Shortcuts and sidebar are responsive.
- Dark mode uses the existing server-side age and consent check. The entire viewport is captured for a circular palette reveal; CSS fallback and reduced-motion path. The regular light/dark toggle uses the same motion independently. Account forms stay mounted during mode toggles.

## Manual acceptance
1. Run `npm.cmd install`, `npm.cmd run check`, `npm.cmd test`, `npm.cmd run dev`.
2. On /conta, check mascot in the header and welcome panel, move pointer diagonally, click the welcome mascot.
3. Verify 1440px, 820px, 390px, 320px widths and zoom: no horizontal clipping, accessible tabs and cards.
4. Toggle visual theme; authorize Dark mode and return to clean mode. Check header, bottom navigation, metrics and content filters. Test reduced motion.
5. Verify old features, including likes, reactions, authentication, uploads and API, in a Vercel Preview before production.

No database migration in this release. Automated browser navigation blocked by environment policy; actual visual rendering remains to be verified on a user device.
