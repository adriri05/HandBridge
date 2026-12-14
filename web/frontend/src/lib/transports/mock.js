// Simulator transport: same interface as the BLE one, driven from the UI.
// Transport interface: { connect, disconnect, write, onMessage, onStatus }
import { CALIBRATE_COMMAND } from "../protocol.js";

// Same messages and timing as calibrarDedos() in the firmware. [ms, line]
const CALIBRATION_RUN = [
  [0, "C:extender"],
  [3000, "C:midiendo"],
  [5000, "C:flexionar"],
  [8000, "C:midiendo"],
  [10000, "R:0,1200,3300,2460,1"],
  [10000, "R:1,1150,3200,2380,1"],
  [10000, "R:2,1300,3000,2320,1"],
  [10000, "C:fin"],
];

export function createMockTransport() {
  let messageCb = () => {};
  let statusCb = () => {};
  let timers = [];

  const stopCalibration = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  return {
    name: "Simulador",
    async connect() {
      statusCb("connected");
      messageCb("B:80");
    },
    async disconnect() {
      stopCalibration();
      statusCb("disconnected");
    },
    async write(text) {
      if (text !== CALIBRATE_COMMAND) return;
      stopCalibration();
      timers = CALIBRATION_RUN.map(([ms, line]) => setTimeout(() => messageCb(line), ms));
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
