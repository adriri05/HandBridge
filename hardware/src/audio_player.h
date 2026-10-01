#pragma once

// Audios pregrabados (voz TTS) embebidos en flash, sin SD ni filesystem.
// Filas = orientación (Arriba, Plana, Abajo, Lateral), columnas = dedo (Indice, Medio, Pulgar).

// Configura la salida I2S.
void iniciarAudio();

// Reproduce el WAV embebido correspondiente a (orientacion, dedo) (bloqueante hasta terminar).
void reproducirPalabra(int orientacion, int dedo);

// Texto de la palabra asociada a (orientacion, dedo), para log y BLE.
const char* palabraDe(int orientacion, int dedo);
