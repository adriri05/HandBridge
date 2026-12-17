# Alimentación por batería

Montaje probado con batería. El resto del guante sigue como en [v1-0-0](schematics/v1-0-0.png).

![Esquema de la alimentación por batería](schematics/bateria.svg)

## Piezas

| Pieza | Función |
|---|---|
| LiPo 903052, 3,7 V, 1800 mAh | Energía. Sin placa de protección a la vista |
| HW-373 v1.2.1 | Carga por USB y protege la batería |
| Interruptor deslizante o balancín, 1 A o más | Apaga el guante |
| MT3608 | Sube de 3,0-4,2 V a 5 V |
| 2 resistencias de 220 kΩ | Dividen entre dos la tensión de la batería para GPIO3 |
| Condensador de 100 nF | Estabiliza la lectura |

Antes de montar, comprueba que el HW-373 tiene los pads `B+`, `B-`, `OUT+` y `OUT-` y, además del TP4056, un chip de 6 patas (DW01) y otro de 8 (8205). Si faltan, no protege la batería y hace falta otro módulo de protección.

Autonomía estimada: unas 29 h con un 95 % del tiempo en reposo (ver [Consumo](README.md#consumo)).

## Conexiones

| Desde | Hasta | Color |
|---|---|---|
| LiPo, cable rojo | HW-373 `B+` | Rojo |
| LiPo, cable negro | HW-373 `B-` | Negro |
| HW-373 `OUT+` | Interruptor, patilla central | Rojo |
| Interruptor, patilla lateral | MT3608 `VIN+` | Rojo |
| HW-373 `OUT-` | MT3608 `VIN-` | Negro |
| MT3608 `VOUT+` | ESP32 `5V` | Rojo |
| ESP32 `5V` | MAX98357A `Vin` (ya conectado) | Rojo |
| MT3608 `VOUT-` | ESP32 `GND` | Negro |
| MT3608 `VIN+` | Resistencia 1, un extremo | Rojo |
| Resistencia 1, otro extremo | ESP32 `GPIO3` | Azul |
| ESP32 `GPIO3` | Resistencia 2, un extremo | Azul |
| Resistencia 2, otro extremo | `GND` | Negro |
| ESP32 `GPIO3` | Condensador 100 nF | Azul |
| Condensador 100 nF, otra patilla | `GND` | Negro |

El divisor sale de después del interruptor. Con el guante apagado no gasta ni mete tensión en el ESP32.

## Montaje

Ten la batería desconectada mientras sueldas. Si cortas su conector, corta y suelda un cable cada vez y aísla el otro: un cortocircuito en esta batería puede dar decenas de amperios.

1. Mide la batería en su conector. Debe estar entre 3,0 y 4,2 V. No la uses si está por debajo, hinchada o pinchada.
2. Conecta la batería al HW-373, respetando la polaridad. `OUT+` y `OUT-` deben dar la tensión de la batería. Si dan 0 V, conecta el USB del HW-373 un momento.
3. Monta el interruptor y el MT3608, **sin conectar el guante**.
4. Enciende y mide `VOUT`. Gira el tornillo del MT3608 hasta leer 5,0 V. Puede hacer falta dar muchas vueltas antes de que cambie. La salida puede llegar a 28 V y quemar la placa.
5. Apaga, conecta el guante y monta el divisor. Revisa la polaridad.
6. Enciende con la mano plana y quieta. Prueba orientaciones, palabras, audio y la web.

## Activar el nivel de batería

1. Apaga el interruptor y conecta el USB del ESP32.
2. Pon `BATERIA_CONECTADA = true` en [src/config.h](src/config.h) y flashea.
3. Desconecta el USB y enciende el guante.
4. Conecta la web. El nivel aparece junto a "Desconectar" en unos 5 s.
5. Compara con la tensión medida con el multímetro en `VIN+`.

## Uso

- Carga por el USB del HW-373, con el interruptor apagado.
- No conectes el USB del ESP32 con el interruptor encendido: el pin `5V` va unido al USB.

## Pasarlo a Fritzing

1. Abre [Fritzing/v1-0-0.fzz](schematics/Fritzing/v1-0-0.fzz) y guárdalo como `v1-1-0.fzz`.
2. Añade de la biblioteca básica una batería, un interruptor, dos resistencias de 220 kΩ y un condensador de 100 nF.
3. Para el HW-373 y el MT3608, usa una pieza genérica de 4 pines (o importa una `.fzpz` de la comunidad) y nombra los pines como en la tabla.
4. Cablea según la tabla, con los mismos colores.
5. Exporta la vista de protoboard como `schematics/v1-1-0.png` y actualiza el enlace de [README.md](README.md#esquemáticos).

## Medir la autonomía

El firmware guarda cada minuto cuánto lleva encendido con batería y la última tensión, a partir de los 5 min.

1. Carga la batería del todo por el USB del HW-373, con el interruptor apagado.
2. Enciende el guante, conecta la web y apunta la tensión en `VIN+` y el porcentaje de la web.
3. Desconecta la web y deja el guante encendido hasta que se apague. A mitad, repite el paso 2.
4. Apaga el interruptor, conecta el USB del ESP32 y abre `pio device monitor`. La línea `Anterior: N min, M mV` es la duración de la descarga.

Lee el dato antes de volver a encender con batería: un arranque de más de 5 min lo sustituye.

## Problema: el audio se corta con la batería

Con la batería, las palabras se cortan al sonar el altavoz. El MT3608 está ajustado a 5,0 V y baja a unos 4,88 V durante la palabra.

| Prueba | Resultado |
|---|---|
| USB del ESP32, interruptor apagado | Suena bien |
| Fuente a 3,7 V en la entrada del MT3608 | Suena bien |
| Fuente a 3,7 V en `B+`/`B-` del HW-373 | Suena bien |
| Batería a 3,65 V (25-30 %) | Se corta |

Con la fuente en `B+`/`B-` funciona, así que el MT3608, el HW-373, el interruptor, los cables y el código no son la causa. La batería no entrega los picos del MAX98357A: la tensión cae y el MT3608 deja de dar 5 V estables. El multímetro no ve esos picos.

### Solución

Bajar la ganancia por software de 2,0 a 1,2 en [audio_player.cpp](src/audio_player.cpp). Con la batería a 4,07 V en reposo, las palabras ya no se cortan. A 2,0 y a 1,4 se cortan, a 1,0 y a 1,2 no. Los picos de corriente del MAX98357A hundían la entrada del MT3608.

### Si vuelve a cortar

1. Añadir un condensador electrolítico de 470-1000 µF, 10 V o más, entre `5V` y `GND`, junto al `Vin` del MAX98357A. Negativo a `GND`.
2. Añadir otro de 220-470 µF en la entrada del MT3608 (`VIN+`/`VIN-`).
3. Revisar que el pin `GAIN` del MAX98357A esté al aire (9 dB).
4. Cambiar a una LiPo de marca conocida con descarga de 1C o más.

Para subir el volumen sin que corte, añadir antes los condensadores y probar ganancias entre 1,2 y 1,4.

### Referencia: carga según la tensión en reposo

| Tensión | Carga aprox. |
|---|---|
| 4,20 V | 100 % |
| 3,95 V | 75 % |
| 3,80 V | 50 % |
| 3,70 V | 35 % |
| 3,50 V | 10 % |
| 3,30 V o menos | vacía |

Mide con el interruptor apagado y el USB desconectado.

## Pendiente

- Comprobar el nivel con la batería cargada. Primera medida: 3,77 V en `VIN+`, 1,85 V en `GPIO3` y 25 % en la web (el firmware lee unos 30-50 mV menos que el multímetro).
- Medir la autonomía real y la eficiencia del MT3608.
