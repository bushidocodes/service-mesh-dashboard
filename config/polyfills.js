import { TextDecoder, TextEncoder } from "util";

// TextEncoder/TextDecoder are not in the jsdom global by default, but some
// dependencies require them at module load time.
if (typeof global.TextDecoder === "undefined") {
  global.TextDecoder = TextDecoder;
}
if (typeof global.TextEncoder === "undefined") {
  global.TextEncoder = TextEncoder;
}
