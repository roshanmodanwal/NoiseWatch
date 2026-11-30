# NoiseWatch validation report

Date: 30 November 2026

## Passed in this review

- `node --test` — 5 tests passed, 0 failed.
- TypeScript transpilation syntax check with JSX enabled — `src/App.jsx`, `src/main.jsx`, `src/utils/noise.js`, and `vite.config.js` passed.
- `package.json` JSON parse — passed.
- Noise classification boundary tests — passed.
- Reading summary and empty-data tests — passed.
- Backup validation tests, including malformed individual records — passed.
- Date-range tests for Today / Last 7 days / Last 30 days / All time — passed.
- CSS review — responsive breakpoints, hover transitions, focus-visible styles and reduced-motion support are present.

## Not verified in this environment

- `npm run build` and full browser end-to-end testing were not completed. The project dependencies are not present in this workspace, and `npm install --offline` could not find the Vite plugin in the local npm cache. Run `npm install`, `npm test`, and `npm run build` on the target Windows machine.
- Live map tiles, microphone, geolocation and desktop notifications require internet access and browser permissions. Desktop notifications are optional and require explicit permission.

## Changes in this review

- New live readings now include an ISO `createdAt` timestamp.
- Analytics date ranges now use actual timestamps instead of treating every record with an old `Today` / `Yesterday` label as recent.
- Legacy sample date labels (`Today`, `Yesterday`, and parseable date strings) remain supported.
- JSON restore now checks record-level fields before replacing current local data.
- Added regression tests for date filtering and malformed backup records.

## Scope and measurement notes

This remains a React frontend prototype using browser localStorage. It does not include a backend REST API, authentication service, MongoDB, or real IoT sensor ingestion. Microphone values are device-dependent RMS-based relative estimates, not certified dB SPL / dB(A). Example records and map points are illustrative.
