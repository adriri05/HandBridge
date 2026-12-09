#include "fingers.h"
#include <Arduino.h>
#include "config.h"
#include "audio_player.h"
#include "ble_service.h"

// Detección de palabras por flexión de dedos
static const int UMBRAL_FLEX = 4000;
static const unsigned long TIEMPO_MANTENER = 1000; // ms

static unsigned long tiempoInicioSobreUmbral[NUM_SENSORES] = {0, 0, 0};
static bool publicado[NUM_SENSORES] = {false, false, false};
static int dedoActivo = -1; // índice del dedo con el turno; -1 = ninguno

void iniciarDedos() {
  for (int i = 0; i < NUM_SENSORES; i++) {
    pinMode(pines[i], INPUT);
  }
}

void leerDedos(int valores[]) {
  for (int i = 0; i < NUM_SENSORES; i++) {
    valores[i] = analogRead(pines[i]);
  }
}

void procesarDedos(const int valores[], int orientacionIndex) {
  // Sin orientación estable todavía no hay fila de palabras que elegir.
  if (orientacionIndex == ORIENTACION_NINGUNA) return;

  unsigned long ahora = millis();
  for (int i = 0; i < NUM_SENSORES; i++) {
    if (valores[i] >= UMBRAL_FLEX) {
      if (dedoActivo == -1 || dedoActivo == i) {
        dedoActivo = i;
        if (tiempoInicioSobreUmbral[i] == 0) {
          tiempoInicioSobreUmbral[i] = ahora;
        } else if (!publicado[i] && (ahora - tiempoInicioSobreUmbral[i] >= TIEMPO_MANTENER)) {
          const char* palabra = palabraDe(orientacionIndex, i);
          Serial.println(palabra);
          notificarBLE('W', palabra);
          // Con un cliente BLE conectado la voz la pone la web; el altavoz calla.
          if (!bleHayCliente()) {
            reproducirPalabra(orientacionIndex, i);
          }
          publicado[i] = true;
        }
      }
      // si otro dedo ya tiene el turno, este se ignora por completo
    } else {
      if (dedoActivo == i) dedoActivo = -1;
      tiempoInicioSobreUmbral[i] = 0;
      publicado[i] = false;
    }
  }
}
