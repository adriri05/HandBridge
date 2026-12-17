# HandBridge: Web

**English** | [Español](README.es.md)

React frontend that connects to the glove from the browser, shows each word and speaks it. See the [BLE protocol](../docs/gesture-protocol.md).

## Frontend

- Connects with Web Bluetooth (Chrome or Edge, on HTTPS or localhost) and retries up to 5 times if the connection drops.
- Simulator mode: pick words from the table without a glove.
- Calibrates the three flex sensors over Bluetooth, step by step, and shows the result for each finger. The simulator plays a sample run.
- Lets you change the text shown and spoken for each of the 12 words, saved in `localStorage`. The glove's own speaker keeps the original audio.
- Shows the battery level when the glove reports it. The simulator reports a fixed 80 %.
- Shows the last word, the current hand orientation and the last 20 words, kept on the device until cleared.
- Speaks with [Piper](https://github.com/rhasspy/piper) voices generated in the browser, the same on every device. The browser's speech synthesis covers the time while a voice downloads, or if it cannot load. Mute, voice, speed and volume are saved in `localStorage`.
- Each voice is a download of about 63 MB, made on first use (connecting or choosing it) and kept on the device. It comes from Hugging Face, and the speech runtime from cdnjs and jsDelivr. Voice licenses, from their model cards: Davefx CC0, Claude Apache 2.0, Ald Unlicense, Sharvard CC BY 3.0 (credited in the app). The two Sharvard voices share one 77 MB file. The phonemizer (espeak-ng) is GPL-3.0.

```
cd web/frontend
npm install
npm run dev       # Vite dev server
npm test          # protocol, calibration and word tests (Vitest)
npm run build
```

The app is served under `/HandBridge/`, locally too: open the URL Vite prints.

### Deploy

Every push to `main` that changes `web/` runs the tests, builds and publishes to <https://adriri05.github.io/HandBridge/> (`.github/workflows/pages.yml`). If the repository is renamed, change `base` in `vite.config.js`.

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
| `lib/speech.js` | Speaks a word, with a browser voice as fallback |
| `lib/piper.js` | Piper voices: download, loading and audio generation |
| `components/` | UI sections |
