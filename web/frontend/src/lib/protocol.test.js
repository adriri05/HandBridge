import { describe, it, expect } from "vitest";
import { parseMessage, WORDS } from "./protocol.js";

describe("parseMessage", () => {
  it("parses word messages", () => {
    expect(parseMessage("W:Hola")).toEqual({ type: "word", value: "Hola" });
    expect(parseMessage("W:Baño")).toEqual({ type: "word", value: "Baño" });
  });

  it("parses orientation messages", () => {
    expect(parseMessage("O:Arriba")).toEqual({ type: "orientation", value: "Arriba" });
  });

  it("parses calibration steps and results", () => {
    expect(parseMessage("C:flexionar")).toEqual({ type: "calibration", value: "flexionar" });
    expect(parseMessage("R:2,4095,4095,4095,0")).toEqual({
      type: "calibrationResult", finger: 2, rest: 4095, flex: 4095, threshold: 4095, ok: false,
    });
    expect(parseMessage("C:start")).toBeNull();
    expect(parseMessage("R:3,1,2,3,1")).toBeNull();
    expect(parseMessage("R:0,1,2,3")).toBeNull();
  });

  it("parses battery levels from 0 to 100", () => {
    expect(parseMessage("B:0")).toEqual({ type: "battery", value: 0 });
    expect(parseMessage("B:100")).toEqual({ type: "battery", value: 100 });
    expect(parseMessage("B:101")).toBeNull();
    expect(parseMessage("B:-5")).toBeNull();
    expect(parseMessage("B:")).toBeNull();
  });

  it("tolerates trailing whitespace/newline", () => {
    expect(parseMessage("W:Si\r\n")).toEqual({ type: "word", value: "Si" });
  });

  it("rejects unknown words, tags and garbage", () => {
    expect(parseMessage("W:Pizza")).toBeNull();
    expect(parseMessage("O:Diagonal")).toBeNull();
    expect(parseMessage("X:Hola")).toBeNull();
    expect(parseMessage("Hola")).toBeNull();
    expect(parseMessage("")).toBeNull();
    expect(parseMessage(null)).toBeNull();
  });

  it("accepts every word in the table", () => {
    for (const word of Object.values(WORDS).flat()) {
      expect(parseMessage(`W:${word}`)).toEqual({ type: "word", value: word });
    }
  });
});
