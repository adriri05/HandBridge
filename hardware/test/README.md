# Test

**English** | [Español](README.es.md)

Debugging sketches (`setup`/`loop`, not unit tests). They print flex sensor readings on Serial at 115200 baud.

| Folder | Output |
|---|---|
| `test_flex/` | One sensor on GPIO0 |
| `test_flex_3/` | `indice,medio,pulgar` CSV (index, middle, thumb) |

`test_flex_3` uses the same pins as the firmware ([../src/config.h](../src/config.h)): index GPIO1, middle GPIO0, thumb GPIO2.

Run:

```
pio test -e esp32-c3-devkitm-1
pio device monitor
```
