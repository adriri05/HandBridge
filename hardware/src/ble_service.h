#pragma once

// BLE (NimBLE): una característica NOTIFY + WRITE con texto UTF-8.
// Protocolo (ver docs/gesture-protocol.md): envía "W:<palabra>", "O:<orientacion>",
// "C:<paso>", "R:<resultado>" y "B:<porcentaje>"; recibe "C:start".
// Los UUID deben coincidir con web/frontend/src/lib/protocol.js.

void iniciarBLE();

// Envía "<tipo>:<valor>" al cliente BLE conectado (no hace nada si no hay).
void notificarBLE(char tipo, const char* valor);

// true si hay un cliente BLE conectado.
bool bleHayCliente();

// true una vez por cada petición de calibración recibida desde el cliente.
bool bleHayPeticionCalibracion();

// Olvida las peticiones llegadas mientras se calibraba.
void bleDescartarPeticionCalibracion();

// Mantiene el anuncio activo y, al conectarse un cliente nuevo, le envía la
// orientación actual (ignorada si es nullptr o vacía).
void actualizarBLE(const char* orientacionActual);
