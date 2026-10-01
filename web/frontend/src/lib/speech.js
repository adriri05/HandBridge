// Thin wrapper over the Web Speech API (speechSynthesis).

const REPEAT_WINDOW_MS = 1000;

export const speechSupported = typeof window !== "undefined" && "speechSynthesis" in window;

let lastWord = "";
let lastTime = 0;

export function getSpanishVoices() {
  if (!speechSupported) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("es"));
}

// Browsers require a user gesture before speaking; call this from a click handler.
export function unlockSpeech() {
  if (!speechSupported) return;
  const u = new SpeechSynthesisUtterance("");
  window.speechSynthesis.speak(u);
}

export function cancelSpeech() {
  if (speechSupported) window.speechSynthesis.cancel();
}

/**
 * Speak a word. Cancels any ongoing utterance and ignores the same word
 * repeated within REPEAT_WINDOW_MS.
 * settings: { muted, voiceURI, rate, volume }
 */
export function speak(word, settings = {}) {
  if (!speechSupported || settings.muted) return;
  const now = Date.now();
  if (word === lastWord && now - lastTime < REPEAT_WINDOW_MS) return;
  lastWord = word;
  lastTime = now;

  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(word);
  u.lang = "es-ES";
  u.rate = settings.rate ?? 1;
  u.volume = settings.volume ?? 1;
  const voice = getSpanishVoices().find((v) => v.voiceURI === settings.voiceURI);
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  }
  synth.speak(u);
}
