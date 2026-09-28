#include <Arduino.h>
#include <Wire.h>
#include <math.h>
#include <AudioOutputI2S.h>
#include <AudioFileSourcePROGMEM.h>
#include <AudioGeneratorWAV.h>
#include "audio/wav_hola.h"
#include "audio/wav_adios.h"
#include "audio/wav_si.h"

// Definición de los pines para el ESP32-C3 Mini (según schematics/v0-1-0.png)
const int pinIndice = 2; // GPIO2
const int pinMedio = 1;  // GPIO1
const int pinPulgar = 0; // GPIO0

const int NUM_SENSORES = 3;
const int pines[NUM_SENSORES] = { pinIndice, pinMedio, pinPulgar };

// I2C para el MPU6050 (según schematics/v0-1-0.png)
const int pinSDA = 8; // GPIO8
const int pinSCL = 9; // GPIO9
const uint8_t MPU_ADDR = 0x68;

// I2S para el amplificador/altavoz (según conexiones indicadas por el usuario)
const int pinI2S_BCLK = 5; // GPIO5
const int pinI2S_LRC = 6;  // GPIO6
const int pinI2S_DIN = 7;  // GPIO7

AudioOutputI2S *salidaAudio = nullptr;

// Audios pregrabados (voz TTS de Windows) embebidos en flash, sin SD ni filesystem.
// índice, medio, pulgar
const uint8_t *AUDIOS[NUM_SENSORES] = { WAV_HOLA, WAV_ADIOS, WAV_SI };
const uint32_t AUDIOS_LEN[NUM_SENSORES] = { WAV_HOLA_len, WAV_ADIOS_len, WAV_SI_len };

// Offsets de calibración del MPU6050 (calculados en setup)
int16_t axOffset = 0;
int16_t ayOffset = 0;
int16_t azOffset = 0;
const int MUESTRAS_CALIBRACION = 200;

// Filtro paso-bajo (EMA) sobre ax/ay/az para calcular ángulos de inclinación en grados
const float ALPHA_FILTRO_IMU = 0.2f; // 0-1; menor = más suave/lento
float axFiltrado = 0;
float ayFiltrado = 0;
float azFiltrado = 0;

// Intervalo entre envíos (ms)
const unsigned long INTERVALO_ENVIO = 50;
unsigned long ultimoEnvio = 0;

// Umbrales de clasificación en grados
const float UMBRAL_VERTICAL_GRADOS = 10.0f;  // Plana: [-10,10]; Arriba >= 10; Abajo <= -10
const float UMBRAL_LATERAL_GRADOS = -35.0f;  // Lateral (prioritario) si anguloLateral > -40

// Publicación de los ángulos filtrados por Serial cada INTERVALO_PUBLICACION_GRADOS ms
const unsigned long INTERVALO_PUBLICACION_GRADOS = 500; // ms
unsigned long ultimaPublicacionGrados = 0;

// Última palabra de orientación publicada (para evitar spam en Serial)
const char* ultimaPalabraOrientacion = "";

// Estabilización: solo publica si la orientación candidata se mantiene
// TIEMPO_ESTABLE_ORIENTACION ms seguidos, para ignorar movimientos transitorios.
const unsigned long TIEMPO_ESTABLE_ORIENTACION = 1000; // ms
// Plana usa un tiempo de estabilización más largo: al cruzar rápido de Arriba a
// Abajo (o viceversa) se pasa por el rango Plana; con un umbral mayor ese tránsito
// no llega a publicarse como Plana.
const unsigned long TIEMPO_ESTABLE_PLANA = 1800; // ms
const char* PALABRA_PLANA = "Plana";
const char* candidataOrientacion = "";
unsigned long tiempoInicioCandidataOrientacion = 0;

// Detección de palabras por flexión de dedos
const int UMBRAL_FLEX = 4000;
const unsigned long TIEMPO_MANTENER = 1000; // ms
const char* PALABRAS[NUM_SENSORES] = { "Hola", "Adios", "Si" }; // índice, medio, pulgar (solo para log por Serial)

unsigned long tiempoInicioSobreUmbral[NUM_SENSORES] = {0, 0, 0};
bool publicado[NUM_SENSORES] = {false, false, false};
int dedoActivo = -1; // índice del dedo con el turno; -1 = ninguno

void mpuEscribirRegistro(uint8_t reg, uint8_t valor) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(reg);
  Wire.write(valor);
  Wire.endTransmission();
}

// ax: eje alineado con la gravedad con la mano plana (~16384 LSB en reposo).
// ay: eje que distingue arriba (+) / abajo (-), ~0 en reposo.
// az: DIAGNÓSTICO - reactivado para identificar qué eje/combinación detecta Lateral.
// Lectura cruda, sin aplicar offsets de calibración
void mpuLeerAccelCrudo(int16_t &ax, int16_t &ay, int16_t &az) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B); // ACCEL_XOUT_H
  Wire.endTransmission(false);
  Wire.requestFrom((int)MPU_ADDR, 6, true);

  ax = (Wire.read() << 8) | Wire.read();
  ay = (Wire.read() << 8) | Wire.read();
  az = (Wire.read() << 8) | Wire.read();
}

