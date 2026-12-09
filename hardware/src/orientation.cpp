#include "orientation.h"
#include "config.h"

// Umbrales de clasificación en grados
static const float UMBRAL_VERTICAL_GRADOS = 10.0f;  // Plana: [-10,10]; Arriba >= 10; Abajo <= -10
static const float UMBRAL_LATERAL_GRADOS = -35.0f;  // Lateral (prioritario) si anguloLateral < -35

static const unsigned long TIEMPO_ESTABLE_ORIENTACION = 1000; // ms
// Plana usa un tiempo de estabilización más largo: al cruzar rápido de Arriba a
// Abajo (o viceversa) se pasa por el rango Plana; con un umbral mayor ese tránsito
// no llega a publicarse como Plana.
static const unsigned long TIEMPO_ESTABLE_PLANA = 1800; // ms

static const char* NOMBRES[NUM_ORIENTACIONES] = { "Arriba", "Plana", "Abajo", "Lateral" };

static int candidata = ORIENTACION_NINGUNA;
static unsigned long tiempoInicioCandidata = 0;
static int estable = ORIENTACION_NINGUNA;

int clasificarOrientacion(float anguloVertical, float anguloLateral) {
  if (anguloLateral < UMBRAL_LATERAL_GRADOS) return ORIENTACION_LATERAL;
  if (anguloVertical >= UMBRAL_VERTICAL_GRADOS) return ORIENTACION_ARRIBA;
  if (anguloVertical <= -UMBRAL_VERTICAL_GRADOS) return ORIENTACION_ABAJO;
  return ORIENTACION_PLANA;
}

const char* nombreOrientacion(int orientacion) {
  return NOMBRES[orientacion];
}

bool actualizarOrientacionEstable(int orientacion, unsigned long ahora) {
  if (orientacion != candidata) {
    candidata = orientacion;
    tiempoInicioCandidata = ahora;
    return false;
  }
  if (orientacion == estable) return false;

  unsigned long requerido =
      (orientacion == ORIENTACION_PLANA) ? TIEMPO_ESTABLE_PLANA : TIEMPO_ESTABLE_ORIENTACION;
  if (ahora - tiempoInicioCandidata < requerido) return false;

  estable = orientacion;
  return true;
}

void reiniciarOrientacion() {
  candidata = ORIENTACION_NINGUNA;
  estable = ORIENTACION_NINGUNA;
}

int orientacionEstableIndex() {
  return estable;
}

const char* orientacionEstable() {
  return estable == ORIENTACION_NINGUNA ? "" : NOMBRES[estable];
}
