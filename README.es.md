# HandBridge

[English](README.md) | **Español**

Guante comunicador. La orientación de la mano y el dedo que se flexiona eligen una de 12 palabras, que suena en el altavoz del guante o en el móvil a través de una aplicación web conectada por Bluetooth.

<p>
  <img src="docs/media/guante-v1-0.jpg" alt="Guante con tres sensores flex y la electrónica en el dorso" height="420">
  <img src="docs/media/demo-v1-0.gif" alt="Mano con el guante flexionando dedos sobre una mesa" height="420">
</p>

Primera versión (v1.0), alimentada por USB, sin el sistema de batería. [Vídeo completo con sonido](docs/media/demo-v1-0.mp4) (59 s, 23 MB).

## Índice

- [Cómo se usa](#cómo-se-usa)
- [Cómo funciona](#cómo-funciona)
- [La aplicación web](#la-aplicación-web)
- [Hardware](#hardware)
- [Puesta en marcha](#puesta-en-marcha)
- [Consumo y autonomía](#consumo-y-autonomía)
- [Problemas resueltos](#problemas-resueltos)
- [Limitaciones](#limitaciones)
- [Estado](#estado)
- [Documentación](#documentación)
- [Créditos](#créditos)
- [Licencia](#licencia)

## Cómo se usa

1. Enciende el guante con la mano plana y quieta. Esa postura es la referencia de 0°.
2. Coloca la mano en una de las cuatro orientaciones y mantenla 1 s (1,8 s para la plana).
3. Flexiona un dedo y mantenlo 1 s. El guante dice la palabra.
4. Suelta el dedo antes de elegir otra palabra.

| Orientación | Pulgar | Índice | Corazón |
|---|---|---|---|
| Arriba | Hola | Sí | Calor |
| Plana | Gracias | Vale | Medialab |
| Abajo | Adiós | No | Frío |
| Lateral (mano de canto) | Comer | Beber | Baño |

El guante funciona sin móvil. Con la web conectada, el altavoz del guante calla y habla el móvil.

## Cómo funciona

```mermaid
flowchart LR
    F["3 sensores flex"] --> E["ESP32-C3"]
    I["MPU6050"] --> E
    B["LiPo"] --> E
    E -->|sin web conectada| A["MAX98357A y altavoz"]
    E <-->|BLE| W["Web: texto y voz"]
```

El guante decide la palabra. La web no interpreta sensores: recibe texto (`W:Hola`), la orientación, el nivel de batería y el progreso de la calibración, y solo envía la orden de calibrar. El contrato completo está en el [protocolo BLE](docs/gesture-protocol.es.md).

### Orientación

El acelerómetro del MPU6050 se lee cada 50 ms y se filtra con una media móvil exponencial. De ahí salen dos ángulos:

| Orientación | Condición, por orden de prioridad |
|---|---|
| Lateral | ángulo lateral menor de -35° |
| Arriba | ángulo vertical de 10° o más |
| Abajo | ángulo vertical de -10° o menos |
| Plana | el resto |

Una orientación solo cuenta cuando se mantiene estable. La plana exige más tiempo para que pasar rápido de arriba a abajo no la active.

### Dedos

Cada sensor flex forma un divisor de tensión con una resistencia de 4,7 kΩ. El dedo cuenta como flexionado cuando su lectura supera su umbral, que se calibra por persona desde la web (o enviando `c` por el monitor serie) y se guarda en la flash del guante. Solo un dedo tiene el turno a la vez.

## La aplicación web

- Muestra la última palabra, la orientación actual, la batería y las 20 últimas palabras.
- Permite cambiar el texto de cada una de las 12 casillas. El altavoz del guante conserva el audio original.
- Calibra los dedos paso a paso y enseña el resultado de cada uno.
- Habla con voces [Piper](https://github.com/rhasspy/piper) generadas en el navegador, iguales en todos los dispositivos. Cada voz se descarga una vez (unos 63 MB). Mientras tanto habla la voz del navegador.
- Se instala como aplicación (PWA) y abre sin red después de la primera visita.
- Tiene un simulador para probarla sin guante.

Web Bluetooth necesita Chrome o Edge, con HTTPS o en `localhost`. En iOS con Safari solo funciona el simulador.

## Hardware

| Pieza | Cantidad | Función |
|---|---|---|
| ESP32-C3 Super Mini | 1 | Microcontrolador y BLE |
| Sensor flex | 3 | Pulgar, índice y corazón |
| Resistencia 4,7 kΩ | 3 | Divisor de cada sensor flex |
| MPU6050 (GY-521) | 1 | Orientación de la mano |
| MAX98357A y altavoz | 1 | Audio I2S |
| LiPo 3,7 V, 1800 mAh (903052) | 1 | Alimentación |
| HW-373 (TP4056 con protección) | 1 | Carga y protección de la batería |
| MT3608 | 1 | Eleva la tensión a 5 V |
| Interruptor | 1 | Encendido |
| Resistencia 220 kΩ y condensador 100 nF | 2 y 1 | Lectura del nivel de batería |

| Señal | GPIO |
|---|---|
| Flex índice, corazón, pulgar | 1, 0, 2 |
| MPU6050 SDA, SCL | 8, 9 |
| I2S BCLK, LRC, DIN | 5, 6, 7 |
| Divisor de batería | 3 |

![Esquema de conexiones v1.1.0](hardware/schematics/v1-1-0.png)

Las conexiones de la alimentación, el montaje y el ajuste del MT3608 están en la [guía de batería](hardware/bateria.es.md). Léela antes de soldar la LiPo: un cortocircuito puede dar decenas de amperios, y el MT3608 sin ajustar puede quemar la placa.

## Puesta en marcha

### Firmware

Necesita [PlatformIO](https://platformio.org/).

```
cd hardware
pio run -t upload        # compilar y flashear
pio device monitor       # monitor serie, 115200 baudios
```

La primera compilación descarga ESP-IDF y tarda varios minutos. No conectes el USB del ESP32 con el interruptor de la batería encendido: el pin `5V` va unido al USB.

Si el guante no tiene el divisor de batería, pon `BATERIA_CONECTADA = false` en [config.h](hardware/src/config.h).

### Web

Necesita Node.js.

```
cd web/frontend
npm install
npm run dev       # servidor de desarrollo
npm test          # tests de protocolo, calibración y palabras
npm run build     # versión de producción
```

### Cambiar los audios del guante

Sustituye el MP3 en [hardware/audios_mp3/](hardware/audios_mp3/) y regenera las cabeceras con Python 3 y `ffmpeg`:

```
python hardware/scripts/generar_audios.py
```

Los audios van embebidos en la flash, así que no hace falta tarjeta SD. Añadir o renombrar una palabra requiere además cambiar el firmware y la web, ver [hardware/README.es.md](hardware/README.es.md#audios).

## Consumo y autonomía

Corriente total medida a 5 V:

| Estado | Primera versión | Ahora |
|---|---|---|
| Reposo | 102 mA | 27 mA |
| Web conectada | 102 mA | 28 a 40 mA |
| Reproduciendo audio | picos de unos 200 mA | sin medir |

La bajada viene de poner la CPU a 80 MHz, dormir entre lecturas, apagar el giroscopio y activar el modem sleep de BLE. Con la batería de 1800 mAh la autonomía estimada es de unas 29 h. Falta medirla ([#18](https://github.com/adriri05/HandBridge/issues/18)).

## Problemas resueltos

| Problema | Solución |
|---|---|
| La palabra dicha podía ser de una fila distinta a la marcada en la web ([#1](https://github.com/adriri05/HandBridge/issues/1)) | Guante y web usan la misma orientación estabilizada |
| Un `delay(500)` y el audio bloqueante dejaban 2 lecturas por segundo ([#2](https://github.com/adriri05/HandBridge/issues/2)) | El audio se alimenta a trozos desde `loop()` y los sensores se leen cada 50 ms |
| Un umbral fijo para los tres dedos ([#3](https://github.com/adriri05/HandBridge/issues/3), [#14](https://github.com/adriri05/HandBridge/issues/14)) | Calibración por dedo, desde la web, guardada en la flash |
| Un MPU6050 desconectado daba orientaciones inventadas ([#4](https://github.com/adriri05/HandBridge/issues/4)) | Se comprueba cada lectura I2C y se reintenta cada 2 s |
| Las palabras se cortaban con batería, por los picos de corriente del amplificador | Ganancia de audio reducida de 2,0 a 1,2 |
| El SDK de Arduino trae el modem sleep de BLE desactivado ([#17](https://github.com/adriri05/HandBridge/issues/17)) | Arduino se compila como componente de ESP-IDF |
| Cada dispositivo ofrecía voces distintas | Voces Piper generadas en el navegador |

## Limitaciones

- El vocabulario es de 12 palabras. La web puede cambiar su texto, pero no añadir más.
- Los umbrales de orientación están fijados en el código.
- La escritura BLE no tiene autenticación. Cualquier cliente conectado puede lanzar una calibración, que solo cambia los umbrales.
- Los textos personalizados y el historial se guardan en cada navegador, no en el guante.
- El nivel de batería se estima por tensión, en pasos de 5 %, y marca de más mientras carga.

## Estado

Prototipo funcional: guante soldado con alimentación por batería (esquema v1.1.0) y web completa.

Pendiente:

- Medir la autonomía real y comprobar el nivel de batería ([#18](https://github.com/adriri05/HandBridge/issues/18)).
- Diseñar y fabricar una PCB ([#20](https://github.com/adriri05/HandBridge/issues/20)).

## Documentación

| Documento | Contenido |
|---|---|
| [Hardware y firmware](hardware/README.es.md) | Módulos, arranque, calibración, consumo |
| [Alimentación por batería](hardware/bateria.es.md) | Conexiones, montaje y pruebas |
| [Componentes para la PCB](hardware/schematics/components/README.es.md) | Medidas y datasheets |
| [Web](web/README.es.md) | Estructura del código y PWA |
| [Protocolo BLE](docs/gesture-protocol.es.md) | UUIDs, mensajes y tabla de palabras |

## Créditos

Voces Piper: Davefx (CC0), Claude (Apache 2.0), Ald (Unlicense) y Sharvard (The Sharvard Corpus, CC BY 3.0). El fonemizador espeak-ng es GPL-3.0.

## Licencia

Copyright (C) 2026 aadri05

HandBridge es software libre bajo la [Licencia Pública General de GNU v3.0](LICENSE) o posterior. Puedes usarlo, modificarlo y compartirlo; si distribuyes una versión modificada, debes publicar su código bajo la misma licencia. Se ofrece sin garantía.

Las librerías de terceros, las voces y los datasheets de [hardware/schematics/components/](hardware/schematics/components/README.es.md) conservan sus propias licencias y derechos.
