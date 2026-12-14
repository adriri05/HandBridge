#include <Arduino.h>
#include "config.h"
#include "ble_service.h"
#include "mpu6050.h"
#include "orientation.h"
#include "fingers.h"
#include "audio_player.h"
#include "battery.h"

unsigned long ultimoEnvio = 0;
unsigned long ultimoReintentoMPU = 0;
bool mpuOk = false;
const unsigned long INTERVALO_REINTENTO_MPU = 2000; // ms
const uint32_t FRECUENCIA_CPU_MHZ = 80; // mínimo con el que funciona BLE

void setup() {
  setCpuFrequencyMhz(FRECUENCIA_CPU_MHZ);
  Serial.begin(115200);

  iniciarDedos();
  mpuOk = iniciarMPU();
  if (!mpuOk) Serial.println("MPU6050: no responde por I2C. Sin orientacion hasta que vuelva.");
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
  // La web la pide por BLE con "C:start".
  if (bleHayPeticionCalibracion()) {
    calibrarDedos();
    bleDescartarPeticionCalibracion();
  }

  actualizarAudio();
  actualizarBLE(orientacionEstable());

  unsigned long ahora = millis();
  if (ahora - ultimoEnvio < INTERVALO_ENVIO) {
    // En reposo se duerme hasta la siguiente lectura; con audio hay que seguir alimentando el I2S.
    if (!audioSonando()) delay(INTERVALO_ENVIO - (ahora - ultimoEnvio));
    return;
  }
  ultimoEnvio = ahora;

  actualizarBateria(ahora);

  int valores[NUM_SENSORES];
  leerDedos(valores);

  if (!mpuOk) {
    if (ahora - ultimoReintentoMPU < INTERVALO_REINTENTO_MPU) return;
    ultimoReintentoMPU = ahora;
    if (!reintentarMPU()) return;
    mpuOk = true;
    Serial.println("MPU6050: recuperado.");
  }

  int16_t ax, ay, az;
  if (!mpuLeerAccel(ax, ay, az)) {
    mpuOk = false;
    ultimoReintentoMPU = ahora;
    reiniciarOrientacion();
    Serial.println("MPU6050: fallo de lectura I2C. Sin orientacion hasta que vuelva.");
    return;
  }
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
