import { ORIENTATIONS, FINGERS, FINGER_ORDER, WORDS } from "../lib/protocol.js";
import { textFor } from "../lib/words.js";

// Orientation x finger table. Highlights current orientation row and last word.
// In simulator mode cells are buttons that fire the word.
export default function WordGrid({ words, orientation, lastWord, onPick }) {
  return (
    <section className="card">
      <h2 className="label">Palabras</h2>
      <table className="grid">
        <thead>
          <tr>
            <th scope="col">Mano</th>
            {FINGER_ORDER.map((i) => (
              <th key={i} scope="col">{FINGERS[i]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ORIENTATIONS.map((o) => (
            <tr key={o} className={o === orientation ? "active-row" : ""} aria-current={o === orientation ? "true" : undefined}>
              <th scope="row">{o}</th>
              {FINGER_ORDER.map((i) => {
                const w = WORDS[o][i];
                const active = lastWord?.word === w;
                return (
                  <td key={w} className={active ? "active-cell" : ""} aria-current={active ? "true" : undefined}>
                    {onPick ? (
                      <button type="button" className="cell-btn" onClick={() => onPick(w)}>{textFor(w, words)}</button>
                    ) : (
                      textFor(w, words)
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
