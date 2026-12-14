const STATUS_LABEL = {
  disconnected: "Desconectado",
  connecting: "Conectando…",
  connected: "Conectado",
};

export default function ConnectionPanel({ mode, setMode, status, error, battery, bleSupported, connect, disconnect }) {
  const connected = status === "connected";
  const busy = status === "connecting";

  if (connected) {
    return (
      <section className="card">
        <div className="row">
          <span className={`badge badge-${status}`} role="status">{STATUS_LABEL[status]}</span>
          {battery !== null && <span className="battery">Batería {battery} %</span>}
          <button type="button" onClick={disconnect}>Desconectar</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </section>
    );
  }

  return (
    <section className="card">
      <div className="row">
        <span className={`badge badge-${status}`} role="status">{STATUS_LABEL[status]}</span>
        <div className="seg" role="group" aria-label="Modo de conexión">
          <button
            type="button"
            className={mode === "ble" ? "on" : ""}
            disabled={!bleSupported || connected || busy}
            onClick={() => setMode("ble")}
          >
            Bluetooth
          </button>
          <button
            type="button"
            className={mode === "mock" ? "on" : ""}
            disabled={connected || busy}
            onClick={() => setMode("mock")}
          >
            Simulador
          </button>
        </div>
      </div>
      <button
        type="button"
        className="primary"
        disabled={busy}
        onClick={connected ? disconnect : connect}
      >
        {connected ? "Desconectar" : mode === "ble" ? "Conectar guante" : "Iniciar simulador"}
      </button>
      {!bleSupported && (
        <p className="hint">Este navegador no soporta Web Bluetooth. Usa Chrome o Edge, o el simulador.</p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
