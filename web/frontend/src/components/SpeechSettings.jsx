import { useEffect, useState } from "react";
import { getSpanishVoices, speechSupported } from "../lib/speech.js";

export default function SpeechSettings({ settings, updateSettings }) {
  const [voices, setVoices] = useState([]);

  useEffect(() => {
    if (!speechSupported) return;
    const load = () => setVoices(getSpanishVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, []);

  if (!speechSupported) {
    return (
      <section className="card">
        <h2 className="label">Voz</h2>
        <p className="error">Este navegador no soporta síntesis de voz.</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2 className="label">Voz</h2>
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
        <select value={settings.voiceURI} onChange={(e) => updateSettings({ voiceURI: e.target.value })}>
          <option value="">Predeterminada (es-ES)</option>
          {voices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>
          ))}
        </select>
      </label>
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
    </section>
  );
}
