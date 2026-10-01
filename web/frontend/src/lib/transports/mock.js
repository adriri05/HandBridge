// Simulator transport: same interface as the BLE one, driven from the UI.
// Transport interface: { connect, disconnect, onMessage, onStatus, send? }

export function createMockTransport() {
  let messageCb = () => {};
  let statusCb = () => {};

  return {
    name: "Simulador",
    async connect() {
      statusCb("connected");
    },
    async disconnect() {
      statusCb("disconnected");
    },
    onMessage(cb) {
      messageCb = cb;
    },
    onStatus(cb) {
      statusCb = cb;
    },
    // Simulator only: push a raw protocol line as if the glove sent it.
    emit(text) {
      messageCb(text);
    },
  };
}
