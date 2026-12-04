# Test

Sketches de depuración (`setup`/`loop`, no son tests unitarios). Imprimen lecturas de los flex sensors por Serial a 115200 baudios.

| Carpeta | Salida |
|---|---|
| `test_flex/` | Un sensor en GPIO0 |
| `test_flex_3/` | CSV `indice,medio,pulgar` |

Ojo: `test_flex_3` asigna índice a GPIO0 y medio a GPIO1. El firmware ([../src/config.h](../src/config.h)) los tiene al revés (índice GPIO1, medio GPIO0).

Ejecutar:

```
pio test -e esp32-c3-devkitm-1
pio device monitor
```
