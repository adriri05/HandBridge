export default function WordDisplay({ lastWord }) {
  return (
    <section className="card word-display">
      <h2 className="label">Última palabra</h2>
      <p className="word" role="status">{lastWord ? lastWord.word : "—"}</p>
    </section>
  );
}
