#pragma once

// Configura los pines de los sensores de flexión.
void iniciarDedos();

// Lee los sensores de flexión en `valores` (NUM_SENSORES elementos).
void leerDedos(int valores[]);

// Detecta si algún dedo se mantiene sobre el umbral de flexión durante el
// tiempo requerido e imprime/notifica/reproduce la palabra asociada a
// (orientacion, dedo). Solo un dedo puede tener el turno a la vez.
void procesarDedos(const int valores[], int orientacionIndex);
