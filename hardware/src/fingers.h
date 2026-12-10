#pragma once

// Configura los pines de los sensores de flexión.
void iniciarDedos();

// Lee los sensores de flexión en `valores` (NUM_SENSORES elementos).
void leerDedos(int valores[]);

// Calibración guiada (bloqueante, unos 10 s), informada por Serial y BLE: mide cada sensor con
// los dedos extendidos y flexionados, calcula un umbral por dedo y lo guarda en
// la flash (NVS), de modo que sobrevive a los reinicios. Un dedo cuyo rango sea
// demasiado pequeño conserva su umbral anterior.
void calibrarDedos();

// Detecta si algún dedo se mantiene sobre el umbral de flexión durante el
// tiempo requerido e imprime/notifica/reproduce la palabra asociada a
// (orientacion, dedo). Solo un dedo puede tener el turno a la vez.
void procesarDedos(const int valores[], int orientacionIndex);
