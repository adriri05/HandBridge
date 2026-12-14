#pragma once
#include <Arduino.h>

// Definición de los pines para el ESP32-C3 Mini (según schematics/v1-0-0.png)
const int pinIndice = 1; // GPIO1
const int pinMedio = 0;  // GPIO0
const int pinPulgar = 2; // GPIO2

const int NUM_SENSORES = 3;
const int pines[NUM_SENSORES] = { pinIndice, pinMedio, pinPulgar };

// I2C para el MPU6050 (según schematics/v1-0-0.png)
const int pinSDA = 8; // GPIO8
const int pinSCL = 9; // GPIO9
const uint8_t MPU_ADDR = 0x68;

// I2S para el amplificador/altavoz (según conexiones indicadas por el usuario)
const int pinI2S_BCLK = 5; // GPIO5
const int pinI2S_LRC = 6;  // GPIO6
const int pinI2S_DIN = 7;  // GPIO7

// Batería: punto medio de un divisor 220 kΩ + 220 kΩ entre la LiPo y GND.
const int pinBateria = 3; // GPIO3
// Poner a true al montar el divisor. Sin él el pin queda al aire y el nivel no vale.
const bool BATERIA_CONECTADA = false;

// Orientaciones de la mano. Filas de la tabla de audios/palabras.
const int NUM_ORIENTACIONES = 4;
const int ORIENTACION_ARRIBA = 0;
const int ORIENTACION_PLANA = 1;
const int ORIENTACION_ABAJO = 2;
const int ORIENTACION_LATERAL = 3;
const int ORIENTACION_NINGUNA = -1;

// Intervalo entre envíos (ms)
const unsigned long INTERVALO_ENVIO = 50;
