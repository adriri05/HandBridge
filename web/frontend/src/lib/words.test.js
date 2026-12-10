import { describe, it, expect } from "vitest";
import { sanitizeWords, textFor, MAX_LENGTH } from "./words.js";

describe("textFor", () => {
  it("uses the custom text, trimmed", () => {
    expect(textFor("Hola", { Hola: "  Buenos días " })).toBe("Buenos días");
  });

  it("falls back to the glove word", () => {
    expect(textFor("Hola", {})).toBe("Hola");
    expect(textFor("Hola", { Hola: "   " })).toBe("Hola");
  });
});

describe("sanitizeWords", () => {
  it("drops unknown words and non-string or empty values", () => {
    expect(sanitizeWords({ Hola: "Hey", Pizza: "x", Si: 3, No: "" })).toEqual({ Hola: "Hey" });
    expect(sanitizeWords(null)).toEqual({});
    expect(sanitizeWords("Hola")).toEqual({});
  });

  it("cuts long values", () => {
    expect(sanitizeWords({ Si: "a".repeat(100) }).Si).toHaveLength(MAX_LENGTH);
  });
});
