# Battery power

**English** | [Español](bateria.es.md)

Build tested on battery. The full schematic of the glove is [v1-1-0](schematics/v1-1-0.png).

![Schematic v1.1.0](schematics/v1-1-0.png)

## Parts

| Part | Role |
|---|---|
| LiPo 903052, 3.7 V, 1800 mAh | Power. No visible protection board |
| HW-373 v1.2.1 | USB charging and battery protection |
| Slide or rocker switch, 1 A or more | Turns the glove off |
| MT3608 | Boosts 3.0 to 4.2 V up to 5 V |
| 2 resistors of 220 kΩ | Halve the battery voltage for GPIO3 |
| 100 nF capacitor | Steadies the reading |

Before assembling, check that the HW-373 has the `B+`, `B-`, `OUT+` and `OUT-` pads and, besides the TP4056, a 6-pin chip (DW01) and an 8-pin one (8205). Without them it does not protect the battery and another protection module is needed.

Estimated battery life: about 29 h with 95 % of the time idle (see [Power consumption](README.md#power-consumption)).

## Connections

| From | To | Color |
|---|---|---|
| LiPo, red wire | HW-373 `B+` | Red |
| LiPo, black wire | HW-373 `B-` | Black |
| HW-373 `OUT+` | Switch, middle pin | Red |
| Switch, side pin | MT3608 `VIN+` | Red |
| HW-373 `OUT-` | MT3608 `VIN-` | Black |
| MT3608 `VOUT+` | ESP32 `5V` | Red |
| ESP32 `5V` | MAX98357A `Vin` (already connected) | Red |
| MT3608 `VOUT-` | ESP32 `GND` | Black |
| MT3608 `VIN+` | Resistor 1, one end | Red |
| Resistor 1, other end | ESP32 `GPIO3` | Blue |
| ESP32 `GPIO3` | Resistor 2, one end | Blue |
| Resistor 2, other end | `GND` | Black |
| ESP32 `GPIO3` | 100 nF capacitor | Blue |
| 100 nF capacitor, other leg | `GND` | Black |

The divider taps off after the switch. With the glove off it draws nothing and puts no voltage into the ESP32.

## Assembly

Keep the battery disconnected while soldering. If you cut off its connector, cut and solder one wire at a time and insulate the other: a short circuit on this battery can deliver tens of amps.

1. Measure the battery at its connector. It must be between 3.0 and 4.2 V. Do not use it if it is lower, swollen or punctured.
2. Connect the battery to the HW-373, observing polarity. `OUT+` and `OUT-` must show the battery voltage. If they show 0 V, plug in the HW-373 USB for a moment.
3. Mount the switch and the MT3608, **without connecting the glove**.
4. Turn it on and measure `VOUT`. Turn the MT3608 screw until it reads 5.0 V. It may take many turns before the value changes. The output can reach 28 V and burn the board.
5. Turn it off, connect the glove and mount the divider. Check polarity.
6. Turn it on with your hand flat and still. Test orientations, words, audio and the web app.

## Enabling the battery level

1. Turn the switch off and plug in the ESP32 USB.
2. Set `BATERIA_CONECTADA = true` in [src/config.h](src/config.h) and flash.
3. Unplug USB and turn the glove on.
4. Connect the web app. The level appears next to "Desconectar" (disconnect) within about 5 s.
5. Compare it with the voltage measured with a multimeter at `VIN+`.

## Use

- Charge through the HW-373 USB, with the switch off.
- Do not plug in the ESP32 USB with the switch on: the `5V` pin is tied to USB.

## Measuring battery life

Every minute the firmware stores how long it has been on battery and the last voltage, from the 5th minute on.

1. Fully charge the battery through the HW-373 USB, with the switch off.
2. Turn the glove on, connect the web app and note the voltage at `VIN+` and the percentage in the web app.
3. Disconnect the web app and leave the glove on until it shuts down. Halfway through, repeat step 2.
4. Turn the switch off, plug in the ESP32 USB and open `pio device monitor`. The line `Anterior: N min, M mV` (previous run) is the length of the discharge.

Read the value before turning the glove on with the battery again: a run longer than 5 min overwrites it.

## Problem: audio cuts out on battery

On battery, words cut out when the speaker plays. The MT3608 is set to 5.0 V and drops to about 4.88 V during the word.

| Test | Result |
|---|---|
| ESP32 USB, switch off | Plays fine |
| 3.7 V supply at the MT3608 input | Plays fine |
| 3.7 V supply at the HW-373 `B+`/`B-` | Plays fine |
| Battery at 3.65 V (25 to 30 %) | Cuts out |

It works with the supply on `B+`/`B-`, so the MT3608, the HW-373, the switch, the wires and the code are not the cause. The battery cannot deliver the MAX98357A peaks: the voltage sags and the MT3608 stops providing a stable 5 V. The multimeter does not see those peaks.

### Fix

Lower the software gain from 2.0 to 1.2 in [audio_player.cpp](src/audio_player.cpp). With the battery at 4.07 V at rest, words no longer cut out. They cut out at 2.0 and 1.4, not at 1.0 or 1.2. The MAX98357A current peaks were pulling down the MT3608 input.

### If it cuts out again

1. Add a 470 to 1000 µF electrolytic capacitor, 10 V or more, between `5V` and `GND`, next to the MAX98357A `Vin`. Negative to `GND`.
2. Add another 220 to 470 µF one at the MT3608 input (`VIN+`/`VIN-`).
3. Check that the MAX98357A `GAIN` pin is left floating (9 dB).
4. Switch to a known-brand LiPo rated for 1C discharge or more.

To raise the volume without cuts, add the capacitors first and try gains between 1.2 and 1.4.

### Reference: charge by resting voltage

| Voltage | Approx. charge |
|---|---|
| 4.20 V | 100 % |
| 3.95 V | 75 % |
| 3.80 V | 50 % |
| 3.70 V | 35 % |
| 3.50 V | 10 % |
| 3.30 V or less | empty |

Measure with the switch off and USB unplugged.

## Pending

- Check the level with the battery charged. First reading: 3.77 V at `VIN+`, 1.85 V at `GPIO3` and 25 % in the web app (the firmware reads about 30 to 50 mV less than the multimeter).
- Measure real battery life and MT3608 efficiency.
