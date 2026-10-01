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

static void mpuEscribirRegistro(uint8_t reg, uint8_t valor) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(reg);
  Wire.write(valor);
  Wire.endTransmission();
}

// Lectura cruda, sin aplicar offsets de calibración
static void mpuLeerAccelCrudo(int16_t &ax, int16_t &ay, int16_t &az) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B); // ACCEL_XOUT_H
  Wire.endTransmission(false);
  Wire.requestFrom((int)MPU_ADDR, 6, true);

  ax = (Wire.read() << 8) | Wire.read();
  ay = (Wire.read() << 8) | Wire.read();
  az = (Wire.read() << 8) | Wire.read();
}

// Promedia MUESTRAS_CALIBRACION lecturas en reposo y calcula offsets.
// Asume el sensor apoyado plano (X alineado con la gravedad, ~1g = 16384 LSB;
// este es el primer estado/referencia: mano plana => ángulo filtrado ≈ 0°).
static void calibrarMPU() {
  long sumAx = 0, sumAy = 0, sumAz = 0;

  for (int i = 0; i < MUESTRAS_CALIBRACION; i++) {
    int16_t ax, ay, az;
    mpuLeerAccelCrudo(ax, ay, az);
    sumAx += ax;
    sumAy += ay;
    sumAz += az;
    delay(3);
  }

  axOffset = (sumAx / MUESTRAS_CALIBRACION) - 16384;
  ayOffset = sumAy / MUESTRAS_CALIBRACION;
  azOffset = sumAz / MUESTRAS_CALIBRACION;
}

void mpuLeerAccel(int16_t &ax, int16_t &ay, int16_t &az) {
  mpuLeerAccelCrudo(ax, ay, az);
  ax -= axOffset;
  ay -= ayOffset;
  az -= azOffset;
}

void iniciarMPU() {
  Wire.begin(pinSDA, pinSCL);
  mpuEscribirRegistro(0x6B, 0x00); // PWR_MGMT_1: despierta el MPU6050

  delay(100); // margen tras despertar antes de calibrar
  calibrarMPU();

  // Siembra el filtro EMA con una lectura real, evita transitorio de arranque desde 0
  int16_t axInicial, ayInicial, azInicial;
  mpuLeerAccel(axInicial, ayInicial, azInicial);
  axFiltrado = axInicial;
  ayFiltrado = ayInicial;
  azFiltrado = azInicial;
}

void actualizarAngulosFiltrados(int16_t ax, int16_t ay, int16_t az, float &anguloVertical, float &anguloLateral) {
  axFiltrado += ALPHA_FILTRO_IMU * (ax - axFiltrado);
  ayFiltrado += ALPHA_FILTRO_IMU * (ay - ayFiltrado);
  azFiltrado += ALPHA_FILTRO_IMU * (az - azFiltrado);
  anguloVertical = atan2(ayFiltrado, axFiltrado) * 180.0f / PI;
  anguloLateral = atan2(azFiltrado, axFiltrado) * 180.0f / PI;
}
