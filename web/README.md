# HandBridge: Web

React frontend that connects to the glove from the browser, shows each word and speaks it. See the [BLE protocol](../docs/gesture-protocol.md).

## Frontend

- Connects with Web Bluetooth (Chrome or Edge, on HTTPS or localhost) and retries up to 5 times if the connection drops.
- Simulator mode: pick words from the table without a glove.
- Calibrates the three flex sensors over Bluetooth, step by step, and shows the result for each finger. The simulator plays a sample run.
- Lets you change the text shown and spoken for each of the 12 words, saved in `localStorage`. The glove's own speaker keeps the original audio.
- Shows the last word, the current hand orientation and the last 20 words, kept on the device until cleared.
- Speaks with the browser's speech synthesis. Mute, voice, speed and volume are saved in `localStorage`.

```
cd web/frontend
npm install
npm run dev       # Vite dev server
npm test          # protocol, calibration and word tests (Vitest)
npm run build
```

### PWA

The app can be installed and opens without a network connection after the first visit. `public/manifest.webmanifest` holds the name and icons, and `public/sw.js` caches the files. The service worker is registered only in production builds:

```
npm run build
npm run preview
```

On a phone, installation and Web Bluetooth need HTTPS. Safari on iOS has no Web Bluetooth, so only the simulator works there.

| Path in `frontend/src/` | Contents |
|---|---|
| `hooks/useGlove.js` | Connects transport, parser and speech |
| `lib/protocol.js` | BLE UUIDs, word table, message parser |
| `lib/words.js` | Custom text for the glove's words |
| `lib/calibration.js` | Calibration state, driven by the glove's messages |
| `lib/transports/` | `ble.js` (Web Bluetooth) and `mock.js` (simulator) |
| `lib/speech.js` | Speech synthesis wrapper |
| `components/` | UI sections |
