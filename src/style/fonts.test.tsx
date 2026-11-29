import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * Webfont faces have to live in a static stylesheet. `GlobalFontStyles` is
 * emitted into styled-components' shared sheet, and that sheet is rewritten
 * whenever a metrics poll inserts a new dynamic rule. Reparsing a sheet that
 * contains `@font-face` makes the browser drop the loaded webfonts; the
 * fallback font's taller line-height then jumps the header and every table
 * row for a frame. See issue #113.
 */
const readSrc = (rel: string) =>
  readFileSync(path.resolve(process.cwd(), rel), "utf8");

describe("webfont faces", () => {
  it("stay in static CSS so a metrics poll does not reload them", () => {
    const globalStyles = readSrc("src/style/styleVariables.ts");
    expect(globalStyles).not.toContain("@font-face");
    expect(globalStyles).toContain('import "./fonts.css"');

    const faces = readSrc("src/style/fonts.css");
    expect(faces.match(/@font-face/g)).toHaveLength(6);
    for (const family of ["Metropolis", "Rubik", "SourceCodePro"]) {
      expect(faces).toContain(`font-family: "${family}"`);
    }
  });
});
