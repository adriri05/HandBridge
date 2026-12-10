"""Genera src/audio/wav_*.h a partir de los MP3 de audios_mp3/.

Uso, desde cualquier carpeta y con ffmpeg en el PATH:
    python hardware/scripts/generar_audios.py
"""

import shutil
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

HARDWARE = Path(__file__).resolve().parent.parent
ORIGEN = HARDWARE / "audios_mp3"
DESTINO = HARDWARE / "src" / "audio"
BYTES_POR_LINEA = 20


def nombre_c(mp3):
    """'Baño.mp3' -> 'bano': minúsculas y sin tildes ni eñes."""
    descompuesto = unicodedata.normalize("NFD", mp3.stem.lower())
    nombre = "".join(c for c in descompuesto if not unicodedata.combining(c))
    if not (nombre.isascii() and nombre.isidentifier()):
        sys.exit(f"{mp3.name}: el nombre solo puede tener letras, números y '_'.")
    return nombre


def convertir(mp3, wav):
    """WAV mono, 16 bit, 16 kHz."""
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(mp3),
         "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le", str(wav)],
        check=True,
    )
    return wav.read_bytes()


def cabecera(nombre, datos):
    simbolo = f"WAV_{nombre.upper()}"
    filas = "".join(
        "  " + "".join(f"{b}," for b in datos[i:i + BYTES_POR_LINEA]) + "\n"
        for i in range(0, len(datos), BYTES_POR_LINEA)
    )
    return (
        "#pragma once\n#include <Arduino.h>\n\n"
        f"const uint32_t {simbolo}_len = {len(datos)};\n"
        f"const uint8_t {simbolo}[] PROGMEM = {{\n{filas}}};\n"
    )


def main():
    if not shutil.which("ffmpeg"):
        sys.exit("No se encuentra ffmpeg. Instálalo y añádelo al PATH.")
    audios = sorted(ORIGEN.glob("*.mp3"))
    if not audios:
        sys.exit(f"No hay MP3 en {ORIGEN}.")

    total = 0
    with tempfile.TemporaryDirectory() as tmp:
        for mp3 in audios:
            nombre = nombre_c(mp3)
            # A fichero y no a tubería: así ffmpeg puede rellenar los tamaños de la cabecera WAV.
            datos = convertir(mp3, Path(tmp) / f"{nombre}.wav")
            destino = DESTINO / f"wav_{nombre}.h"
            destino.write_text(cabecera(nombre, datos), encoding="utf-8", newline="\n")
            total += len(datos)
            print(f"{mp3.name} -> {destino.name} ({len(datos)} bytes)")
    print(f"{len(audios)} audios, {total} bytes en flash.")


if __name__ == "__main__":
    main()
