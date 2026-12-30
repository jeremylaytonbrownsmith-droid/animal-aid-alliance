import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("joins plain cells with commas and rows with CRLF", () => {
    expect(toCsv([["a", "b"], ["c", "d"]])).toBe("a,b\r\nc,d");
  });

  it("quotes a cell containing a comma", () => {
    expect(toCsv([["Shah, Priya"]])).toBe('"Shah, Priya"');
  });

  it("doubles quotes inside a quoted cell", () => {
    expect(toCsv([['She said "hi"']])).toBe('"She said ""hi"""');
  });

  it("quotes a cell containing a newline", () => {
    expect(toCsv([["line1\nline2"]])).toBe('"line1\nline2"');
  });

  it("leaves a plain cell unquoted", () => {
    expect(toCsv([["Biscuit"]])).toBe("Biscuit");
  });
});
