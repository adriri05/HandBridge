# Protocolo BLE del guante

[English](gesture-protocol.md) | **Español**

El guante (ESP32-C3, NimBLE) actúa como periférico BLE: envía palabras, orientación, el nivel de batería y el progreso de la calibración, y solo recibe la orden de calibrar. La web (Web Bluetooth) es el cliente.

## Dispositivo

| Campo | Valor |
|---|---|
| Nombre | `HandBridge` |
| Service UUID | `b1a5e000-4f6c-4c1e-9a3b-0d7f5c2e8a11` |
| Characteristic UUID | `b1a5e001-4f6c-4c1e-9a3b-0d7f5c2e8a11` |
| Propiedades | `NOTIFY` y `WRITE` (sin lectura) |

El service UUID va en el paquete de advertising; el nombre, en la scan response. Si el cliente se desconecta, el guante vuelve a anunciarse solo.

## Mensajes del guante

Texto UTF-8, formato `<tipo>:<valor>`, máx. 20 bytes (MTU por defecto).

| Mensaje | Cuándo se envía | Valores |
|---|---|---|
| `W:<palabra>` | Un dedo se mantiene flexionado 1 s | `Si Calor Hola Vale Medialab Gracias No Frio Adios Beber Baño Comer` |
| `O:<orientacion>` | La orientación se mantiene estable (1 s; Plana 1,8 s) | `Arriba Plana Abajo Lateral` |
| `C:<paso>` | Avanza la calibración | `extender midiendo flexionar fin` |
| `R:<dedo>,<reposo>,<flexion>,<umbral>,<ok>` | Resultado de un dedo, antes de `C:fin` | `dedo`: 0 índice, 1 medio, 2 pulgar. Lecturas ADC 0-4095. `ok`: 1 calibrado, 0 rango insuficiente (`umbral` es el que se conserva) |
| `B:<porcentaje>` | Cada 5 s, salvo mientras suena el altavoz o se calibra. Solo con el divisor de batería montado (`BATERIA_CONECTADA`) | `0` a `100`, en pasos de 5. Estimado por la tensión |

Al conectarse un cliente nuevo, el guante le reenvía la última `O:` publicada.

`W:` significa "di esta palabra"; `O:` es solo estado para la UI. La palabra identifica la casilla de la tabla: la web puede mostrar y decir un texto elegido por el usuario en su lugar.

## Orden de calibrar

El cliente escribe `C:start` en la característica (escritura con respuesta). Cualquier otro valor se ignora. Es la misma calibración que lanza `c` por el monitor serie, y también se informa por BLE si se lanza así.

| Tiempo | Mensaje | El usuario |
|---|---|---|
| 0 s | `C:extender` | Extiende los tres dedos |
| 3 s | `C:midiendo` | Los mantiene |
| 5 s | `C:flexionar` | Flexiona los tres al máximo |
| 8 s | `C:midiendo` | Los mantiene |
| 10 s | 3 × `R:`, `C:fin` | Suelta |

Mientras dura, el guante no lee sensores ni envía `W:` u `O:`, e ignora otras órdenes. Los dedos que sigan flexionados al terminar no dicen palabra hasta soltarlos. Los umbrales se guardan en la flash del guante.

La escritura no tiene autenticación: cualquier cliente conectado puede lanzar la calibración. Se acepta porque solo cambia los umbrales y se corrige calibrando de nuevo.

## Tabla de palabras

| Orientación | Índice | Medio | Pulgar |
|---|---|---|---|
| Arriba | Si | Calor | Hola |
| Plana | Vale | Medialab | Gracias |
| Abajo | No | Frio | Adios |
| Lateral | Beber | Baño | Comer |

## Fuentes

- Firmware: `hardware/src/ble_service.cpp` (UUIDs, envío y recepción), `hardware/src/fingers.cpp` (`calibrarDedos`), `hardware/src/battery.cpp` (nivel) y `hardware/src/audio_player.cpp` (tabla `PALABRAS`)
- Web: `web/frontend/src/lib/protocol.js` (UUIDs, orden y parser) y `web/frontend/src/lib/calibration.js` (estado de la calibración), con tests

Si se cambian los UUIDs o las palabras hay que hacerlo en firmware y web.
