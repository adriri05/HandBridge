# HandBridge — Mobile

React Native app. Planned client: connects to the glove over BLE, displays each word and speaks it via TTS, without the web backend. Not built yet: `src/App.tsx` is a placeholder.

## Stack

- React Native
- `react-native-ble-plx` for BLE
- TTS: `react-native-tts` (or platform-native equivalent, TBD)

## Setup

These commands will work once the React Native project is scaffolded.

```
cd mobile
npm install
npx react-native run-android   # or run-ios
```

### BLE permissions

- **Android**: `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT` (API 31+), location permission for BLE scan on older Android versions. Add to `AndroidManifest.xml`.
- **iOS**: `NSBluetoothAlwaysUsageDescription` in `Info.plist`.

## TODO

- [ ] Scaffold actual React Native project (this is a placeholder `src/`, not yet `npx react-native init`'d)
- [ ] BLE scan/connect flow to glove per docs/gesture-protocol.md
- [ ] Parse `W:` and `O:` messages
- [ ] Text display + TTS output
- [ ] Optional: relay words to the web backend over the network
