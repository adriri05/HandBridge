# HandBridge

Glove-based communication device. Flex sensors on thumb, index, and middle finger, plus an IMU on the back of the hand, translate finger and hand-motion gestures into text and speech.

## How it works

```
[Glove: ESP32-C3 + 3 flex sensors + IMU] --BLE--> [Web app: text + speech]
        |
        +--> built-in speaker (when no BLE client is connected)
```

The glove picks the word itself: hand orientation (4) x bent finger (3) = 12 words. Clients receive the word as text and do not decode sensor data.

1. **Glove (hardware/)**: reads the sensors, picks the word, plays it on its speaker or sends it over BLE.
2. **Web app (web/)**: React frontend that connects to the glove with Web Bluetooth, shows the word and speaks it.

Phones use the same web app, installable as a PWA.

BLE contract: [docs/gesture-protocol.md](docs/gesture-protocol.md).

## Project structure

| Folder | Purpose |
|---|---|
| [hardware/](hardware/README.md) | Firmware (ESP32/PlatformIO), wiring, parts list |
| [web/](web/README.md) | React app |
| [docs/](docs/) | BLE protocol |

## Status

| Part | State |
|---|---|
| Glove | v1.0.0 prototype on a breadboard |
| Web app | Working code: Bluetooth connection, simulator, speech, history |

Open tasks are listed in each folder's README.
