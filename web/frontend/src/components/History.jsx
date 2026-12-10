export default function History({ history, clearHistory }) {
  return (
    <details className="card fold">
      <summary>Historial</summary>
      <div className="fold-body">
        {history.length === 0 ? (
          <p className="hint">Aún no hay palabras.</p>
        ) : (
          <>
            <button type="button" onClick={clearHistory}>Borrar historial</button>
            <ol className="history">
              {history.map((h) => (
                <li key={h.at}>
                  <span>{h.text ?? h.word}</span>
                  <time dateTime={new Date(h.at).toISOString()}>{new Date(h.at).toLocaleTimeString()}</time>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </details>
  );
}
