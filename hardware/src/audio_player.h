#pragma once

// Audios pregrabados (voz TTS) embebidos en flash, sin SD ni filesystem.
// Filas = orientación (Arriba, Plana, Abajo, Lateral), columnas = dedo (Indice, Medio, Pulgar).

// Configura la salida I2S.
void iniciarAudio();

// Empieza a reproducir el WAV embebido correspondiente a (orientacion, dedo) y
// vuelve enseguida. Si ya suena otra palabra, la sustituye.
void reproducirPalabra(int orientacion, int dedo);

// Alimenta el buffer de audio. Hay que llamarla en cada iteración de loop(), sin
// esperas largas entre llamadas, o la reproducción se corta.
void actualizarAudio();

// true mientras suena una palabra.
bool audioSonando();

// Texto de la palabra asociada a (orientacion, dedo), para log y BLE.
const char* palabraDe(int orientacion, int dedo);
