// User-defined text for the glove's words. The glove keeps sending its own word,
// which identifies the cell; only what the web shows and says changes.
import { WORDS } from "./protocol.js";

export const MAX_LENGTH = 40;

const ALL_WORDS = new Set(Object.values(WORDS).flat());

/** Keeps only known words with a string value, from whatever was stored. */
export function sanitizeWords(raw) {
  if (!raw || typeof raw !== "object") return {};
  return Object.fromEntries(
    Object.entries(raw)
      .filter(([word, text]) => ALL_WORDS.has(word) && typeof text === "string" && text !== "")
      .map(([word, text]) => [word, text.slice(0, MAX_LENGTH)])
  );
}

/** Text to show and say for a glove word. A blank custom text means the original. */
export function textFor(word, custom) {
  return custom[word]?.trim() || word;
}
