import { useGlove } from "./hooks/useGlove.js";
import { useWakeLock } from "./hooks/useWakeLock.js";
import ConnectionPanel from "./components/ConnectionPanel.jsx";
import WordDisplay from "./components/WordDisplay.jsx";
import WordGrid from "./components/WordGrid.jsx";
import SpeechSettings from "./components/SpeechSettings.jsx";
import History from "./components/History.jsx";
import Calibration from "./components/Calibration.jsx";
import WordEditor from "./components/WordEditor.jsx";

export default function App() {
  const glove = useGlove();
  const connected = glove.status === "connected";
  const simulating = glove.mode === "mock" && connected;
  const calibrating = glove.calibration.phase === "running";
  useWakeLock(connected);

  return (
    <main className="app">
      {connected ? (
        <h1 className="sr-only">HandBridge</h1>
      ) : (
        <header>
          <h1>HandBridge</h1>
          <p className="hint">Los gestos del guante, dichos en voz alta.</p>
        </header>
      )}

      <ConnectionPanel {...glove} />
      <WordDisplay lastWord={glove.lastWord} />
      <WordGrid
        words={glove.words}
        orientation={glove.orientation}
        lastWord={glove.lastWord}
        onPick={simulating && !calibrating ? (w) => glove.simulate(`W:${w}`) : undefined}
      />
      <WordEditor words={glove.words} setWord={glove.setWord} resetWords={glove.resetWords} />
      {connected && <Calibration calibration={glove.calibration} calibrate={glove.calibrate} />}
      <SpeechSettings settings={glove.settings} updateSettings={glove.updateSettings} />
      <History history={glove.history} clearHistory={glove.clearHistory} />
    </main>
  );
}
