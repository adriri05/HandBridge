#include "fingers.h"
#include <Arduino.h>
#include "config.h"
#include "audio_player.h"
#include "ble_service.h"
#include <Preferences.h>

// Detección de palabras por flexión de dedos
static const int UMBRAL_FLEX_DEFECTO = 4000;       // sin calibración guardada
static const unsigned long TIEMPO_MANTENER = 1000; // ms

// Calibración: umbral = reposo + FRACCION_UMBRAL * (flexión - reposo)
static const float FRACCION_UMBRAL = 0.6f;
static const int RANGO_MINIMO = 300;               // diferencia mínima reposo/flexión (ADC 0-4095)
static const unsigned long TIEMPO_PREPARAR = 3000; // ms para colocar la mano
static const unsigned long TIEMPO_MUESTREO = 2000; // ms midiendo cada postura
static const char* NOMBRES_DEDOS[NUM_SENSORES] = { "indice", "medio", "pulgar" };
static const char* ESPACIO_NVS = "dedos";

static int umbral[NUM_SENSORES] = { UMBRAL_FLEX_DEFECTO, UMBRAL_FLEX_DEFECTO, UMBRAL_FLEX_DEFECTO };

static unsigned long tiempoInicioSobreUmbral[NUM_SENSORES] = {0, 0, 0};
static bool publicado[NUM_SENSORES] = {false, false, false};
static int dedoActivo = -1; // índice del dedo con el turno; -1 = ninguno

static void cargarUmbrales() {
  Preferences prefs;
  prefs.begin(ESPACIO_NVS, false);
  for (int i = 0; i < NUM_SENSORES; i++) {
    umbral[i] = prefs.getInt(NOMBRES_DEDOS[i], UMBRAL_FLEX_DEFECTO);
  }
  prefs.end();
}

void iniciarDedos() {
  for (int i = 0; i < NUM_SENSORES; i++) {
    pinMode(pines[i], INPUT);
  }
  cargarUmbrales();
}

void leerDedos(int valores[]) {
  for (int i = 0; i < NUM_SENSORES; i++) {
    valores[i] = analogRead(pines[i]);
  }
}

// Media de cada sensor durante TIEMPO_MUESTREO.
static void medirDedos(int medias[]) {
  long suma[NUM_SENSORES] = {0, 0, 0};
  long muestras = 0;
  unsigned long fin = millis() + TIEMPO_MUESTREO;
  while (millis() < fin) {
    for (int i = 0; i < NUM_SENSORES; i++) suma[i] += analogRead(pines[i]);
    muestras++;
    delay(10);
  }
  for (int i = 0; i < NUM_SENSORES; i++) medias[i] = muestras ? (int)(suma[i] / muestras) : 0;
}

void calibrarDedos() {
  int reposo[NUM_SENSORES], flexion[NUM_SENSORES];

  Serial.println("Calibracion: extiende los tres dedos.");
  notificarBLE('C', "extender");
  delay(TIEMPO_PREPARAR);
  Serial.println("Midiendo reposo...");
  notificarBLE('C', "midiendo");
  medirDedos(reposo);

  Serial.println("Ahora flexiona los tres dedos al maximo y mantenlos.");
  notificarBLE('C', "flexionar");
  delay(TIEMPO_PREPARAR);
  Serial.println("Midiendo flexion...");
  notificarBLE('C', "midiendo");
  medirDedos(flexion);

  Preferences prefs;
  prefs.begin(ESPACIO_NVS, false);
  for (int i = 0; i < NUM_SENSORES; i++) {
    int rango = flexion[i] - reposo[i];
    Serial.printf("%s: reposo %d, flexion %d", NOMBRES_DEDOS[i], reposo[i], flexion[i]);
    bool valido = rango >= RANGO_MINIMO;
    if (valido) {
      umbral[i] = reposo[i] + (int)(FRACCION_UMBRAL * rango);
      prefs.putInt(NOMBRES_DEDOS[i], umbral[i]);
      Serial.printf(" -> umbral %d\n", umbral[i]);
    } else {
      Serial.printf(" -> rango menor de %d, se mantiene el umbral %d\n", RANGO_MINIMO, umbral[i]);
    }
    // "R:<dedo>,<reposo>,<flexion>,<umbral>,<1|0>": 20 bytes como mucho.
    char resultado[20];
    snprintf(resultado, sizeof(resultado), "%d,%d,%d,%d,%d",
             i, reposo[i], flexion[i], umbral[i], valido ? 1 : 0);
    notificarBLE('R', resultado);
  }
  prefs.end();
  notificarBLE('C', "fin");

  // Estado de detección limpio. Marcados como publicados para que los dedos que
  // sigan flexionados no digan una palabra: hay que soltarlos antes.
  for (int i = 0; i < NUM_SENSORES; i++) {
    tiempoInicioSobreUmbral[i] = 0;
    publicado[i] = true;
  }
  dedoActivo = -1;
}

void procesarDedos(const int valores[], int orientacionIndex) {
  // Sin orientación estable todavía no hay fila de palabras que elegir.
  if (orientacionIndex == ORIENTACION_NINGUNA) return;

  unsigned long ahora = millis();
  for (int i = 0; i < NUM_SENSORES; i++) {
    if (valores[i] >= umbral[i]) {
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
