import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from "react";
import { parseMessage, CALIBRATE_COMMAND, WORDS } from "../lib/protocol.js";
import { calibrationReducer, IDLE, TIMEOUT_MS } from "../lib/calibration.js";
import { sanitizeWords, textFor } from "../lib/words.js";
import { createBleTransport, bleSupported } from "../lib/transports/ble.js";
import { createMockTransport } from "../lib/transports/mock.js";
import { speak, cancelSpeech, unlockSpeech } from "../lib/speech.js";
import {
  getPiperState, loadVoice, prepare, resolveVoice, subscribePiper,
} from "../lib/piper.js";

const SETTINGS_KEY = "handbridge.speech";
const DEFAULT_SETTINGS = { muted: false, voice: "", rate: 1, volume: 1 };
const HISTORY_KEY = "handbridge.history";
const HISTORY_MAX = 20;
const WORDS_KEY = "handbridge.words";

function loadWords() {
  try {
    return sanitizeWords(JSON.parse(localStorage.getItem(WORDS_KEY) || "{}"));
  } catch {
    return {};
  }
}

function loadHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((h) => h && typeof h.word === "string" && Number.isFinite(h.at))
      .slice(0, HISTORY_MAX);
  } catch {
    return [];
  }
}

function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/**
 * Glue between a transport (BLE or simulator), the protocol parser and TTS.
 * mode: "ble" | "mock"
 */
export function useGlove() {
  const [mode, setMode] = useState(bleSupported ? "ble" : "mock");
  const [status, setStatus] = useState("disconnected"); // disconnected | connecting | connected
  const [error, setError] = useState("");
  const [orientation, setOrientation] = useState(null);
  const [battery, setBattery] = useState(null); // percent, null until the glove reports it
  const [lastWord, setLastWord] = useState(null);
  const [history, setHistory] = useState(loadHistory);
  const [settings, setSettings] = useState(loadSettings);

  const [words, setWords] = useState(loadWords);
  const [calibration, dispatchCalibration] = useReducer(calibrationReducer, IDLE);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const wordsRef = useRef(words);
  wordsRef.current = words;

  // Once the voice is ready, generate the 12 words so gestures are spoken at once.
  const piper = useSyncExternalStore(subscribePiper, getPiperState);
  useEffect(() => {
    if (piper.status !== "ready") return;
    prepare(Object.values(WORDS).flat().map((w) => textFor(w, words)));
  }, [piper.status, piper.voiceId, words]);

  const mock = useMemo(() => createMockTransport(), []);
  const transport = useMemo(() => (mode === "ble" ? createBleTransport() : mock), [mode, mock]);

  useEffect(() => {
    transport.onStatus((next) => {
      setStatus(next);
      if (next !== "connected") {
        dispatchCalibration({ type: "reset" });
        setBattery(null);
      }
    });
    transport.onMessage((text) => {
      const msg = parseMessage(text);
      if (!msg) return;
      if (msg.type === "orientation") {
        setOrientation(msg.value);
      } else if (msg.type === "battery") {
        setBattery(msg.value);
      } else if (msg.type === "word") {
        // `text` is what was said then; editing a word later does not rewrite it.
        const entry = { word: msg.value, text: textFor(msg.value, wordsRef.current), at: Date.now() };
        setLastWord(entry);
        setHistory((h) => [entry, ...h].slice(0, HISTORY_MAX));
        speak(entry.text, settingsRef.current);
      } else {
        dispatchCalibration(msg);
      }
    });
    return () => {
      transport.disconnect();
      cancelSpeech();
    };
  }, [transport]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* storage unavailable: ignore */
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      /* storage unavailable: ignore */
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(WORDS_KEY, JSON.stringify(words));
    } catch {
      /* storage unavailable: ignore */
    }
  }, [words]);

  const setWord = useCallback(
    (word, text) => setWords((w) => sanitizeWords({ ...w, [word]: text })),
    []
  );
  const resetWords = useCallback(() => setWords({}), []);

  const clearHistory = useCallback(() => setHistory([]), []);

  const connect = useCallback(async () => {
    setError("");
    unlockSpeech();
    loadVoice(resolveVoice(settingsRef.current.voice));
    try {
      await transport.connect();
    } catch (err) {
      setError(err.message || String(err));
    }
  }, [transport]);

  const disconnect = useCallback(() => transport.disconnect(), [transport]);

  const calibrate = useCallback(async () => {
    dispatchCalibration({ type: "request" });
    try {
      await transport.write(CALIBRATE_COMMAND);
    } catch (err) {
      dispatchCalibration({ type: "fail", error: err.message || String(err) });
    }
  }, [transport]);

  // Every message from the glove changes `calibration`, which restarts the timer.
  useEffect(() => {
    if (calibration.phase !== "running") return;
    const timer = setTimeout(
      () => dispatchCalibration({
        type: "fail",
        error: "El guante dejó de responder. Vuelve a calibrar.",
      }),
      TIMEOUT_MS
    );
    return () => clearTimeout(timer);
  }, [calibration]);

  // Simulator only.
  const simulate = useCallback((line) => mock.emit(line), [mock]);

  const updateSettings = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), []);

  return {
    mode, setMode, status, error, battery, orientation, lastWord, history, clearHistory,
    settings, updateSettings, connect, disconnect, simulate,
    calibration, calibrate,
    words, setWord, resetWords,
    bleSupported,
  };
}
