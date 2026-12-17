# HandBridge: hardware

**English** | [Español](README.es.md)

A communication glove based on the **ESP32-C3 Super Mini**. It combines the flex of 3 fingers (thumb, index, middle) with the hand orientation (IMU) to pick a word, and plays it on a speaker with prerecorded speech. It has no screen: the glove works on its own. It also sends each word and orientation over BLE (`HandBridge`) so the [web app](../web/README.md) can say them aloud; see the [protocol](../docs/gesture-protocol.md).

> Status: soldered prototype powered by battery (v1.1.0). Firmware entry point: [src/main.cpp](src/main.cpp).

## How it works

Each word is picked by **hand orientation × bent finger** (4 × 3 = 12 words). The words are in Spanish:

| Orientation | Thumb | Index | Middle |
|---|---|---|---|
| Up | Hola | Sí | Calor |
| Flat | Gracias | Vale | Medialab |
| Down | Adiós | No | Frío |
| Sideways | Comer | Beber | Baño |

1. **Orientation**: the MPU6050 (accelerometer only) is read every 50 ms. The readings are smoothed with an exponential moving average (`ALPHA_FILTRO_IMU = 0.2`) and two angles are computed:
   - `anguloVertical = atan2(ay, ax)`: 0° is a flat hand, positive is up, negative is down.
   - `anguloLateral = atan2(az, ax)`: becomes strongly negative when the hand turns onto its edge.
2. **Classification** (by priority):
   - Sideways if `anguloLateral < -35°`
   - Up if `anguloVertical >= 10°`
   - Down if `anguloVertical <= -10°`
   - Flat otherwise
3. **Stabilization**: an orientation is only accepted (and printed on Serial) if it stays stable for 1000 ms (1800 ms for flat, so that moving quickly from up to down does not trigger it).
4. **Fingers**: the 3 ADCs are read. A finger counts as bent when its reading (0 to 4095) passes that finger's threshold: the calibrated one, or `4000` if no calibration is stored (see [Finger calibration](#finger-calibration)). If it is held for 1000 ms, the word is printed and its audio plays. Only one finger has the turn at a time; the others are ignored until it is released.
5. **Audio**: the matching WAV plays over I2S without blocking: `loop()` feeds the buffer on every iteration. A new word replaces the one still playing.

## Parts

| Part | Qty | Notes |
|---|---|---|
| ESP32-C3 Super Mini | 1 | Development board (`esp32-c3-devkitm-1` in PlatformIO) |
| Flex sensor | 3 | Thumb, index and middle |
| Resistors | 3 | 4.7 kΩ, voltage divider for each flex sensor |
| MPU6050 (GY-521) | 1 | IMU, I2C, address `0x68`, on the back of the hand |
| MAX98357A (I2S amp) | 1 | I2S amplifier |
| Speaker | 1 | Connected to the MAX98357A output |
| LiPo, charger, boost converter and switch | 1 | See [bateria.md](bateria.md) |

### Pinout

Defined in [src/config.h](src/config.h):

| Signal | GPIO |
|---|---|
| Flex index | 1 |
| Flex middle | 0 |
| Flex thumb | 2 |
| MPU6050 SDA | 8 |
| MPU6050 SCL | 9 |
| I2S BCLK | 5 |
| I2S LRC (WS) | 6 |
| I2S DIN | 7 |
| Battery divider (optional) | 3 |

Each flex sensor is wired as a voltage divider: one end to the supply, the other to the ADC pin with a 4.7 kΩ resistor to GND.

### Battery level

Mounted and tested. Parts, connections and steps are in [bateria.md](bateria.md). The divider is two 220 kΩ resistors between the boost converter input (after the switch) and `GND`, with the midpoint on GPIO3 and a 100 nF capacitor from that point to `GND`.

`BATERIA_CONECTADA` in [src/config.h](src/config.h) is `true`. The firmware measures every 5 s, prints it on Serial and sends it over BLE. The percentage comes from an approximate LiPo curve, in steps of 5, and reads high while charging. With `false` nothing is sent and the web app shows no battery.

### Power consumption

