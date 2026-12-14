#include "battery.h"
#include <Arduino.h>
#include "config.h"
#include "audio_player.h"
#include "ble_service.h"

static const unsigned long INTERVALO_BATERIA = 5000; // ms
static const int MUESTRAS_BATERIA = 16;
static const int FACTOR_DIVISOR = 2; // dos resistencias iguales: el pin ve la mitad

// Curva aproximada de descarga de una LiPo de una celda: {mV, porcentaje}.
static const int CURVA[][2] = {
  { 3300, 0 },  { 3600, 10 }, { 3700, 20 }, { 3750, 30 }, { 3800, 40 }, { 3840, 50 },
  { 3870, 60 }, { 3950, 70 }, { 4020, 80 }, { 4100, 90 }, { 4200, 100 },
};
static const int PUNTOS_CURVA = sizeof(CURVA) / sizeof(CURVA[0]);

static unsigned long ultimaMedida = 0;

static int leerMilivoltios() {
  long suma = 0;
  for (int i = 0; i < MUESTRAS_BATERIA; i++) suma += analogReadMilliVolts(pinBateria);
  return (int)(suma / MUESTRAS_BATERIA) * FACTOR_DIVISOR;
}

// Interpola en la curva y redondea a múltiplos de 5: la tensión no da para más.
static int porcentajeDe(int mv) {
  if (mv <= CURVA[0][0]) return 0;
  for (int i = 1; i < PUNTOS_CURVA; i++) {
    if (mv < CURVA[i][0]) {
      int p = map(mv, CURVA[i - 1][0], CURVA[i][0], CURVA[i - 1][1], CURVA[i][1]);
      return (p + 2) / 5 * 5;
    }
  }
  return 100;
}

void actualizarBateria(unsigned long ahora) {
  if (!BATERIA_CONECTADA) return;
  if (ahora - ultimaMedida < INTERVALO_BATERIA) return;
  // Mientras suena una palabra la tensión cae y el nivel saldría bajo.
  if (audioSonando()) return;
  ultimaMedida = ahora;

  int mv = leerMilivoltios();
  char porcentaje[4];
  snprintf(porcentaje, sizeof(porcentaje), "%d", porcentajeDe(mv));
  Serial.printf("Bateria: %d mV (%s %%)\n", mv, porcentaje);
  notificarBLE('B', porcentaje);
}
