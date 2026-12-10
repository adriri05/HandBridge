export default function WordDisplay({ lastWord }) {
  return (
    <section className="card word-display">
      <h2 className="label">Última palabra</h2>
      <p className={lastWord?.text.length > 12 ? "word long" : "word"} role="status">{lastWord ? lastWord.text : "—"}</p>
    </section>
  );
}
