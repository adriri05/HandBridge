#pragma once

// Nivel de la LiPo, leído con un divisor de tensión (ver hardware/README.md).

// Cada pocos segundos mide la batería, la imprime por Serial y la envía por BLE
// ("B:<porcentaje>"). No hace nada si BATERIA_CONECTADA es false en config.h.
void actualizarBateria(unsigned long ahora);
