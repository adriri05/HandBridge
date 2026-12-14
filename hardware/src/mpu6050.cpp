#include "mpu6050.h"
#include <Wire.h>
#include <math.h>
#include "config.h"

// Offsets de calibración del MPU6050 (calculados en iniciarMPU)
static int16_t axOffset = 0;
static int16_t ayOffset = 0;
static int16_t azOffset = 0;
static const int MUESTRAS_CALIBRACION = 200;

// Filtro paso-bajo (EMA) sobre ax/ay/az para calcular ángulos de inclinación en grados
static const float ALPHA_FILTRO_IMU = 0.2f; // 0-1; menor = más suave/lento
static float axFiltrado = 0;
static float ayFiltrado = 0;
static float azFiltrado = 0;

static bool mpuCalibrado = false;

// true si el sensor confirmó la escritura (ACK).
static bool mpuEscribirRegistro(uint8_t reg, uint8_t valor) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(reg);
  Wire.write(valor);
  return Wire.endTransmission() == 0;
}

// Lectura cruda, sin aplicar offsets de calibración.
// false si el bus falla o el sensor no devuelve los 6 bytes; en ese caso ax/ay/az no se tocan.
static bool mpuLeerAccelCrudo(int16_t &ax, int16_t &ay, int16_t &az) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B); // ACCEL_XOUT_H
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom((int)MPU_ADDR, 6, (int)true) != 6) return false;

  ax = (Wire.read() << 8) | Wire.read();
  ay = (Wire.read() << 8) | Wire.read();
  az = (Wire.read() << 8) | Wire.read();
  return true;
}

// Promedia MUESTRAS_CALIBRACION lecturas en reposo y calcula offsets.
// Asume el sensor apoyado plano (X alineado con la gravedad, ~1g = 16384 LSB;
// este es el primer estado/referencia: mano plana => ángulo filtrado ≈ 0°).
// false si alguna lectura falla: los offsets no se modifican.
static bool calibrarMPU() {
  long sumAx = 0, sumAy = 0, sumAz = 0;

  for (int i = 0; i < MUESTRAS_CALIBRACION; i++) {
    int16_t ax, ay, az;
    if (!mpuLeerAccelCrudo(ax, ay, az)) return false;
    sumAx += ax;
    sumAy += ay;
    sumAz += az;
    delay(3);
  }

  axOffset = (sumAx / MUESTRAS_CALIBRACION) - 16384;
  ayOffset = sumAy / MUESTRAS_CALIBRACION;
  azOffset = sumAz / MUESTRAS_CALIBRACION;
  return true;
}

bool mpuLeerAccel(int16_t &ax, int16_t &ay, int16_t &az) {
  int16_t x, y, z;
  if (!mpuLeerAccelCrudo(x, y, z)) return false;
  ax = x - axOffset;
  ay = y - ayOffset;
  az = z - azOffset;
  return true;
}

bool reintentarMPU() {
  // PWR_MGMT_1: despierta el MPU6050 con el sensor de temperatura apagado.
  if (!mpuEscribirRegistro(0x6B, 0x08)) return false;
  // PWR_MGMT_2: giroscopio en standby, solo se usa el acelerómetro.
  if (!mpuEscribirRegistro(0x6C, 0x07)) return false;

  delay(100); // margen tras despertar antes de calibrar
  // La calibración solo se hace una vez; tras una reconexión se conservan los offsets.
  if (!mpuCalibrado) {
    if (!calibrarMPU()) return false;
    mpuCalibrado = true;
  }

  // Siembra el filtro EMA con una lectura real, evita transitorio de arranque desde 0
  int16_t axInicial, ayInicial, azInicial;
  if (!mpuLeerAccel(axInicial, ayInicial, azInicial)) return false;
  axFiltrado = axInicial;
  ayFiltrado = ayInicial;
  azFiltrado = azInicial;
  return true;
}

bool iniciarMPU() {
  Wire.begin(pinSDA, pinSCL);
  return reintentarMPU();
}

void actualizarAngulosFiltrados(int16_t ax, int16_t ay, int16_t az, float &anguloVertical, float &anguloLateral) {
  axFiltrado += ALPHA_FILTRO_IMU * (ax - axFiltrado);
  ayFiltrado += ALPHA_FILTRO_IMU * (ay - ayFiltrado);
  azFiltrado += ALPHA_FILTRO_IMU * (az - azFiltrado);
  anguloVertical = atan2(ayFiltrado, axFiltrado) * 180.0f / PI;
  anguloLateral = atan2(azFiltrado, axFiltrado) * 180.0f / PI;
}
