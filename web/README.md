# HandBridge: Web

React frontend that connects to the glove from the browser, shows each word and speaks it. See the [BLE protocol](../docs/gesture-protocol.md).

## Frontend

- Connects with Web Bluetooth (Chrome or Edge, on HTTPS or localhost) and retries up to 5 times if the connection drops.
- Simulator mode: pick words from the table without a glove.
- Shows the last word, the current hand orientation and the last 20 words (not persisted).
- Speaks with the browser's speech synthesis. Mute, voice, speed and volume are saved in `localStorage`.

```
cd web/frontend
npm install
npm run dev       # Vite dev server
npm test          # protocol parser tests (Vitest)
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
| `lib/transports/` | `ble.js` (Web Bluetooth) and `mock.js` (simulator) |
| `lib/speech.js` | Speech synthesis wrapper |
| `components/` | UI sections |

## Backend

Skeleton, not used by the frontend. It serves `GET /health` and a WebSocket at `/gesture-stream` that echoes what it receives. Port 3001, or `PORT`.

```
cd web/backend
npm install
npm run dev
```

## TODO

- [ ] Decide whether the backend is needed (for example, shared history)
- [ ] If it is: define the REST/WebSocket contract and replace the echo
- [ ] If multi-user support is needed: authentication
