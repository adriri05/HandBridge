# HandBridge: hardware

[English](README.md) | **Español**

Guante comunicador basado en **ESP32-C3 Super Mini**. Combina la flexión de 3 dedos (pulgar, índice, corazón) con la orientación de la mano (IMU) para elegir una palabra, y la reproduce por un altavoz con voz pregrabada. No usa pantalla: el guante funciona de forma autónoma. Además anuncia por BLE (`HandBridge`) cada palabra y orientación para que la [web](../web/README.es.md) las diga en voz alta; ver [protocolo](../docs/gesture-protocol.es.md).

> Estado: prototipo soldado y alimentado por batería (v1.1.0). Punto de entrada del firmware: [src/main.cpp](src/main.cpp).

## Cómo funciona

Cada palabra se elige con **orientación de la mano × dedo flexionado** (4 × 3 = 12 palabras):

| Orientación | Pulgar | Índice | Corazón |
|---|---|---|---|
| Arriba | Hola | Sí | Calor |
| Plana | Gracias | Vale | Medialab |
| Abajo | Adiós | No | Frío |
| Lateral | Comer | Beber | Baño |

1. **Orientación**: el MPU6050 (solo acelerómetro) se lee cada 50 ms. Se filtra el acelerómetro con una media móvil exponencial (`ALPHA_FILTRO_IMU = 0.2`) y se calculan dos ángulos:
   - `anguloVertical = atan2(ay, ax)`: 0° = mano plana, positivo = arriba, negativo = abajo.
   - `anguloLateral = atan2(az, ax)`: se vuelve muy negativo al girar la mano de canto.
2. **Clasificación** (por prioridad):
   - Lateral si `anguloLateral < -35°`
   - Arriba si `anguloVertical >= 10°`
   - Abajo si `anguloVertical <= -10°`
   - Plana en el resto de casos
