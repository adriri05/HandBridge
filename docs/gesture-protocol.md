# Glove BLE protocol

**English** | [Español](gesture-protocol.es.md)

The glove (ESP32-C3, NimBLE) acts as a BLE peripheral: it sends words, orientation, battery level and calibration progress, and only receives the order to calibrate. The web app (Web Bluetooth) is the client.

## Device

| Field | Value |
|---|---|
| Name | `HandBridge` |
| Service UUID | `b1a5e000-4f6c-4c1e-9a3b-0d7f5c2e8a11` |
| Characteristic UUID | `b1a5e001-4f6c-4c1e-9a3b-0d7f5c2e8a11` |
| Properties | `NOTIFY` and `WRITE` (no read) |

The service UUID goes in the advertising packet; the name, in the scan response. If the client disconnects, the glove starts advertising again on its own.

## Messages from the glove

UTF-8 text, `<type>:<value>` format, 20 bytes max (default MTU). Words, orientations and calibration steps are sent in Spanish, exactly as written below.

| Message | When it is sent | Values |
|---|---|---|
| `W:<word>` | A finger is held bent for 1 s | `Si Calor Hola Vale Medialab Gracias No Frio Adios Beber Baño Comer` |
| `O:<orientation>` | The orientation stays stable (1 s; `Plana` 1.8 s) | `Arriba` (up), `Plana` (flat), `Abajo` (down), `Lateral` (sideways) |
| `C:<step>` | Calibration advances | `extender` (extend), `midiendo` (measuring), `flexionar` (bend), `fin` (end) |
| `R:<finger>,<rest>,<bend>,<threshold>,<ok>` | Result for one finger, before `C:fin` | `finger`: 0 index, 1 middle, 2 thumb. ADC readings 0 to 4095. `ok`: 1 calibrated, 0 not enough range (`threshold` is the one that is kept) |
| `B:<percentage>` | Every 5 s, except while the speaker plays or during calibration. Only with the battery divider mounted (`BATERIA_CONECTADA`) | `0` to `100`, in steps of 5. Estimated from voltage |

When a new client connects, the glove sends it the last published `O:` again.

`W:` means "say this word"; `O:` is only state for the UI. The word identifies the cell in the table: the web app may show and say a text chosen by the user instead.

## Calibration order

The client writes `C:start` to the characteristic (write with response). Any other value is ignored. It is the same calibration that `c` starts on the serial monitor, and it is also reported over BLE when started that way.

| Time | Message | The user |
|---|---|---|
| 0 s | `C:extender` | Extends all three fingers |
| 3 s | `C:midiendo` | Holds them |
| 5 s | `C:flexionar` | Bends all three as far as they go |
| 8 s | `C:midiendo` | Holds them |
| 10 s | 3 × `R:`, `C:fin` | Releases |

While it runs, the glove reads no sensors, sends no `W:` or `O:`, and ignores other orders. Fingers still bent at the end say nothing until released. Thresholds are stored in the glove's flash.

Writes are not authenticated: any connected client can start the calibration. This is accepted because it only changes the thresholds and is fixed by calibrating again.

## Word table

| Orientation | Index | Middle | Thumb |
|---|---|---|---|
| `Arriba` (up) | Si | Calor | Hola |
| `Plana` (flat) | Vale | Medialab | Gracias |
| `Abajo` (down) | No | Frio | Adios |
| `Lateral` (sideways) | Beber | Baño | Comer |

## Sources

- Firmware: `hardware/src/ble_service.cpp` (UUIDs, sending and receiving), `hardware/src/fingers.cpp` (`calibrarDedos`), `hardware/src/battery.cpp` (level) and `hardware/src/audio_player.cpp` (`PALABRAS` table)
- Web app: `web/frontend/src/lib/protocol.js` (UUIDs, order and parser) and `web/frontend/src/lib/calibration.js` (calibration state), with tests

Changing the UUIDs or the words means changing both firmware and web app.
