// BLE protocol between the glove (ESP32-C3) and the web app.
// Mirrors the word table in hardware/src/audio_player.cpp. See docs/gesture-protocol.md.

export const SERVICE_UUID = "b1a5e000-4f6c-4c1e-9a3b-0d7f5c2e8a11";
export const CHARACTERISTIC_UUID = "b1a5e001-4f6c-4c1e-9a3b-0d7f5c2e8a11";
export const DEVICE_NAME = "HandBridge";
export const CALIBRATE_COMMAND = "C:start";

export const ORIENTATIONS = ["Arriba", "Plana", "Abajo", "Lateral"];
export const FINGERS = ["Índice", "Corazón", "Pulgar"];

// Screen order (Pulgar, Índice, Corazón), as indexes into FINGERS.
// FINGERS and WORDS keep the glove's sensor order.
export const FINGER_ORDER = [2, 0, 1];

// Rows: orientation, columns: finger (same order as FINGERS).
export const WORDS = {
  Arriba: ["Si", "Calor", "Hola"],
  Plana: ["Vale", "Medialab", "Gracias"],
  Abajo: ["No", "Frio", "Adios"],
  Lateral: ["Beber", "Baño", "Comer"],
};

const ALL_WORDS = new Set(Object.values(WORDS).flat());
const CALIBRATION_STEPS = ["extender", "midiendo", "flexionar", "fin"];
// finger (index into FINGERS), rest, flex, threshold, 1 if the finger was calibrated
// battery level, 0 to 100
const BATTERY = /^(100|[1-9]?\d)$/;
const RESULT = /^([0-2]),(\d{1,4}),(\d{1,4}),(\d{1,4}),([01])$/;

/**
 * Parse a notification payload.
 * "W:Hola"   -> { type: "word", value: "Hola" }
 * "O:Arriba" -> { type: "orientation", value: "Arriba" }
 * "C:flexionar" -> { type: "calibration", value: "flexionar" }
 * "R:0,900,3100,2220,1" -> { type: "calibrationResult", finger: 0, rest: 900,
 *                            flex: 3100, threshold: 2220, ok: true }
 * "B:80"     -> { type: "battery", value: 80 }
 * Anything else (or unknown value) -> null.
 */
export function parseMessage(text) {
  if (typeof text !== "string") return null;
  const trimmed = text.trim();
  const sep = trimmed.indexOf(":");
  if (sep !== 1) return null;
  const tag = trimmed[0];
  const value = trimmed.slice(2);
  if (tag === "W" && ALL_WORDS.has(value)) return { type: "word", value };
  if (tag === "O" && ORIENTATIONS.includes(value)) return { type: "orientation", value };
  if (tag === "C" && CALIBRATION_STEPS.includes(value)) return { type: "calibration", value };
  if (tag === "B" && BATTERY.test(value)) return { type: "battery", value: Number(value) };
  const result = tag === "R" && RESULT.exec(value);
  if (result) {
    const [finger, rest, flex, threshold, ok] = result.slice(1).map(Number);
    return { type: "calibrationResult", finger, rest, flex, threshold, ok: ok === 1 };
  }
  return null;
}
