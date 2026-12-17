# HandBridge: web

[English](README.md) | **Español**

Aplicación React que se conecta al guante desde el navegador, muestra cada palabra y la dice en voz alta. Ver el [protocolo BLE](../docs/gesture-protocol.es.md).

## Frontend

- Se conecta con Web Bluetooth (Chrome o Edge, con HTTPS o en localhost) y reintenta hasta 5 veces si se cae la conexión.
- Modo simulador: elige palabras en la tabla sin guante.
- Calibra los tres sensores flex por Bluetooth, paso a paso, y enseña el resultado de cada dedo. El simulador reproduce una calibración de ejemplo.
- Permite cambiar el texto que se muestra y se dice para cada una de las 12 palabras, guardado en `localStorage`. El altavoz del guante conserva el audio original.
- Muestra el nivel de batería cuando el guante lo envía. El simulador envía un 80 % fijo.
- Muestra la última palabra, la orientación actual de la mano y las 20 últimas palabras, guardadas en el dispositivo hasta que se borren.
- Habla con voces [Piper](https://github.com/rhasspy/piper) generadas en el navegador, iguales en todos los dispositivos. La síntesis de voz del navegador cubre el tiempo de descarga de una voz, o el caso de que no cargue. Silencio, voz, velocidad y volumen se guardan en `localStorage`.
- Cada voz es una descarga de unos 63 MB, hecha la primera vez que se usa (al conectar o al elegirla) y guardada en el dispositivo. Viene de Hugging Face, y el motor de voz de cdnjs y jsDelivr. Licencias de las voces, según sus fichas: Davefx CC0, Claude Apache 2.0, Ald Unlicense, Sharvard CC BY 3.0 (acreditada en la app). Las dos voces Sharvard comparten un archivo de 77 MB. El fonemizador (espeak-ng) es GPL-3.0.

```
cd web/frontend
npm install
npm run dev       # servidor de desarrollo de Vite
npm test          # tests de protocolo, calibración y palabras (Vitest)
npm run build
```

La app se sirve bajo `/HandBridge/`, también en local: abre la URL que muestra Vite.

### Despliegue

Cada push a `main` que cambie `web/` ejecuta los tests, compila y publica en <https://adriri05.github.io/HandBridge/> (`.github/workflows/pages.yml`). Si se renombra el repositorio, cambia `base` en `vite.config.js`.

### PWA

La app se puede instalar y abre sin conexión a la red después de la primera visita. `public/manifest.webmanifest` tiene el nombre y los iconos, y `public/sw.js` guarda los archivos en caché. El service worker solo se registra en las versiones de producción:

```
npm run build
npm run preview
```

En un móvil, la instalación y Web Bluetooth necesitan HTTPS. Safari en iOS no tiene Web Bluetooth, así que allí solo funciona el simulador.

| Ruta en `frontend/src/` | Contenido |
|---|---|
| `hooks/useGlove.js` | Une transporte, parser y voz |
| `lib/protocol.js` | UUIDs BLE, tabla de palabras, parser de mensajes |
| `lib/words.js` | Texto personalizado para las palabras del guante |
| `lib/calibration.js` | Estado de la calibración, guiado por los mensajes del guante |
| `lib/transports/` | `ble.js` (Web Bluetooth) y `mock.js` (simulador) |
| `lib/speech.js` | Dice una palabra, con la voz del navegador como respaldo |
| `lib/piper.js` | Voces Piper: descarga, carga y generación de audio |
| `components/` | Secciones de la interfaz |