3. **Estabilización**: una orientación solo se acepta (y se imprime por Serial) si se mantiene estable 1000 ms (1800 ms para Plana, para que pasar rápido de Arriba a Abajo no la active).
4. **Dedos**: se leen los 3 ADC. Un dedo se considera flexionado cuando su lectura (0–4095) supera el umbral de ese dedo: el calibrado, o `4000` si no hay calibración guardada (ver [Calibración de los dedos](#calibración-de-los-dedos)). Si se mantiene 1000 ms, se imprime la palabra y se reproduce su audio. Solo un dedo puede tener el turno a la vez; el resto se ignora hasta que se suelte.
5. **Audio**: el WAV correspondiente se reproduce por I2S sin bloquear: `loop()` alimenta el buffer en cada iteración. Si se activa otra palabra mientras suena una, la sustituye.

## Hardware

| Parte | Cant. | Notas |
|---|---|---|
| ESP32-C3 Super Mini | 1 | Placa de desarrollo (`esp32-c3-devkitm-1` en PlatformIO) |
| Sensor flex | 3 | Pulgar, índice y corazón |
| Resistencias | 3 | 4,7 kΩ, divisor de tensión de cada flex sensor |
| MPU6050 (GY-521) | 1 | IMU, I2C, dirección `0x68`, en el dorso de la mano |
| MAX98357A (I2S amp) | 1 | Amplificador I2S |
| Altavoz | 1 | Conectado a la salida del MAX98357A |
| LiPo, cargador, elevador e interruptor | 1 | Ver [bateria.es.md](bateria.es.md) |

### Pinout

Definido en [src/config.h](src/config.h):

| Señal | GPIO |
|---|---|
| Flex índice | 1 |
| Flex corazón | 0 |
| Flex pulgar | 2 |
| MPU6050 SDA | 8 |
| MPU6050 SCL | 9 |
| I2S BCLK | 5 |
| I2S LRC (WS) | 6 |
| I2S DIN | 7 |
| Divisor de batería (opcional) | 3 |

Cada flex sensor va como divisor de tensión: un extremo a alimentación, el otro al pin ADC con una resistencia de 4,7 kΩ a GND.

### Nivel de batería

Montado y probado. Piezas, conexiones y pasos en [bateria.es.md](bateria.es.md). El divisor son dos resistencias de 220 kΩ entre la entrada del elevador (después del interruptor) y `GND`, con el punto medio a GPIO3 y un condensador de 100 nF de ese punto a `GND`.

`BATERIA_CONECTADA` en [src/config.h](src/config.h) está a `true`. El firmware mide cada 5 s, lo imprime por Serial y lo envía por BLE. El porcentaje sale de una curva aproximada de LiPo, en pasos de 5, y marca de más mientras carga. Con `false` no se envía nada y la web no muestra batería.

### Consumo

Corriente total a 5 V, medida con una fuente de laboratorio con el USB desenchufado. "Sin cambios" es antes de [bajo consumo](#bajo-consumo).

| Estado | Sin cambios | Sin modem sleep | Ahora |
|---|---|---|---|
| Reposo tras arrancar | 102 mA | 87 mA | 27 mA |
| Reproduciendo audio | picos de unos 200 mA | picos de hasta 255 mA | sin medir |
| Reposo después de sonar | 104 mA | 88 mA | 28 mA |
| Web conectada por BLE | 102 mA | 88 mA | 28 a 40 mA |

Los valores al reproducir son el pico visto en la pantalla de la fuente, varían de una vez a otra y el pico real puede ser mayor. Los tres flex suman como mucho 1,9 mA (calculado con la tensión en sus resistencias).

Autonomía estimada con un 95 % del tiempo en reposo, un 5 % sonando (contado al pico de 255 mA) y un 85 % de eficiencia de conversión: unas 29 h con la LiPo de 1800 mAh (3,7 V) del guante. Sin medir todavía.

### Esquemáticos

Carpeta [schematics/](schematics/) (PNG + proyectos Fritzing en [schematics/Fritzing/](schematics/Fritzing/)):

Esquemático actual: [v1-1-0](schematics/v1-1-0.png), con flex sensors, MPU6050, MAX98357A, altavoz y alimentación por batería (explicada en [bateria.es.md](bateria.es.md)).

Versión anterior, sin batería: [v1-0-0](schematics/v1-0-0.png).

Pinout de referencia de la placa: [pinout_esp32-c3_super_mini.png](schematics/components/pinout_esp32-c3_super_mini.png).

## Estructura de la carpeta

```
hardware/
├── platformio.ini        # Configuración de PlatformIO (placa, librerías, flags)
├── sdkconfig.defaults    # Ajustes del SDK de ESP-IDF
├── partitions.csv        # Reparto de la flash (el de Arduino)
├── CMakeLists.txt        # Proyecto ESP-IDF
├── src/
│   ├── main.cpp          # setup() y loop()
│   ├── config.h          # Pines, orientaciones e intervalo de lectura
│   ├── mpu6050.*         # Lectura, calibración y filtro del IMU
│   ├── orientation.*     # Clasificación y estabilización de la orientación
│   ├── fingers.*         # Lectura de flex sensors y disparo de palabras
│   ├── audio_player.*    # Reproducción I2S y tabla de palabras
│   ├── ble_service.*     # Notificaciones BLE
│   ├── battery.*         # Nivel de la LiPo
│   └── audio/            # wav_*.h: audios WAV embebidos en flash (arrays PROGMEM)
├── audios_mp3/           # Audios originales en MP3 (voz TTS)
├── scripts/              # generar_audios.py: genera wav_*.h desde los MP3
├── test/                 # Sketches de prueba (setup/loop, vuelcan valores por Serial)
│   ├── test_flex/        # Lectura de un flex sensor (GPIO0)
│   └── test_flex_3/      # Lectura CSV de los 3 flex sensores
└── schematics/           # Esquemáticos y proyectos Fritzing
```

## Firmware

- **Plataforma:** PlatformIO, `espressif32`, Arduino 2.0.17 como componente de ESP-IDF 4.4.7, placa `esp32-c3-devkitm-1`. La primera compilación descarga ESP-IDF y tarda varios minutos. Tras cambiar `sdkconfig.defaults`, borra `sdkconfig.esp32-c3-devkitm-1` para que se regenere.
- **Librerías:** `earlephilhower/ESP8266Audio @ 2.0.0` (reproducción WAV por I2S) y `h2zero/NimBLE-Arduino @ ^1.4.3` (BLE).
- **Flags:** `ARDUINO_USB_MODE=1` y `ARDUINO_USB_CDC_ON_BOOT=1` para que `Serial` funcione por el USB nativo del C3.
- **Serial:** 115200 baudios.

### Arranque (`setup`)

1. Despierta el MPU6050 con el sensor de temperatura apagado y el giroscopio en standby. Si no responde por I2C se avisa por Serial y el arranque continúa sin orientación.
2. **Calibra**: promedia 200 lecturas en reposo y calcula offsets. Hay que **arrancar con la mano plana y quieta** (eje X alineado con la gravedad, ~16384 LSB): esa pose es la referencia de 0°.
3. Siembra el filtro EMA con una lectura real.
4. Inicializa I2S (buffer DMA de 32 bloques, ganancia 1.2).
5. Arranca BLE y empieza a anunciarse como `HandBridge`.

Antes del paso 1 se baja la CPU a 80 MHz y se configuran los pines de los flex sensors.

### Bajo consumo

- CPU a 80 MHz, el mínimo con el que funciona BLE.
- Sin audio, `loop()` duerme hasta la siguiente lectura (cada 50 ms).
- Giroscopio y sensor de temperatura del MPU6050 apagados.
- El driver I2S solo está instalado mientras suena una palabra (lo hace ESP8266Audio).

- Modem sleep de BLE: la radio se apaga entre eventos.

El SDK precompilado de Arduino trae el modem sleep desactivado, así que Arduino se compila como componente de ESP-IDF y la configuración va en [sdkconfig.defaults](sdkconfig.defaults). El light sleep (`CONFIG_PM_ENABLE`) sigue desactivado.

### Fallos del IMU

Cada transacción I2C con el MPU6050 se comprueba (ACK y 6 bytes recibidos). Si falla, por arranque sin sensor o por un cable suelto:

- Se imprime un aviso por Serial una sola vez por fallo.
- Se olvida la orientación estable y no se clasifica ni se publica ninguna, así que tampoco se dicen palabras.
- Cada 2 s se reintenta despertar el sensor. Al recuperarse se imprime `MPU6050: recuperado.` y la orientación vuelve cuando se estabiliza otra. Si nunca llegó a calibrar, calibra entonces: hay que tener la mano plana y quieta.

La web conserva la última orientación recibida, porque el protocolo no tiene mensaje para "sin orientación".

### Audios

Los 12 audios (voz TTS, WAV mono 16 bit, 16 kHz) están embebidos en flash como arrays `PROGMEM` en [src/audio/](src/audio/) (~0,4 MB en total), sin SD ni filesystem. Los originales están en [audios_mp3/](audios_mp3/). 
Los `wav_*.h` se generan con [scripts/generar_audios.py](scripts/generar_audios.py) (Python 3 y `ffmpeg` en el PATH):

```
python hardware/scripts/generar_audios.py
```

Convierte todos los MP3 de `audios_mp3/` y sobrescribe sus cabeceras. El nombre sale del MP3, en minúsculas y sin tildes: `Baño.mp3` genera `wav_bano.h`, con `WAV_BANO[]` y `WAV_BANO_len`. Otra versión de `ffmpeg` puede cambiar algunos bytes aunque el audio sea el mismo.

Para cambiar el audio de una palabra basta con sustituir su MP3 y ejecutar el script. Para añadir o renombrar una palabra hay que actualizar además los `#include` y las tablas `AUDIOS`, `AUDIOS_LEN` y `PALABRAS` de [src/audio_player.cpp](src/audio_player.cpp), y la tabla `WORDS` de la web.

### Compilar y flashear

```
cd hardware
pio run                  # compilar
pio run -t upload        # flashear
pio device monitor       # monitor serie (115200)
```

### Calibración de los dedos

Cada flex sensor tiene su propio umbral. Para calibrarlos, pulsa **Calibrar dedos** en la [web](../web/README.es.md) conectada por Bluetooth, o envía la letra `c` por el monitor serie (`pio device monitor`) con el guante conectado por USB:

1. Extiende los tres dedos durante 3 s y mantenlos 2 s mientras mide el reposo.
2. Flexiona los tres al máximo durante 3 s y mantenlos 2 s mientras mide la flexión.
3. Por cada dedo se informa reposo, flexión y umbral, por Serial y por BLE. El umbral queda al 60 % del rango entre reposo y flexión.

Los umbrales se guardan en la flash (NVS, espacio `dedos`) y sobreviven a los reinicios. Si la diferencia entre reposo y flexión de un dedo es menor de 300, ese dedo conserva su umbral anterior y se avisa por Serial. Mientras dura la calibración el guante no lee sensores ni dice palabras. Al terminar, los dedos que sigan flexionados no dicen palabra hasta soltarlos.

### Tests

Cada subcarpeta de `test/` es un sketch de calibración/depuración que imprime lecturas de los flex sensors por Serial (`test_flex_3` en CSV `indice,medio,pulgar`). Para ejecutarlo:

```
pio test -e esp32-c3-devkitm-1
pio device monitor
```

Ver [test/README.es.md](test/README.es.md).

## Limitaciones conocidas

- Umbrales de orientación (±10° vertical, -35° lateral) fijados a mano. Los de los flex sensors se calibran por dedo, pero no hay forma de borrar la calibración guardada salvo recalibrar o borrar la flash.
- Por BLE solo se recibe la orden de calibrar, sin autenticación (ver [protocolo](../docs/gesture-protocol.es.md)). Con un cliente BLE conectado el altavoz del guante calla y habla la web; al desconectarse vuelve a sonar.
- El chip no entra en light sleep (ver [Bajo consumo](#bajo-consumo)).

## TODO

- [x] Confirmar valor de las resistencias de los flex sensors y actualizar la tabla de partes
- [x] Calibrar rangos ADC de cada flex sensor (en vez de un umbral fijo)
- [x] Quitar `delay(500)` y hacer la reproducción de audio no bloqueante
- [x] BLE según [../docs/gesture-protocol.es.md](../docs/gesture-protocol.es.md)
- [x] Altavoz del guante silenciado mientras haya un cliente BLE conectado
- [x] Alimentación por batería (LiPo + cargador) y reporte de nivel
- [x] Añadir el script de generación de `wav_*.h` al repo
- [x] Actualizar [test/README.es.md](test/README.es.md)
- [x] Unificar el orden de pines índice/corazón entre `test_flex_3` y `config.h`
