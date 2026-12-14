// Speaks with the Piper voice; the browser's speech synthesis covers the time
// while that voice is downloading, or if it cannot load.
import { loadVoice, resolveVoice, synthesize } from "./piper.js";

const REPEAT_WINDOW_MS = 1000;
// 0 samples of 16-bit mono WAV.
const SILENCE =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQAAAAA=";

const browserSpeech = typeof window !== "undefined" && "speechSynthesis" in window;
// One element for every word: browsers allow it to play after it was started by a gesture.
const player = typeof Audio !== "undefined" ? new Audio() : null;

let lastWord = "";
let lastTime = 0;
let latest = 0; // a newer word, or a cancel, discards audio still being generated

// Browsers require a user gesture before playing sound; call this from a click handler.
export function unlockSpeech() {
  if (browserSpeech) window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
  if (player) {
    player.src = SILENCE;
    player.play().catch(() => {});
  }
}

export function cancelSpeech() {
  latest++;
  player?.pause();
  if (browserSpeech) window.speechSynthesis.cancel();
}

function speakWithBrowser(word, { rate = 1, volume = 1 }) {
  if (!browserSpeech) return;
  const u = new SpeechSynthesisUtterance(word);
  u.lang = "es-ES";
  u.rate = rate;
  u.volume = volume;
  window.speechSynthesis.speak(u);
}

async function play(clip, word, settings, turn) {
  try {
    const blob = await clip;
    if (turn !== latest) return;
    if (player.src.startsWith("blob:")) URL.revokeObjectURL(player.src);
    player.src = URL.createObjectURL(blob);
    player.playbackRate = settings.rate ?? 1; // loading a new src resets it
    player.volume = settings.volume ?? 1;
    await player.play();
  } catch (err) {
    console.error(err);
    if (turn === latest) speakWithBrowser(word, settings);
  }
}

/**
 * Speak a word. Cuts off any ongoing one and ignores the same word repeated
 * within REPEAT_WINDOW_MS.
 * settings: { muted, voice, rate, volume }
 */
export function speak(word, settings = {}) {
  if (settings.muted) return;
  const now = Date.now();
  if (word === lastWord && now - lastTime < REPEAT_WINDOW_MS) return;
  lastWord = word;
  lastTime = now;

  cancelSpeech();
  loadVoice(resolveVoice(settings.voice));
  const clip = player && synthesize(word);
  if (clip) play(clip, word, settings, latest);
  else speakWithBrowser(word, settings);
}
