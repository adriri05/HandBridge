import { FINGERS, FINGER_ORDER } from "../lib/protocol.js";

const STEPS = {
  extender: "Extiende los tres dedos",
  flexionar: "Flexiona los tres dedos al máximo",
};

export default function Calibration({ calibration, calibrate }) {
  const { phase, step, measuring, results, error } = calibration;
  const running = phase === "running";

  return (
    <details className="card fold">
      <summary>Calibración de los dedos</summary>
      <div className="fold-body">
        {running && (
          <>
            <div role="status">
              <p className="step">{STEPS[step] ?? "Esperando al guante…"}</p>
              {step && <p className="hint">{measuring ? "Midiendo, no muevas la mano" : "Prepara la mano"}</p>}
            </div>
            <p className="hint">El guante no dice palabras mientras calibra.</p>
          </>
        )}
        {phase === "error" && <p className="error" role="alert">{error}</p>}
        {results.length > 0 && (
          <table className="grid results">
            <caption className="sr-only">Resultado de la calibración</caption>
            <thead>
              <tr>
                <th scope="col">Dedo</th>
                <th scope="col">Reposo</th>
                <th scope="col">Flexión</th>
                <th scope="col">Umbral</th>
              </tr>
            </thead>
            <tbody>
              {[...results].sort((a, b) => FINGER_ORDER.indexOf(a.finger) - FINGER_ORDER.indexOf(b.finger)).map((r) => (
                <tr key={r.finger}>
                  <th scope="row">{FINGERS[r.finger]}</th>
                  <td>{r.rest}</td>
                  <td>{r.flex}</td>
                  <td>{r.ok ? r.threshold : `${r.threshold} (sin cambios)`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {results.some((r) => !r.ok) && (
          <p className="error">
            Rango insuficiente en algún dedo, conserva su umbral anterior. Vuelve a calibrar flexionando más.
          </p>
        )}
        {!running && (
          <button type="button" className="primary" onClick={calibrate}>Calibrar dedos</button>
        )}
      </div>
    </details>
  );
}
