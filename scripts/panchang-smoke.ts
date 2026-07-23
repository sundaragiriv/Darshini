import { computePanchangam, HYDERABAD } from "../lib/PanchangEngine";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

const sampleDate = new Date("2026-05-02T06:00:00+05:30");
const result = computePanchangam(
  sampleDate,
  HYDERABAD.lat,
  HYDERABAD.lng,
  HYDERABAD.tz,
);

assert(result?.tithi?.name, "Expected tithi name");
assert(result?.nakshatra?.name, "Expected nakshatra name");
assert(result?.yoga?.name, "Expected yoga name");
assert(result?.karana?.name, "Expected karana name");
assert(result?.sunrise && result?.sunset, "Expected sunrise and sunset");

console.log("Panchang smoke test passed");
