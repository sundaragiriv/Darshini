import moment from "moment-timezone";
import {
  HYDERABAD,
  computePanchangam,
  getDualPanchangam,
  computeInauspicious,
} from "../lib/PanchangEngine";

describe("Panchang engine", () => {
  test("computes core fields for a known date", () => {
    const date = new Date("2026-05-02T06:00:00+05:30");
    const p = computePanchangam(date, HYDERABAD.lat, HYDERABAD.lng, HYDERABAD.tz);

    expect(p).toBeDefined();
    expect(typeof p.tithi.name).toBe("string");
    expect(typeof p.nakshatra.name).toBe("string");
    expect(typeof p.yoga.name).toBe("string");
    expect(typeof p.karana.name).toBe("string");
    expect(p.sunrise).toMatch(/\d{1,2}:\d{2}/);
    expect(p.sunset).toMatch(/\d{1,2}:\d{2}/);
  });

  test("returns local and home splits for dual observer mode", () => {
    const date = new Date("2026-08-15T07:00:00+05:30");
    const dual = getDualPanchangam(date, HYDERABAD, {
      ...HYDERABAD,
      lat: 40.7128,
      lng: -74.006,
      tz: "America/New_York",
      label: "New York",
    });

    expect(dual.local).toBeDefined();
    expect(dual.home).toBeDefined();
    expect(dual.local.panchang).toBeDefined();
    expect(dual.home.panchang).toBeDefined();
  });

  test("computes inauspicious windows with valid ranges", () => {
    const date = new Date("2026-12-31T06:00:00+05:30");
    const slots = computeInauspicious(date, HYDERABAD.lat, HYDERABAD.lng, HYDERABAD.tz);

    expect(slots.rahuKaalam.start).toMatch(/\d{1,2}:\d{2}/);
    expect(slots.rahuKaalam.end).toMatch(/\d{1,2}:\d{2}/);
    expect(slots.yamagandam.start).toMatch(/\d{1,2}:\d{2}/);
    expect(slots.gulikaKaal.start).toMatch(/\d{1,2}:\d{2}/);
  });

  test("handles timezone-sensitive date transitions", () => {
    const utcInstant = new Date("2026-01-14T23:45:00Z");

    const indiaDate = moment(utcInstant).tz("Asia/Kolkata").toDate();
    const usDate = moment(utcInstant).tz("America/Los_Angeles").toDate();

    const india = computePanchangam(indiaDate, HYDERABAD.lat, HYDERABAD.lng, "Asia/Kolkata");
    const usWest = computePanchangam(usDate, 34.0522, -118.2437, "America/Los_Angeles");

    expect(india.date).toBeDefined();
    expect(usWest.date).toBeDefined();
    expect(india.vara.name).toBeDefined();
    expect(usWest.vara.name).toBeDefined();
  });
});
