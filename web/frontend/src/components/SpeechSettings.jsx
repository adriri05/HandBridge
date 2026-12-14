import { useSyncExternalStore } from "react";
import {
  PIPER_VOICES, getPiperState, loadVoice, resolveVoice, subscribePiper,
} from "../lib/piper.js";

export default function SpeechSettings({ settings, updateSettings }) {
  const piper = useSyncExternalStore(subscribePiper, getPiperState);
  const voice = resolveVoice(settings.voice);

  return (
    <details className="card fold">
      <summary>Voz</summary>
      <label className="field check">
        <input
          type="checkbox"
          checked={settings.muted}
          onChange={(e) => updateSettings({ muted: e.target.checked })}
        />
        Silenciar
      </label>
      <label className="field">
        Voz
        <select
          value={voice}
          onChange={(e) => {
            updateSettings({ voice: e.target.value });
            loadVoice(e.target.value);
          }}
        >
          {PIPER_VOICES.map((v) => (
            <option key={v.id} value={v.id}>{v.label}</option>
          ))}
        </select>
      </label>
      {voice.startsWith("es_ES-sharvard") && (
        // Required by the voice's license (CC BY 3.0).
        <p className="hint">
          Voz creada con{" "}
          <a href="https://datashare.ed.ac.uk/handle/10283/574" target="_blank" rel="noreferrer">
            The Sharvard Corpus
          </a>{" "}
          de Aubanel, García Lecumberri y Cooke,{" "}
          <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">
            CC BY 3.0
          </a>
        </p>
      )}
      {piper.status === "loading" && (
        <p className="hint" role="status">
          {piper.progress === null ? "Cargando voz" : `Descargando voz: ${piper.progress} %`}.
          Mientras tanto suena la voz del navegador.
        </p>
      )}
      {piper.status === "error" && (
        <p className="error" role="alert">
          No se pudo cargar la voz. Comprueba la conexión y vuelve a intentarlo. Mientras tanto
          suena la voz del navegador.{" "}
          <button type="button" onClick={() => loadVoice(voice)}>Reintentar descarga</button>
        </p>
      )}
      <label className="field">
        Velocidad {settings.rate.toFixed(1)}×
        <input
          type="range" min="0.5" max="2" step="0.1"
          value={settings.rate}
          onChange={(e) => updateSettings({ rate: Number(e.target.value) })}
        />
      </label>
      <label className="field">
        Volumen {Math.round(settings.volume * 100)}%
        <input
          type="range" min="0" max="1" step="0.1"
          value={settings.volume}
          onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
        />
      </label>
    </details>
  );
}
