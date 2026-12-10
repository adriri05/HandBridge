export default function History({ history, clearHistory }) {
  return (
    <section className="card">
      <div className="row">
        <h2 className="label">Historial</h2>
        {history.length > 0 && (
          <button type="button" onClick={clearHistory}>Borrar historial</button>
        )}
      </div>
      {history.length === 0 ? (
        <p className="hint">Aún no hay palabras.</p>
      ) : (
        <ol className="history">
          {history.map((h) => (
            <li key={h.at}>
              <span>{h.text ?? h.word}</span>
              <time dateTime={new Date(h.at).toISOString()}>{new Date(h.at).toLocaleTimeString()}</time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
