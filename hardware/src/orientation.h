#pragma once
#include <Arduino.h>

// Clasifica los ángulos en una orientación instantánea (índice ORIENTACION_*).
int clasificarOrientacion(float anguloVertical, float anguloLateral);

// Nombre de una orientación ("Arriba", "Plana", ...).
const char* nombreOrientacion(int orientacion);

// Estabilización: una orientación solo se publica si se mantiene estable un
// tiempo mínimo, para ignorar movimientos transitorios. Devuelve true cuando
// `orientacion` acaba de pasar a ser la orientación estable publicada.
bool actualizarOrientacionEstable(int orientacion, unsigned long ahora);

// Última orientación estable publicada, o "" si todavía no hay ninguna.
const char* orientacionEstable();
