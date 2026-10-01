export default function WordDisplay({ lastWord }) {
  return (
    <section className="card word-display" aria-live="polite" aria-atomic="true">
      <h2 className="label">Última palabra</h2>
      <p className="word">{lastWord ? lastWord.word : "—"}</p>
    </section>
  );
}
