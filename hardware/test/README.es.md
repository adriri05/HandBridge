# Test

[English](README.md) | **Español**

Sketches de depuración (`setup`/`loop`, no son tests unitarios). Imprimen lecturas de los flex sensors por Serial a 115200 baudios.

| Carpeta | Salida |
|---|---|
| `test_flex/` | Un sensor en GPIO0 |
| `test_flex_3/` | CSV `indice,medio,pulgar` |

`test_flex_3` usa los mismos pines que el firmware ([../src/config.h](../src/config.h)): índice GPIO1, corazón GPIO0, pulgar GPIO2.

Ejecutar:

```
pio test -e esp32-c3-devkitm-1
pio device monitor
```
