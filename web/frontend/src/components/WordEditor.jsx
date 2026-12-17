import { ORIENTATIONS, FINGERS, FINGER_ORDER, WORDS } from "../lib/protocol.js";
import { MAX_LENGTH } from "../lib/words.js";

export default function WordEditor({ words, setWord, resetWords }) {
  return (
    <details className="card fold">
      <summary>Cambiar palabras</summary>
      <div className="fold-body">
        <p className="hint">Un campo vacío usa la palabra original. El altavoz del guante no cambia.</p>
        {ORIENTATIONS.map((o) => (
          <fieldset key={o} className="words">
            <legend>Mano: {o.toLowerCase()}</legend>
            {FINGER_ORDER.map((i) => [i, WORDS[o][i]]).map(([i, w]) => (
              <label key={w} className="field">
                {FINGERS[i]}
                <input
                  type="text"
                  value={words[w] ?? ""}
                  placeholder={w}
                  maxLength={MAX_LENGTH}
                  onChange={(e) => setWord(w, e.target.value)}
                />
              </label>
            ))}
          </fieldset>
        ))}
        {Object.keys(words).length > 0 && (
          <button type="button" onClick={resetWords}>Restaurar originales</button>
        )}
      </div>
    </details>
  );
}
