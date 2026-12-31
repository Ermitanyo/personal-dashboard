# LIFE OS — app

## Run it
Requires Node.js 20+ (tested with 24.14.0).

```bash
cd app
npm install        # first time only
npm run dev        # open the printed URL (usually http://localhost:5173)
```

Your data is saved in this browser's localStorage on this PC. Use **Settings → Export backup** regularly.
Using a different browser, or clearing site data, means starting empty.

## Quality checks
```bash
npm run typecheck   # TypeScript, strict
npm run lint        # ESLint
npm test            # unit tests for the business rules (src/core/*.test.ts)
npm run build       # production build into dist/

# Browser smoke test (uses your installed Chrome; set CHROME_PATH to override):
npm run build
npx vite preview --port 4317 --strictPort    # leave running in one terminal
npm run e2e                                  # in another terminal; screenshots → e2e/shots/
```

## Where things are
- `src/core/` — business rules (no UI): `workEngine.ts` (all clock-in/break/session transitions), `status.ts`, `selectors.ts`, `time.ts`
- `src/store/` — app state + persistence (`lifeStore.ts`), the single clock (`clock.ts`), router
- `src/ui/` — shell, shared controls, screens
- Design docs: `../docs/SYSTEM_ARCHITECTURE.md`, `../docs/STATUS_STATE_MODEL.md`
