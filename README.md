# NoiseWatch – Noise Pollution Mapping and Monitoring System

## Project overview

NoiseWatch is a React-based project for viewing noise readings, checking locations on a map and keeping a record of observations. The interface is designed for a city monitoring use case.

## Main modules

- **Overview:** summary cards, recent readings and noise categories.
- **Noise Map:** view recorded locations, search by place, filter by category and switch between street and satellite maps.
- **Live Monitor:** capture microphone input in the browser and calculate a relative sound estimate.
- **Analytics:** view charts based on the readings stored in the app.
- **Alerts:** check readings that cross the selected threshold and mark alerts as read.
- **Reports:** export readings as CSV or print a formatted report and save it as PDF.
- **Locations:** add, remove and change the status of monitoring locations.
- **Devices:** add and manage local records for microphones and other monitoring devices.
- **Awareness:** read short notes about noise pollution and ways to reduce noise.
- **Settings:** change the display name, alert threshold, notifications and theme.

## Technology used

- React and JavaScript
- Vite
- CSS
- React Leaflet and OpenStreetMap
- Recharts
- Web Audio API and browser Geolocation API
- Browser localStorage

## Run the project

Install Node.js 20 or later. Open this folder in VS Code and run:

```bash
npm install
npm run dev
```

Open the local address shown in the terminal. To make a production build, run:

```bash
npm run build
```

## Current project scope

This version contains the frontend only. Readings, locations, device records and preferences are stored in the browser using localStorage. They are not shared between users or devices. The project does not yet have a Node.js/Express backend, MongoDB database, login system or live IoT sensor connection.

The map starts with example locations so that the screens can be explored before real monitoring data is connected. Replace these example records with verified readings when a backend or sensors are added.

## Microphone measurement note

The live monitor uses the Web Audio API to calculate an RMS-based estimate from microphone input. The displayed number is a relative, uncalibrated estimate. It is **not** a certified dB SPL or dB(A) measurement. Microphone hardware, distance, room conditions and automatic gain control can affect the result. Use a calibrated sound-level meter for accurate measurements.

Microphone access normally requires `localhost` or HTTPS. Audio is processed in the browser; raw microphone audio is not uploaded by this frontend. A saved numeric estimate and optional location are kept in local browser storage.

## Report export

The CSV option downloads the readings currently stored in the browser. The PDF option opens the browser print window. Select **Save as PDF** to save the report. This is a client-side print operation.

## Recent frontend improvements

- Refreshed the visual system with a restrained field-work palette, less decorative gradients, clearer spacing, and consistent hover/focus states.
- Light appearance is the first-run default; Dark mode remains available in Settings and is remembered locally.
- Added a JSON workspace backup and restore action in the top bar. Restore validates the NoiseWatch backup structure and asks before replacing current browser data.
- Added a keyboard shortcut: `Ctrl + K` (or `Cmd + K`) opens the Noise Map search; `Esc` closes the mobile navigation drawer.
- Analytics now filters records by their actual saved timestamp for Today / Last 7 days / Last 30 days / All time. New readings store an ISO timestamp; older sample labels remain supported where possible.
- Added optional browser desktop notifications. The user must explicitly grant permission; in-app alerts continue to work independently.
- Backup restore validates individual reading, alert, location and device records before replacing current local data.
- Added unit tests for noise classification, reading summaries, backup validation and date-range filtering.

## APIs and browser capabilities used

This frontend does not call a private or invented backend API. It uses browser capabilities and map tile services that are appropriate for a client-only prototype:

- `navigator.mediaDevices.getUserMedia()` — microphone permission and audio stream.
- Web Audio API (`AudioContext`, `AnalyserNode`) — local audio sample analysis.
- `navigator.geolocation.getCurrentPosition()` — optional current-location lookup.
- Notifications API (`Notification.requestPermission()` and `new Notification()`) — optional desktop alerts after explicit user permission.
- `localStorage` — local persistence for readings, alerts, devices, locations and preferences.
- `Blob`, `URL.createObjectURL()`, File API and JSON — CSV/JSON backup export and JSON restore.
- Leaflet with OpenStreetMap / Esri tile URLs — map display. Tile availability and provider terms depend on the chosen service.

No backend REST API, authentication endpoint, MongoDB connection, or IoT ingestion API is included or claimed. Those require a separately deployed backend and sensor/data provider.

## Tests

Run `npm test` to execute the built-in Node.js unit tests. Run `npm run build` to verify the Vite production build after dependencies are installed.

### Browser acceptance checklist

1. Open Overview; switch Light/Dark in Settings and refresh to confirm the choice persists.
2. Open Noise Map; search a location, change category, toggle markers, switch Street/Satellite, and try Locate Me after granting browser permission.
3. Open Live Monitor on `localhost` or HTTPS; grant microphone permission, start, stop, and save a reading.
4. Set the threshold, enable in-app notifications, save a reading above it, and check the Alerts page.
5. In Settings, optionally grant desktop notification permission and repeat the threshold test.
6. Open Analytics; switch Today / Last 7 days / Last 30 days / All time and confirm summary values and location rows change.
7. Download a JSON backup, clear or change local data, then restore the backup and verify the confirmation prompt and restored data.
8. Export CSV and generate the PDF through the Reports page.
9. Add/toggle/remove locations and register/toggle/remove devices; refresh and verify local persistence.
10. Use `Ctrl + K` / `Cmd + K` to focus map search and `Esc` to close the mobile navigation.

## Measurement and data limitations

Microphone values remain device-dependent RMS-based relative estimates, not calibrated dB SPL or dB(A). Example map points and historical readings are illustrative. Do not use this prototype for regulatory compliance or safety decisions.
