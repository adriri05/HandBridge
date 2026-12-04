# Protocolo BLE del guante

El guante (ESP32-C3, NimBLE) actúa como periférico BLE y **solo envía** datos. La web (Web Bluetooth) o la app móvil son el cliente.

## Dispositivo

| Campo | Valor |
|---|---|
| Nombre | `HandBridge` |
| Service UUID | `b1a5e000-4f6c-4c1e-9a3b-0d7f5c2e8a11` |
| Characteristic UUID | `b1a5e001-4f6c-4c1e-9a3b-0d7f5c2e8a11` |
| Propiedades | `NOTIFY` (sin lectura ni escritura) |

El service UUID va en el paquete de advertising; el nombre, en la scan response. Si el cliente se desconecta, el guante vuelve a anunciarse solo.

## Mensajes

Texto UTF-8, formato `<tipo>:<valor>`, máx. 20 bytes (MTU por defecto).

| Mensaje | Cuándo se envía | Valores |
|---|---|---|
| `W:<palabra>` | Un dedo se mantiene flexionado 1 s | `Si Calor Hola Vale Medialab Gracias No Frio Adios Beber Baño Comer` |
| `O:<orientacion>` | La orientación se mantiene estable (1 s; Plana 1,8 s) | `Arriba Plana Abajo Lateral` |

Al conectarse un cliente nuevo, el guante le reenvía la última `O:` publicada.

`W:` significa "di esta palabra"; `O:` es solo estado para la UI.

## Tabla de palabras

| Orientación | Índice | Medio | Pulgar |
|---|---|---|---|
| Arriba | Si | Calor | Hola |
| Plana | Vale | Medialab | Gracias |
| Abajo | No | Frio | Adios |
| Lateral | Beber | Baño | Comer |

## Fuentes

- Firmware: `hardware/src/ble_service.cpp` (UUIDs, `iniciarBLE`, `notificarBLE`, `actualizarBLE`) y `hardware/src/audio_player.cpp` (tabla `PALABRAS`)
- Web: `web/frontend/src/lib/protocol.js` (UUIDs y parser, con tests)

Si se cambian los UUIDs o las palabras hay que hacerlo en firmware y web.
