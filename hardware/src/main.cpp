#include <Arduino.h>
#include "config.h"
#include "ble_service.h"
#include "mpu6050.h"
#include "orientation.h"
#include "fingers.h"
#include "audio_player.h"

unsigned long ultimoEnvio = 0;

void setup() {
  Serial.begin(115200);

  iniciarDedos();
  iniciarMPU();
  iniciarAudio();
  iniciarBLE();
}

void loop() {
  // 'c' por Serial lanza la calibración de los flex sensors.
  if (Serial.available() > 0) {
    int c = Serial.read();
    if (c == 'c' || c == 'C') calibrarDedos();
    while (Serial.available() > 0) Serial.read();
  }

  actualizarAudio();
  actualizarBLE(orientacionEstable());

  unsigned long ahora = millis();
  if (ahora - ultimoEnvio < INTERVALO_ENVIO) return;
  ultimoEnvio = ahora;

  int valores[NUM_SENSORES];
  leerDedos(valores);

  int16_t ax, ay, az;
  mpuLeerAccel(ax, ay, az);
  float anguloVertical, anguloLateral;
  actualizarAngulosFiltrados(ax, ay, az, anguloVertical, anguloLateral);

  int orientacionIndex = clasificarOrientacion(anguloVertical, anguloLateral);
  if (actualizarOrientacionEstable(orientacionIndex, ahora)) {
    const char* palabra = nombreOrientacion(orientacionIndex);
    Serial.println(palabra);
    notificarBLE('O', palabra);
  }

  // La palabra depende de la orientación estabilizada, la misma que ve la web.
  procesarDedos(valores, orientacionEstableIndex());
}
