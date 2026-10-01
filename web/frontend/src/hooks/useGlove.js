import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseMessage } from "../lib/protocol.js";
import { createBleTransport, bleSupported } from "../lib/transports/ble.js";
import { createMockTransport } from "../lib/transports/mock.js";
import { speak, cancelSpeech, unlockSpeech } from "../lib/speech.js";

const SETTINGS_KEY = "handbridge.speech";
const DEFAULT_SETTINGS = { muted: false, voiceURI: "", rate: 1, volume: 1 };
const HISTORY_MAX = 20;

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
  const [lastWord, setLastWord] = useState(null);
  const [history, setHistory] = useState([]);
  const [settings, setSettings] = useState(loadSettings);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const mock = useMemo(() => createMockTransport(), []);
  const transport = useMemo(() => (mode === "ble" ? createBleTransport() : mock), [mode, mock]);

  useEffect(() => {
    transport.onStatus(setStatus);
    transport.onMessage((text) => {
      const msg = parseMessage(text);
      if (!msg) return;
      if (msg.type === "orientation") {
        setOrientation(msg.value);
      } else {
        setLastWord({ word: msg.value, at: Date.now() });
        setHistory((h) => [{ word: msg.value, at: Date.now() }, ...h].slice(0, HISTORY_MAX));
        speak(msg.value, settingsRef.current);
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

  const connect = useCallback(async () => {
    setError("");
    unlockSpeech();
    try {
      await transport.connect();
    } catch (err) {
      setError(err.message || String(err));
    }
  }, [transport]);

  const disconnect = useCallback(() => transport.disconnect(), [transport]);

  // Simulator only.
  const simulate = useCallback((line) => mock.emit(line), [mock]);

  const updateSettings = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), []);

  return {
    mode, setMode, status, error, orientation, lastWord, history,
    settings, updateSettings, connect, disconnect, simulate,
    bleSupported,
  };
}
