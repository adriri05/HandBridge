# Componentes para la PCB

Medidas buscadas en internet para el diseño de la placa ([issue #20](https://github.com/adriri05/HandBridge/issues/20)). Los módulos son clones y varían según el vendedor: **mide cada uno antes de dibujar su huella**.

## Medidas

| Componente | Largo x ancho (mm) | Fuente | Medido (mm) | Separación de pines medida |
|---|---|---|---|---|
| ESP32-C3 Super Mini | 22,5 x 18 (alto 4,5) | [Components101](https://components101.com/development-boards/esp32c3-mini-development-board-datasheet-pinout), [espboards.dev](https://www.espboards.dev/esp32/esp32-c3-super-mini/) | | |
| MPU6050 (GY-521) | unos 21 x 16 | [OpenELAB](https://openelab.io/products/mpu6050-gy521-six-axis-sensor), otras tiendas dan 20,5 x 15,5 | | |
| MAX98357A | 18 x 18 (genérico), 19,4 x 17,8 (Adafruit) | [DFRobot](https://wiki.dfrobot.com/dfr0954), [Adafruit](https://www.adafruit.com/product/3006) | | |
| HW-373 v1.2.1 | 26 x 17 (otros TP4056 USB-C: hasta 29 x 17,3) | [Botland](https://botland.store/li-ion-battery-chargers/16979-li-ion-charger-hw-373-v121-tp4056-1s-37v-usb-type-c-with-protection-5904422326708.html) | | |
| MT3608 | 36 x 17 (alto entre 6 y 14) | [mt3608-chip.pdf](mt3608-chip.pdf) | | |
| Sensor flex 2,2" | 73,7 x 6,35 | [flex-sensor-2.2.pdf](flex-sensor-2.2.pdf) | | |
| Batería 903052 | 52 x 30 x 9 | Código del modelo | | |
| Altavoz | sin datos | | | |
| Interruptor | sin datos | | | |

La separación de pines habitual en estos módulos es 2,54 mm entre pines de una misma fila. La distancia entre filas y la posición de los pads no aparece en ninguna fuente encontrada.

## Datasheets

| Archivo | Qué es |
|---|---|
| [esp32-c3-chip.pdf](esp32-c3-chip.pdf) | Chip ESP32-C3, no la placa Super Mini |
| [mpu6050-chip.pdf](mpu6050-chip.pdf) | Chip MPU6050, no el módulo GY-521 |
| [max98357a-chip.pdf](max98357a-chip.pdf) | Chip MAX98357A |
| [max98357a-modulo-adafruit.pdf](max98357a-modulo-adafruit.pdf) | Guía del módulo de Adafruit |
| [tp4056-modulo-typec.pdf](tp4056-modulo-typec.pdf) | Módulo TP4056 USB-C genérico, puede no ser idéntico al HW-373 |
| [mt3608-modulo.pdf](mt3608-modulo.pdf) | Módulo MT3608 (AZ-Delivery) |
| [mt3608-chip.pdf](mt3608-chip.pdf) | Hoja resumen del MT3608 con medidas |
| [flex-sensor-2.2.pdf](flex-sensor-2.2.pdf) | Sensor flex de Spectra Symbol. Falta confirmar que sea el del guante |

El pinout de la Super Mini está en [pinout_esp32-c3_super_mini.png](../pinout_esp32-c3_super_mini.png).
