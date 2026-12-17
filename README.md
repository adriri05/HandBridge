# HandBridge

**English** | [Español](README.es.md)

A communication glove. Hand orientation and the bent finger pick one of 12 words, which plays on the glove's speaker or on a phone through a web app connected over Bluetooth. The words and the web app interface are in Spanish.

<p>
  <img src="docs/media/guante-v1-0.jpg" alt="Glove with three flex sensors and the electronics on the back of the hand" height="420">
  <img src="docs/media/demo-v1-0.gif" alt="Gloved hand bending fingers over a desk" height="420">
</p>

First version (v1.0), powered over USB, without the battery system. [Full video with sound](docs/media/demo-v1-0.mp4) (59 s, 23 MB).

## Contents

- [How to use it](#how-to-use-it)
- [How it works](#how-it-works)
- [The web app](#the-web-app)
- [Hardware](#hardware)
- [Getting started](#getting-started)
- [Power consumption and battery life](#power-consumption-and-battery-life)
- [Problems solved](#problems-solved)
- [Limitations](#limitations)
- [Status](#status)
- [Documentation](#documentation)
- [Credits](#credits)
- [License](#license)

## How to use it

1. Turn the glove on with your hand flat and still. That pose is the 0° reference.
2. Hold your hand in one of the four orientations for 1 s (1.8 s for flat).
3. Bend a finger and hold it for 1 s. The glove says the word.
4. Release the finger before picking another word.

| Orientation | Thumb | Index | Middle |
|---|---|---|---|
| Up | Hola (hello) | Sí (yes) | Calor (hot) |
| Flat | Gracias (thank you) | Vale (okay) | Medialab |
| Down | Adiós (goodbye) | No (no) | Frío (cold) |
| Sideways (hand on its edge) | Comer (eat) | Beber (drink) | Baño (toilet) |

The glove works without a phone. While the web app is connected, the glove's speaker stays quiet and the phone speaks.

## How it works

```mermaid
flowchart LR
    F["3 flex sensors"] --> E["ESP32-C3"]
    I["MPU6050"] --> E
    B["LiPo"] --> E
    E -->|no web app connected| A["MAX98357A and speaker"]
    E <-->|BLE| W["Web app: text and speech"]
```

The glove decides the word. The web app does not interpret sensor data: it receives text (`W:Hola`), the orientation, the battery level and the calibration progress, and only sends the order to calibrate. The full contract is in the [BLE protocol](docs/gesture-protocol.md).

### Orientation

The MPU6050 accelerometer is read every 50 ms and smoothed with an exponential moving average. Two angles come out of it:

| Orientation | Condition, in order of priority |
|---|---|
| Sideways | lateral angle below -35° |
| Up | vertical angle of 10° or more |
| Down | vertical angle of -10° or less |
| Flat | anything else |

An orientation only counts once it stays stable. Flat takes longer, so that moving quickly from up to down does not trigger it.

### Fingers

Each flex sensor forms a voltage divider with a 4.7 kΩ resistor. A finger counts as bent when its reading passes its threshold, which is calibrated for each person from the web app (or by sending `c` on the serial monitor) and stored in the glove's flash. Only one finger has the turn at a time.

## The web app

- Shows the last word, the current orientation, the battery and the last 20 words.
- Lets you change the text of each of the 12 cells. The glove's speaker keeps the original audio.
- Calibrates the fingers step by step and shows the result for each one.
- Speaks with [Piper](https://github.com/rhasspy/piper) voices generated in the browser, the same on every device. Each voice is downloaded once (about 63 MB). The browser voice speaks in the meantime.
- Installs as an app (PWA) and opens without a network after the first visit.
- Has a simulator to try it without a glove.

Web Bluetooth needs Chrome or Edge, on HTTPS or `localhost`. On iOS with Safari only the simulator works.

## Hardware

| Part | Quantity | Role |
|---|---|---|
| ESP32-C3 Super Mini | 1 | Microcontroller and BLE |
| Flex sensor | 3 | Thumb, index and middle |
| 4.7 kΩ resistor | 3 | Divider for each flex sensor |
| MPU6050 (GY-521) | 1 | Hand orientation |
| MAX98357A and speaker | 1 | I2S audio |
| LiPo 3.7 V, 1800 mAh (903052) | 1 | Power |
| HW-373 (TP4056 with protection) | 1 | Battery charging and protection |
| MT3608 | 1 | Boosts the voltage to 5 V |
| Switch | 1 | Power on and off |
| 220 kΩ resistor and 100 nF capacitor | 2 and 1 | Battery level reading |

| Signal | GPIO |
|---|---|
| Flex index, middle, thumb | 1, 0, 2 |
| MPU6050 SDA, SCL | 8, 9 |
| I2S BCLK, LRC, DIN | 5, 6, 7 |
| Battery divider | 3 |

![Wiring schematic v1.1.0](hardware/schematics/v1-1-0.png)

Power wiring, assembly and MT3608 adjustment are in the [battery guide](hardware/bateria.md). Read it before soldering the LiPo: a short circuit can deliver tens of amps, and an unadjusted MT3608 can burn the board.

## Getting started

### Firmware

Requires [PlatformIO](https://platformio.org/).

```
cd hardware
pio run -t upload        # build and flash
pio device monitor       # serial monitor, 115200 baud
```

The first build downloads ESP-IDF and takes several minutes. Do not plug in the ESP32 USB with the battery switch on: the `5V` pin is tied to USB.

If your glove has no battery divider, set `BATERIA_CONECTADA = false` in [config.h](hardware/src/config.h).

### Web app

Requires Node.js.

```
cd web/frontend
npm install
npm run dev       # development server
npm test          # protocol, calibration and word tests
npm run build     # production build
```

### Changing the glove's audio

Replace the MP3 in [hardware/audios_mp3/](hardware/audios_mp3/) and regenerate the headers with Python 3 and `ffmpeg`:

```
python hardware/scripts/generar_audios.py
```

The audio is embedded in flash, so no SD card is needed. Adding or renaming a word also means changing the firmware and the web app, see [hardware/README.md](hardware/README.md#audio).

## Power consumption and battery life

Total current measured at 5 V:

| State | First version | Now |
|---|---|---|
| Idle | 102 mA | 27 mA |
| Web app connected | 102 mA | 28 to 40 mA |
| Playing audio | peaks of about 200 mA | not measured |

The drop comes from running the CPU at 80 MHz, sleeping between readings, turning off the gyroscope and enabling BLE modem sleep. With the 1800 mAh battery the estimated life is about 29 h. It still has to be measured ([#18](https://github.com/adriri05/HandBridge/issues/18)).

## Problems solved

| Problem | Solution |
|---|---|
| The spoken word could come from a different row than the one highlighted in the web app ([#1](https://github.com/adriri05/HandBridge/issues/1)) | Glove and web app use the same stabilized orientation |
| A `delay(500)` and blocking audio left 2 readings per second ([#2](https://github.com/adriri05/HandBridge/issues/2)) | Audio is fed in chunks from `loop()` and sensors are read every 50 ms |
| One fixed threshold for all three fingers ([#3](https://github.com/adriri05/HandBridge/issues/3), [#14](https://github.com/adriri05/HandBridge/issues/14)) | Per-finger calibration from the web app, stored in flash |
| A disconnected MPU6050 produced made-up orientations ([#4](https://github.com/adriri05/HandBridge/issues/4)) | Every I2C read is checked and retried every 2 s |
| Words were cut off on battery because of the amplifier's current peaks | Audio gain lowered from 2.0 to 1.2 |
| The Arduino SDK ships with BLE modem sleep disabled ([#17](https://github.com/adriri05/HandBridge/issues/17)) | Arduino is built as an ESP-IDF component |
| Each device offered different voices | Piper voices generated in the browser |

## Limitations

- The vocabulary has 12 words. The web app can change their text but not add more.
- Orientation thresholds are fixed in the code.
- BLE writes are not authenticated. Any connected client can start a calibration, which only changes the thresholds.
- Custom texts and history are stored in each browser, not on the glove.
- The battery level is estimated from voltage, in 5 % steps, and reads high while charging.

## Status

Working prototype: soldered glove with battery power (schematic v1.1.0) and a complete web app.

To do:

- Measure real battery life and check the battery level ([#18](https://github.com/adriri05/HandBridge/issues/18)).
- Design and build a PCB ([#20](https://github.com/adriri05/HandBridge/issues/20)).

## Documentation

| Document | Contents |
|---|---|
| [Hardware and firmware](hardware/README.md) | Modules, startup, calibration, power |
| [PCB components](hardware/schematics/components/README.md) | Measurements and datasheets |
| [Web app](web/README.md) | Code layout and PWA |
| [Battery power](hardware/bateria.md) | Wiring, assembly and tests |
| [BLE protocol](docs/gesture-protocol.md) | UUIDs, messages and word table |

## Credits

Piper voices: Davefx (CC0), Claude (Apache 2.0), Ald (Unlicense) and Sharvard (The Sharvard Corpus, CC BY 3.0). The espeak-ng phonemizer is GPL-3.0.

## License

Copyright (C) 2026 aadri05

HandBridge is free software under the [GNU General Public License v3.0](LICENSE) or later. You can use, modify and share it; if you distribute a modified version, you must publish its source under the same license. It comes with no warranty.

Third-party libraries, voices and the datasheets in [hardware/schematics/components/](hardware/schematics/components/README.md) keep their own licenses and rights.
