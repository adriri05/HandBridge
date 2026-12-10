// State of the finger calibration, driven by the glove's "C:" and "R:" messages.

export const IDLE = { phase: "idle", step: null, measuring: false, results: [], error: "" };

// Longest silence expected from the glove is 3 s; past this it is not going to answer.
export const TIMEOUT_MS = 8000;

export function calibrationReducer(state, action) {
  switch (action.type) {
    case "request":
      return { ...IDLE, phase: "running" };
    case "calibration":
      // "extender" also starts a run launched from the USB serial monitor.
      if (action.value === "extender") return { ...IDLE, phase: "running", step: "extender" };
      if (state.phase !== "running") return state;
      if (action.value === "flexionar") return { ...state, step: "flexionar", measuring: false };
      if (action.value === "midiendo") return { ...state, measuring: true };
      return { ...state, phase: "done" };
    case "calibrationResult": {
      if (state.phase !== "running") return state;
      const { finger, rest, flex, threshold, ok } = action;
      return { ...state, results: [...state.results, { finger, rest, flex, threshold, ok }] };
    }
    case "fail":
      return { ...IDLE, phase: "error", error: action.error };
    case "reset":
      return IDLE;
    default:
      return state;
  }
}
