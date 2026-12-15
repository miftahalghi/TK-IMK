import { describe, expect, it } from "vitest";
import { bestHour } from "./bestHour.js";

/** Reading minimal: cukup pm25 untuk mendapat ISPU. Waktu dalam WIB (+07:00). */
const reading = (time, pm25) => ({ locationId: "jakarta", time, pm25, pm10: null, co: null, no2: null, so2: null, uv: null });

const at = (hour, minute = 0) => `2026-10-22T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+07:00`;

describe("bestHour", () => {
  it("memilih ISPU terendah di hari ini", () => {
    const readings = [reading(at(8), 40), reading(at(12), 10), reading(at(15), 20)];
    expect(bestHour(readings)?.time).toBe(at(12));
  });

  it("seri dimenangkan jam paling awal", () => {
    const readings = [reading(at(9), 30), reading(at(8), 30)];
    expect(bestHour(readings)?.time).toBe(at(8));
  });

  it("jam dengan ISPU null dilewati", () => {
    const readings = [reading(at(7), null), reading(at(8), 50)];
    expect(bestHour(readings)?.time).toBe(at(8));
  });

  it("jam di luar 06.00–21.00 diabaikan", () => {
    const readings = [reading(at(5), 1), reading(at(22), 1), reading(at(12), 90)];
    expect(bestHour(readings)?.time).toBe(at(12));
  });

  it("mengabaikan jam besok walau lebih bersih", () => {
    const readings = [reading(at(20), 80), reading("2026-10-23T07:00:00+07:00", 5)];
    expect(bestHour(readings)?.time).toBe(at(20));
  });

  it("tanpa data atau semua null → tidak ada rekomendasi", () => {
    expect(bestHour([])).toBeNull();
    expect(bestHour(undefined)).toBeNull();
    expect(bestHour([reading(at(9), null), reading(at(10), null)])).toBeNull();
  });
});
