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
