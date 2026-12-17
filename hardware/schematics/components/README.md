# PCB components

**English** | [Español](README.es.md)

Dimensions found online for the board design ([issue #20](https://github.com/adriri05/HandBridge/issues/20)). The modules are clones and vary between sellers: **measure each one before drawing its footprint**.

## Dimensions

| Component | Length x width (mm) | Source | Measured (mm) | Measured pin spacing |
|---|---|---|---|---|
| ESP32-C3 Super Mini | 22.5 x 18 (height 4.5) | [Components101](https://components101.com/development-boards/esp32c3-mini-development-board-datasheet-pinout), [espboards.dev](https://www.espboards.dev/esp32/esp32-c3-super-mini/) | | |
| MPU6050 (GY-521) | about 21 x 16 | [OpenELAB](https://openelab.io/products/mpu6050-gy521-six-axis-sensor), other shops give 20.5 x 15.5 | | |
| MAX98357A | 18 x 18 (generic), 19.4 x 17.8 (Adafruit) | [DFRobot](https://wiki.dfrobot.com/dfr0954), [Adafruit](https://www.adafruit.com/product/3006) | | |
| HW-373 v1.2.1 | 26 x 17 (other USB-C TP4056 boards: up to 29 x 17.3) | [Botland](https://botland.store/li-ion-battery-chargers/16979-li-ion-charger-hw-373-v121-tp4056-1s-37v-usb-type-c-with-protection-5904422326708.html) | | |
| MT3608 | 36 x 17 (height between 6 and 14) | Source not saved in the repo, unverified | | |
| 2.2" flex sensor | 73.7 x 6.35 | [flex-sensor-2.2.pdf](flex-sensor-2.2.pdf) | | |
| 903052 battery | 52 x 30 x 9 | Model code | | |
| Speaker | no data | | | |
| Switch | no data | | | |

The usual pin spacing on these modules is 2.54 mm between pins in the same row. No source found gives the distance between rows or the pad positions.

## Datasheets

| File | What it is |
|---|---|
| [esp32-c3-chip.pdf](esp32-c3-chip.pdf) | ESP32-C3 chip, not the Super Mini board |
| [mpu6050-chip.pdf](mpu6050-chip.pdf) | MPU6050 chip, not the GY-521 module |
| [max98357a-chip.pdf](max98357a-chip.pdf) | MAX98357A chip |
| [max98357a-modulo-adafruit.pdf](max98357a-modulo-adafruit.pdf) | Adafruit module guide |
| [tp4056-modulo-typec.pdf](tp4056-modulo-typec.pdf) | Generic USB-C TP4056 module, may not be identical to the HW-373 |
| [mt3608-modulo.pdf](mt3608-modulo.pdf) | MT3608 module (AZ-Delivery) |
| [flex-sensor-2.2.pdf](flex-sensor-2.2.pdf) | Spectra Symbol flex sensor. Still to confirm it is the one on the glove |

The Super Mini pinout is in [pinout_esp32-c3_super_mini.png](pinout_esp32-c3_super_mini.png).
