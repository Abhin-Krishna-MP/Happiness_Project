# Happiness Projects

The public experience is a Next.js application. The home route uses the Golden Journey engine in `src/components/journey`. Service detail routes, MongoDB content, Prisma, admin workflows and enquiry endpoints are shared application infrastructure.

- Read service data from the existing catalogue provider rather than hard-coding inventory, availability or prices.
- Keep the journey timeline deterministic. Use native scroll and one persistent WebGL canvas. Map each normalized scroll position to a camera and mesh pose independent of the previous frame. Keep static service illustrations for WebGL or asset failures.
- Keep the experience keyboard operable with reduced-motion and a non-WebGL fallback.
- Store generated art sources in `assets/journey/source` and optimized files in `public/journey`. Identify representative imagery in its manifest.
- Use a local preview or intercepted API responses for browser submission tests. Never send production enquiries as a test.
- Run `npm run typecheck` and `npm test` after code changes. Run `scripts/verify-journey.cjs` against local Next.js with Playwright available. Document browser checks in `docs/VISUAL_QA.md`.
