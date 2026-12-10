import { describe, it, expect } from "vitest";
import { calibrationReducer, IDLE } from "./calibration.js";
import { parseMessage } from "./protocol.js";

const feed = (state, ...lines) =>
  lines.reduce((s, line) => calibrationReducer(s, parseMessage(line)), state);

describe("calibrationReducer", () => {
  it("follows a full run", () => {
    const requested = calibrationReducer(IDLE, { type: "request" });
    expect(requested).toMatchObject({ phase: "running", step: null });

    const flexing = feed(requested, "C:extender", "C:midiendo", "C:flexionar");
    expect(flexing).toMatchObject({ step: "flexionar", measuring: false });

    const done = feed(flexing, "C:midiendo", "R:0,1000,3000,2200,1", "R:1,1000,1100,4000,0", "C:fin");
    expect(done.phase).toBe("done");
    expect(done.results).toEqual([
      { finger: 0, rest: 1000, flex: 3000, threshold: 2200, ok: true },
      { finger: 1, rest: 1000, flex: 1100, threshold: 4000, ok: false },
    ]);
  });

  it("shows a run started from the serial monitor", () => {
    expect(feed(IDLE, "C:extender")).toMatchObject({ phase: "running", step: "extender" });
  });

  it("ignores steps and results when nothing is running", () => {
    expect(feed(IDLE, "C:midiendo", "R:0,1,2,3,1", "C:fin")).toBe(IDLE);
  });

  it("drops the previous results on a new run", () => {
    const done = feed(IDLE, "C:extender", "R:0,1000,3000,2200,1", "C:fin");
    expect(feed(done, "C:extender").results).toEqual([]);
  });
});
