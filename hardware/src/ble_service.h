#pragma once

// BLE (NimBLE): una característica NOTIFY que envía texto UTF-8 a la web.
// Protocolo (ver docs/gesture-protocol.md): "W:<palabra>" y "O:<orientacion>".
// Los UUID deben coincidir con web/frontend/src/lib/protocol.js.

void iniciarBLE();

// Envía "<tipo>:<valor>" al cliente BLE conectado (no hace nada si no hay).
void notificarBLE(char tipo, const char* valor);

// true si hay un cliente BLE conectado.
bool bleHayCliente();

// Mantiene el anuncio activo y, al conectarse un cliente nuevo, le envía la
// orientación actual (ignorada si es nullptr o vacía).
void actualizarBLE(const char* orientacionActual);
