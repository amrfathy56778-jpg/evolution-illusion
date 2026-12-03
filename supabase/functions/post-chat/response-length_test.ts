import {
  normalizeResponseLength,
  responseLengthInstructions,
  responseLengthMaxOutputTokens,
  summaryPointRange,
} from "./response-length.ts";

function assertEqual<T>(actual: T, expected: T, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

Deno.test("response length defaults to medium", () => {
  assertEqual(normalizeResponseLength(undefined), "medium", "missing choice");
  assertEqual(normalizeResponseLength("unexpected"), "medium", "invalid choice");
});

Deno.test("response length accepts each available option", () => {
  assertEqual(normalizeResponseLength("short"), "short", "short choice");
  assertEqual(normalizeResponseLength("medium"), "medium", "medium choice");
  assertEqual(normalizeResponseLength("detailed"), "detailed", "detailed choice");
});

Deno.test("summary size follows the selected response length", () => {
  assertEqual(summaryPointRange("short"), "3-4", "short summary");
  assertEqual(summaryPointRange("medium"), "5-6", "medium summary");
  assertEqual(summaryPointRange("detailed"), "7-8", "detailed summary");
});

Deno.test("each response length supplies distinct answer guidance", () => {
  const instructions = Object.values(responseLengthInstructions);
  if (instructions.length !== 3 || new Set(instructions).size !== 3) {
    throw new Error("Each response length must have distinct guidance");
  }
});

Deno.test("each longer response choice permits more generated tokens", () => {
  const short = responseLengthMaxOutputTokens.short;
  const medium = responseLengthMaxOutputTokens.medium;
  const detailed = responseLengthMaxOutputTokens.detailed;
  if (!(short < medium && medium < detailed)) {
    throw new Error("Output token limits must increase from short to medium to detailed");
  }
});