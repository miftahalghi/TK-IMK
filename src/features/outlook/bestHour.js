import { assess, wibDateKey, wibParts } from "@shared";

/**
 * Jam terbaik keluar hari ini: ISPU terendah antara 06.00–21.00 WIB.
 * Hanya jam di tanggal yang sama dengan data pertama (hari ini); jam null dilewati.
 * Seri dimenangkan jam paling awal. Mengembalikan null bila tidak ada yang memenuhi.
 */
export function bestHour(readings) {
  if (!readings?.length) return null;
  const today = wibDateKey(readings[0].time);
  let best = null;

  for (const reading of readings) {
    if (wibDateKey(reading.time) !== today) continue;
    const hour = wibParts(reading.time).hour;
    if (hour < 6 || hour > 21) continue;
    const { ispu, category } = assess(reading);
    if (ispu === null) continue;
    if (!best || ispu < best.ispu || (ispu === best.ispu && hour < best.hour)) {
      best = { time: reading.time, ispu, category, hour };
    }
  }

  return best;
}
