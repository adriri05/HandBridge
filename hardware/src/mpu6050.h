#pragma once
#include <Arduino.h>

// Inicializa I2C, despierta el MPU6050, calibra y siembra el filtro EMA.
// Devuelve false si el sensor no responde.
bool iniciarMPU();

// Reintenta despertar el sensor y sembrar el filtro tras un fallo. Calibra solo
// si todavía no lo había hecho (con la mano plana y quieta). Devuelve true si
// el sensor vuelve a responder.
bool reintentarMPU();

// Lectura con offsets de calibración aplicados. Devuelve false si falla el bus
// I2C o el sensor no responde; en ese caso ax/ay/az no son válidos.
// ax: eje alineado con la gravedad con la mano plana (~16384 LSB en reposo).
// ay: eje que distingue arriba (+) / abajo (-), ~0 en reposo.
// az: eje usado para detectar Lateral (mano de canto).
bool mpuLeerAccel(int16_t &ax, int16_t &ay, int16_t &az);

// Aplica EMA a ax/ay/az y calcula el ángulo de inclinación en grados para cada eje.
// anguloVertical: 0° = mano plana; positivo = arriba, negativo = abajo (ax/ay).
// anguloLateral: 0° = mano plana; se vuelve muy negativo al girar de canto (ax/az).
void actualizarAngulosFiltrados(int16_t ax, int16_t ay, int16_t az, float &anguloVertical, float &anguloLateral);