// Lectura con offsets de calibración aplicados
void mpuLeerAccel(int16_t &ax, int16_t &ay, int16_t &az) {
  mpuLeerAccelCrudo(ax, ay, az);
  ax -= axOffset;
  ay -= ayOffset;
  az -= azOffset;
}

// Aplica EMA a ax/ay/az y calcula el ángulo de inclinación en grados para cada eje.
// anguloVertical: 0° = mano plana; positivo = arriba, negativo = abajo (ax/ay, ya verificado).
// anguloLateral: 0° = mano plana; signo/eje aún por verificar con datos (ax/az, candidato).
void actualizarAngulosFiltrados(int16_t ax, int16_t ay, int16_t az, float &anguloVertical, float &anguloLateral) {
  axFiltrado += ALPHA_FILTRO_IMU * (ax - axFiltrado);
  ayFiltrado += ALPHA_FILTRO_IMU * (ay - ayFiltrado);
  azFiltrado += ALPHA_FILTRO_IMU * (az - azFiltrado);
  anguloVertical = atan2(ayFiltrado, axFiltrado) * 180.0f / PI;
  anguloLateral = atan2(azFiltrado, axFiltrado) * 180.0f / PI;
}

// Promedia MUESTRAS_CALIBRACION lecturas en reposo y calcula offsets.
// Asume el sensor apoyado plano (X alineado con la gravedad, ~1g = 16384 LSB;
// este es el primer estado/referencia: mano plana => ángulo filtrado ≈ 0°).
void calibrarMPU() {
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

// Reproduce el WAV embebido correspondiente al dedo i (bloqueante hasta terminar).
void reproducirPalabra(int i) {
  AudioFileSourcePROGMEM fuente(AUDIOS[i], AUDIOS_LEN[i]);
  AudioGeneratorWAV generador;
  generador.begin(&fuente, salidaAudio);
  while (generador.isRunning()) {
    if (!generador.loop()) generador.stop();
  }
}

// Detecta si algún dedo se mantiene sobre UMBRAL_FLEX durante TIEMPO_MANTENER
// e imprime/reproduce su palabra asociada. Solo un dedo puede tener el turno a la vez.
void procesarDedos(int valores[]) {
  unsigned long ahora = millis();
  for (int i = 0; i < NUM_SENSORES; i++) {
    if (valores[i] >= UMBRAL_FLEX) {
      if (dedoActivo == -1 || dedoActivo == i) {
        dedoActivo = i;
        if (tiempoInicioSobreUmbral[i] == 0) {
          tiempoInicioSobreUmbral[i] = ahora;
        } else if (!publicado[i] && (ahora - tiempoInicioSobreUmbral[i] >= TIEMPO_MANTENER)) {
          Serial.println(PALABRAS[i]);
          reproducirPalabra(i);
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

void setup() {
  Serial.begin(115200);

  for (int i = 0; i < NUM_SENSORES; i++) {
    pinMode(pines[i], INPUT);
  }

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

  // dma_buf_count subido de 8 (default) a 32: más margen contra underruns de DMA.
  salidaAudio = new AudioOutputI2S(0, AudioOutputI2S::EXTERNAL_I2S, 32);
  salidaAudio->SetPinout(pinI2S_BCLK, pinI2S_LRC, pinI2S_DIN);
  salidaAudio->SetGain(2.0); // máximo permitido; por encima se clampea igual a 4.0
}

void loop() {
  unsigned long ahora = millis();
  if (ahora - ultimoEnvio < INTERVALO_ENVIO) return;
  ultimoEnvio = ahora;

  int valores[NUM_SENSORES];
  for (int i = 0; i < NUM_SENSORES; i++) {
    valores[i] = analogRead(pines[i]);
  }

  int16_t ax, ay, az;
  mpuLeerAccel(ax, ay, az);
  float anguloVertical, anguloLateral;
  actualizarAngulosFiltrados(ax, ay, az, anguloVertical, anguloLateral);

  const char* palabraOrientacion;
  if (anguloLateral < UMBRAL_LATERAL_GRADOS) {
    palabraOrientacion = "Lateral";
  } else if (anguloVertical >= UMBRAL_VERTICAL_GRADOS) {
    palabraOrientacion = "Arriba";
  } else if (anguloVertical <= -UMBRAL_VERTICAL_GRADOS) {
    palabraOrientacion = "Abajo";
  } else {
    palabraOrientacion = PALABRA_PLANA;
  }

  if (palabraOrientacion != candidataOrientacion) {
    candidataOrientacion = palabraOrientacion;
    tiempoInicioCandidataOrientacion = ahora;
  } else if (palabraOrientacion != ultimaPalabraOrientacion) {
    unsigned long tiempoEstableRequerido =
        (palabraOrientacion == PALABRA_PLANA) ? TIEMPO_ESTABLE_PLANA : TIEMPO_ESTABLE_ORIENTACION;
    if (ahora - tiempoInicioCandidataOrientacion >= tiempoEstableRequerido) {
      Serial.println(palabraOrientacion);
      ultimaPalabraOrientacion = palabraOrientacion;
    }
  }

  delay(500);

  procesarDedos(valores);
}
