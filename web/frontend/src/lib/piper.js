// Piper TTS running in the browser, so every device gets the same voices.
// The model is downloaded once and kept by the library in the origin's private
// file system; the runtime files it loads from CDNs are cached by sw.js.

// model and speaker default to the id and 0. Sharvard is one file with two speakers.
const SHARVARD = "es_ES-sharvard-medium";

export const PIPER_VOICES = [
  { id: "es_ES-davefx-medium", label: "Davefx (España)" },
  { id: "es_MX-claude-high", label: "Claude (México)" },
  { id: "es_MX-ald-medium", label: "Ald (México)" },
  { id: SHARVARD, label: "Sharvard hombre (España)" },
  { id: `${SHARVARD}#1`, model: SHARVARD, speaker: 1, label: "Sharvard mujer (España)" },
];

/** The stored voice if it is still offered, otherwise the first one. */
export function resolveVoice(id) {
  return PIPER_VOICES.some((v) => v.id === id) ? id : PIPER_VOICES[0].id;
}

// status: idle | loading | ready | error. progress: 0-100 while downloading.
let state = { status: "idle", voiceId: "", progress: null };
const listeners = new Set();

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const getPiperState = () => state;

export function subscribePiper(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

let session = null;
const clips = new Map(); // text -> Promise<Blob>, for the loaded voice
let queue = Promise.resolve(); // one library call at a time
let wanted = "";

let speaker = 0; // of the voice being loaded
let patched = false;

// The library always asks for speaker 0, so replace the id in what it sends to
// the model. Each session keeps the speaker it was created with.
async function allowSpeakers() {
  if (patched) return;
  const module = await import("onnxruntime-web/wasm");
  const ort = module.default || module;
  const create = ort.InferenceSession.create.bind(ort.InferenceSession);
  ort.InferenceSession.create = async (...args) => {
    const id = speaker;
    const model = await create(...args);
    const run = model.run.bind(model);
    model.run = (feeds, ...rest) =>
      run(id && feeds.sid ? { ...feeds, sid: new ort.Tensor("int64", [id]) } : feeds, ...rest);
    return model;
  };
  patched = true;
}

function enqueue(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}

/** Downloads (first time) and loads a voice. Safe to call repeatedly. */
export function loadVoice(voiceId) {
  if (wanted === voiceId && state.status !== "error") return queue;
  wanted = voiceId;
  setState({ status: "loading", voiceId, progress: null });
  return enqueue(async () => {
    if (wanted !== voiceId) return;
    session = null;
    clips.clear();
    const voice = PIPER_VOICES.find((v) => v.id === voiceId);
    const model = voice.model ?? voiceId;
    let library;
    try {
      await allowSpeakers();
      speaker = voice.speaker ?? 0;
      library = await import("@mintplex-labs/piper-tts-web");
      // The library keeps one session and does not reload the model when the
      // voice changes, so drop it first.
      library.TtsSession._instance = null;
      const next = await library.TtsSession.create({
        voiceId: model,
        progress: ({ loaded, total }) => {
          if (wanted === voiceId && total) setState({ progress: Math.round((100 * loaded) / total) });
        },
      });
      if (wanted !== voiceId) return;
      session = next;
      setState({ status: "ready", progress: null });
    } catch (err) {
      console.error(err);
      // A failed download is stored as if it were the model: delete it so a
      // retry downloads again.
      await library?.remove(model).catch(() => {});
      if (wanted === voiceId) setState({ status: "error", progress: null });
    }
  });
}

/** Audio for a text with the loaded voice, or null if no voice is ready. */
export function synthesize(text) {
  if (state.status !== "ready") return null;
  let clip = clips.get(text);
  if (!clip) {
    const current = session;
    clip = enqueue(() => current.predict(text));
    clips.set(text, clip);
    clip.catch(() => clips.delete(text));
  }
  return clip;
}

/** Generates the clips ahead of time, so a gesture is spoken without delay. */
export async function prepare(texts) {
  const voiceId = state.voiceId;
  for (const text of texts) {
    if (state.voiceId !== voiceId) return;
    // Awaited one by one: a word spoken meanwhile only waits for the current clip.
    await synthesize(text)?.catch(() => {});
  }
}
