// BLE protocol between the glove (ESP32-C3) and the web app.
// Mirrors the word table in hardware/src/audio_player.cpp. See docs/gesture-protocol.md.

export const SERVICE_UUID = "b1a5e000-4f6c-4c1e-9a3b-0d7f5c2e8a11";
export const CHARACTERISTIC_UUID = "b1a5e001-4f6c-4c1e-9a3b-0d7f5c2e8a11";
export const DEVICE_NAME = "HandBridge";

export const ORIENTATIONS = ["Arriba", "Plana", "Abajo", "Lateral"];
export const FINGERS = ["Índice", "Medio", "Pulgar"];

// Rows: orientation, columns: finger (same order as FINGERS).
export const WORDS = {
  Arriba: ["Si", "Calor", "Hola"],
  Plana: ["Vale", "Medialab", "Gracias"],
  Abajo: ["No", "Frio", "Adios"],
  Lateral: ["Beber", "Baño", "Comer"],
};

const ALL_WORDS = new Set(Object.values(WORDS).flat());

/**
 * Parse a notification payload.
 * "W:Hola"   -> { type: "word", value: "Hola" }
 * "O:Arriba" -> { type: "orientation", value: "Arriba" }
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
  return null;
}
