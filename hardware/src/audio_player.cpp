#include "audio_player.h"
#include <Arduino.h>
#include <AudioOutputI2S.h>
#include <AudioFileSourcePROGMEM.h>
#include <AudioGeneratorWAV.h>
#include "config.h"
#include "audio/wav_hola.h"
#include "audio/wav_adios.h"
#include "audio/wav_si.h"
#include "audio/wav_no.h"
#include "audio/wav_comer.h"
#include "audio/wav_beber.h"
#include "audio/wav_bano.h"
#include "audio/wav_gracias.h"
#include "audio/wav_vale.h"
#include "audio/wav_calor.h"
#include "audio/wav_frio.h"
#include "audio/wav_medialab.h"

static AudioOutputI2S *salidaAudio = nullptr;
// Fuente y generador persistentes: la reproducción avanza a pasos desde actualizarAudio().
static AudioFileSourcePROGMEM fuenteAudio;
static AudioGeneratorWAV generadorAudio;

static const uint8_t *AUDIOS[NUM_ORIENTACIONES][NUM_SENSORES] = {
  /* Arriba  */ { WAV_SI,   WAV_CALOR,    WAV_HOLA  },
  /* Plana   */ { WAV_VALE, WAV_MEDIALAB, WAV_GRACIAS },
  /* Abajo   */ { WAV_NO,   WAV_FRIO,     WAV_ADIOS },
  /* Lateral */ { WAV_BEBER, WAV_BANO,    WAV_COMER },
};
static const uint32_t AUDIOS_LEN[NUM_ORIENTACIONES][NUM_SENSORES] = {
  /* Arriba  */ { WAV_SI_len,   WAV_CALOR_len,    WAV_HOLA_len  },
  /* Plana   */ { WAV_VALE_len, WAV_MEDIALAB_len, WAV_GRACIAS_len },
  /* Abajo   */ { WAV_NO_len,   WAV_FRIO_len,     WAV_ADIOS_len },
  /* Lateral */ { WAV_BEBER_len, WAV_BANO_len,    WAV_COMER_len },
};
// Mismo esquema en texto
static const char* PALABRAS[NUM_ORIENTACIONES][NUM_SENSORES] = {
  /* Arriba  */ { "Si",    "Calor",    "Hola"    },
  /* Plana   */ { "Vale",  "Medialab", "Gracias" },
  /* Abajo   */ { "No",    "Frio",     "Adios"   },
  /* Lateral */ { "Beber", "Baño",     "Comer"   },
};

void iniciarAudio() {
  // dma_buf_count subido de 8 (default) a 32: más margen contra underruns de DMA.
  salidaAudio = new AudioOutputI2S(0, AudioOutputI2S::EXTERNAL_I2S, 32);
  salidaAudio->SetPinout(pinI2S_BCLK, pinI2S_LRC, pinI2S_DIN);
  // 2.0 cortaba las palabras con batería: los picos de corriente hundían la entrada del MT3608.
  salidaAudio->SetGain(1.2);
}

void reproducirPalabra(int orientacion, int dedo) {
  // Si aún suena otra palabra, la nueva la sustituye.
  if (generadorAudio.isRunning()) generadorAudio.stop();
  fuenteAudio.open(AUDIOS[orientacion][dedo], AUDIOS_LEN[orientacion][dedo]);
  generadorAudio.begin(&fuenteAudio, salidaAudio);
}

void actualizarAudio() {
  if (generadorAudio.isRunning() && !generadorAudio.loop()) generadorAudio.stop();
}

bool audioSonando() {
  return generadorAudio.isRunning();
}

const char* palabraDe(int orientacion, int dedo) {
  return PALABRAS[orientacion][dedo];
}