Total current at 5 V, measured with a bench supply and USB unplugged. "Before" is prior to the [low power](#low-power) changes.

| State | Before | Without modem sleep | Now |
|---|---|---|---|
| Idle after boot | 102 mA | 87 mA | 27 mA |
| Playing audio | peaks of about 200 mA | peaks of up to 255 mA | not measured |
| Idle after playing | 104 mA | 88 mA | 28 mA |
| Web app connected over BLE | 102 mA | 88 mA | 28 to 40 mA |

The playback values are the peak seen on the supply display, they vary between runs and the real peak may be higher. The three flex sensors add up to 1.9 mA at most (computed from the voltage across their resistors).

Estimated battery life with 95 % of the time idle, 5 % playing (counted at the 255 mA peak) and 85 % conversion efficiency: about 29 h with the glove's 1800 mAh LiPo (3.7 V). Not measured yet.

### Schematics

Folder [schematics/](schematics/) (PNG plus Fritzing projects in [schematics/Fritzing/](schematics/Fritzing/)):

Current schematic: [v1-1-0](schematics/v1-1-0.png), with flex sensors, MPU6050, MAX98357A, speaker and battery power (explained in [bateria.md](bateria.md)).

Previous version, without battery: [v1-0-0](schematics/v1-0-0.png).

Board pinout reference: [pinout_esp32-c3_super_mini.png](schematics/components/pinout_esp32-c3_super_mini.png).

## Folder layout

```
hardware/
├── platformio.ini        # PlatformIO configuration (board, libraries, flags)
├── sdkconfig.defaults    # ESP-IDF SDK settings
├── partitions.csv        # Flash layout (the Arduino one)
├── CMakeLists.txt        # ESP-IDF project
├── src/
│   ├── main.cpp          # setup() and loop()
│   ├── config.h          # Pins, orientations and read interval
│   ├── mpu6050.*         # IMU reading, calibration and filter
│   ├── orientation.*     # Orientation classification and stabilization
│   ├── fingers.*         # Flex sensor reading and word triggering
│   ├── audio_player.*    # I2S playback and word table
│   ├── ble_service.*     # BLE notifications
│   ├── battery.*         # LiPo level
│   └── audio/            # wav_*.h: WAV audio embedded in flash (PROGMEM arrays)
├── audios_mp3/           # Source audio in MP3 (TTS voice)
├── scripts/              # generar_audios.py: builds wav_*.h from the MP3s
├── test/                 # Test sketches (setup/loop, dump values on Serial)
│   ├── test_flex/        # Reads one flex sensor (GPIO0)
│   └── test_flex_3/      # CSV readout of the 3 flex sensors
└── schematics/           # Schematics and Fritzing projects
```

## Firmware

- **Platform:** PlatformIO, `espressif32`, Arduino 2.0.17 as an ESP-IDF 4.4.7 component, board `esp32-c3-devkitm-1`. The first build downloads ESP-IDF and takes several minutes. After changing `sdkconfig.defaults`, delete `sdkconfig.esp32-c3-devkitm-1` so it is regenerated.
- **Libraries:** `earlephilhower/ESP8266Audio @ 2.0.0` (WAV playback over I2S) and `h2zero/NimBLE-Arduino @ ^1.4.3` (BLE).
- **Flags:** `ARDUINO_USB_MODE=1` and `ARDUINO_USB_CDC_ON_BOOT=1` so that `Serial` works over the C3's native USB.
- **Serial:** 115200 baud.

### Startup (`setup`)

1. Wakes the MPU6050 with the temperature sensor off and the gyroscope in standby. If it does not answer over I2C, a warning is printed on Serial and startup continues without orientation.
2. **Calibrates**: averages 200 readings at rest and computes offsets. The glove must **start with the hand flat and still** (X axis aligned with gravity, about 16384 LSB): that pose is the 0° reference.
3. Seeds the EMA filter with a real reading.
4. Initializes I2S (32-block DMA buffer, gain 1.2).
5. Starts BLE and advertises as `HandBridge`.

Before step 1 the CPU is lowered to 80 MHz and the flex sensor pins are configured.

### Low power

- CPU at 80 MHz, the minimum at which BLE works.
- With no audio, `loop()` sleeps until the next reading (every 50 ms).
- MPU6050 gyroscope and temperature sensor off.
- The I2S driver is only installed while a word plays (ESP8266Audio does this).
- BLE modem sleep: the radio turns off between events.

The prebuilt Arduino SDK ships with modem sleep disabled, so Arduino is built as an ESP-IDF component and the configuration lives in [sdkconfig.defaults](sdkconfig.defaults). Light sleep (`CONFIG_PM_ENABLE`) remains disabled.

### IMU failures

Every I2C transaction with the MPU6050 is checked (ACK and 6 bytes received). If it fails, because the glove booted without the sensor or a wire is loose:

- A warning is printed on Serial once per failure.
- The stable orientation is dropped and none is classified or published, so no words are said either.
- Every 2 s the firmware tries to wake the sensor again. On recovery it prints `MPU6050: recuperado.` and the orientation returns once a new one stabilizes. If it had never calibrated, it calibrates then: keep the hand flat and still.

The web app keeps the last orientation received, because the protocol has no message for "no orientation".

### Audio

The 12 clips (TTS voice, mono 16-bit 16 kHz WAV) are embedded in flash as `PROGMEM` arrays in [src/audio/](src/audio/) (about 0.4 MB in total), with no SD card or filesystem. The sources are in [audios_mp3/](audios_mp3/).
The `wav_*.h` files are generated by [scripts/generar_audios.py](scripts/generar_audios.py) (Python 3 and `ffmpeg` on the PATH):

```
python hardware/scripts/generar_audios.py
```

It converts every MP3 in `audios_mp3/` and overwrites its header. The name comes from the MP3, lowercased and without accents: `Baño.mp3` produces `wav_bano.h`, with `WAV_BANO[]` and `WAV_BANO_len`. A different `ffmpeg` version may change a few bytes even if the audio is the same.

To change the audio of a word, replace its MP3 and run the script. To add or rename a word, also update the `#include` lines and the `AUDIOS`, `AUDIOS_LEN` and `PALABRAS` tables in [src/audio_player.cpp](src/audio_player.cpp), and the `WORDS` table in the web app.

### Build and flash

```
cd hardware
pio run                  # build
pio run -t upload        # flash
pio device monitor       # serial monitor (115200)
```

### Finger calibration

Each flex sensor has its own threshold. To calibrate them, press **Calibrar dedos** in the [web app](../web/README.md) connected over Bluetooth, or send the letter `c` on the serial monitor (`pio device monitor`) with the glove connected over USB:

1. Extend all three fingers for 3 s and hold them for 2 s while the rest position is measured.
2. Bend all three as far as they go for 3 s and hold them for 2 s while the bend is measured.
3. Rest, bend and threshold are reported for each finger, on Serial and over BLE. The threshold is set at 60 % of the range between rest and bend.

Thresholds are stored in flash (NVS, namespace `dedos`) and survive reboots. If the difference between rest and bend of a finger is under 300, that finger keeps its previous threshold and a warning is printed on Serial. During calibration the glove reads no sensors and says no words. When it ends, fingers that are still bent say nothing until released.

### Tests

Each subfolder of `test/` is a calibration and debugging sketch that prints flex sensor readings on Serial (`test_flex_3` as `indice,medio,pulgar` CSV). To run it:

```
pio test -e esp32-c3-devkitm-1
pio device monitor
```

See [test/README.md](test/README.md).

## Known limitations

- Orientation thresholds (±10° vertical, -35° lateral) are set by hand. Flex sensor thresholds are calibrated per finger, but the only way to clear a stored calibration is to recalibrate or erase the flash.
- The only thing received over BLE is the calibration order, with no authentication (see the [protocol](../docs/gesture-protocol.md)). While a BLE client is connected the glove's speaker stays quiet and the web app speaks; on disconnect the speaker works again.
- The chip does not enter light sleep (see [Low power](#low-power)).

## TODO

- [x] Confirm the flex sensor resistor value and update the parts table
- [x] Calibrate the ADC range of each flex sensor (instead of a fixed threshold)
- [x] Remove `delay(500)` and make audio playback non-blocking
- [x] BLE as described in [../docs/gesture-protocol.md](../docs/gesture-protocol.md)
- [x] Glove speaker muted while a BLE client is connected
- [x] Battery power (LiPo and charger) and level reporting
- [x] Add the `wav_*.h` generation script to the repo
- [x] Update [test/README.md](test/README.md)
- [x] Unify the index and middle pin order between `test_flex_3` and `config.h`
