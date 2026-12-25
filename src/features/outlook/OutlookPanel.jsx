import { useRef, useState } from "react";
import {
  AsyncBoundary,
  Button,
  Card,
  CategoryLegend,
  CategoryPill,
  EmptyState,
  InfoTip,
  SegmentedControl,
  Skeleton,
  UvPill,
  assess,
  categoryInfo,
  formatDay,
  formatShortDate,
  formatTime,
  useActiveLocation,
  useDaily,
  useHourly,
  useSourceInfo,
  uvLevelInfo,
} from "@shared";
import { bestHour } from "./bestHour.js";
import styles from "./outlook.module.css";

const TABS = [
  { value: "today", label: "Hari Ini" },
  { value: "week", label: "7 Hari" },
];

/** Panel kanan Beranda: ringkasan kualitas udara per jam dan 7 hari. */
export function OutlookPanel() {
  const { locationId } = useActiveLocation();
  const hourly = useHourly(locationId);
  const daily = useDaily(locationId, { days: 7 });
  const source = useSourceInfo();
  const [tab, setTab] = useState("today");
  const strip = useRef(null);

  const title = source.data?.hasForecast === false ? "Riwayat" : "Prakiraan";
  // Hook menyimpan data lokasi lama saat memuat ulang; jangan tampilkan angka lokasi lain.
  const hourlyView = hourly.status === "success" ? hourly : { ...hourly, data: undefined };
  const dailyView = daily.status === "success" ? daily : { ...daily, data: undefined };
  const best = bestHour(hourlyView.data);

  const shift = (direction) => strip.current?.scrollBy({ left: direction * 140 });

  const onStripKey = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    shift(event.key === "ArrowLeft" ? -1 : 1);
  };

  return (
    <Card id="outlook" title={title} className={styles.panel}>
      <div className={styles.stack}>
        <SegmentedControl label="Rentang waktu" options={TABS} value={tab} onChange={setTab} className={styles.tabs} />

        {tab === "today" ? (
          <>
            <div className={styles.bestBlock}>
              <p className={styles.best}>
                {best ? (
                  <>
                    Waktu terbaik keluar: <strong>{formatTime(best.time)}</strong>{" "}
                    (ISPU {best.ispu}, {categoryInfo(best.category).label})
                  </>
                ) : (
                  "Belum ada rekomendasi waktu untuk hari ini."
                )}
              </p>
              <p className={styles.hint}>Dihitung dari jam 06.00–21.00 hari ini.</p>
            </div>

            <AsyncBoundary
              result={hourlyView}
              loading={
                <div className={styles.strip}>
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} width={132} height={180} radius="var(--radius-tile)" />
                  ))}
                </div>
              }
            >
              {(data) =>
                data.some((r) => assess(r).ispu !== null) ? (
                  <>
                    <div className={styles.toolbar}>
                      <Button variant="ghost" icon="chevron-left" aria-label="Geser ke jam sebelumnya" onClick={() => shift(-1)} />
                      <Button variant="ghost" icon="chevron-right" aria-label="Geser ke jam berikutnya" onClick={() => shift(1)} />
                    </div>
                    <div
                      ref={strip}
                      className={styles.strip}
                      tabIndex={0}
                      role="group"
                      aria-label="Kualitas udara per jam"
                      onKeyDown={onStripKey}
                    >
                      {data.map((r, i) => {
                        const a = assess(r);
                        const isBest = r.time === best?.time;
                        return (
                          <article key={r.time} className={`${styles.hour} ${isBest ? styles.hourBest : ""}`}>
                            <span className={styles.hourTime}>
                              {i === 0 ? `Sekarang · ${formatTime(r.time)}` : formatTime(r.time)}
                            </span>
                            <span className={styles.hourCaption}>ISPU</span>
                            <span className={styles.hourIspu}>{a.ispu ?? "–"}</span>
                            <CategoryPill category={a.category} size="sm" />
                            <UvPill level={a.uv.level} value={a.uv.value} size="sm" showLabel={false} />
                            <span className={styles.hourUv}>{uvLevelInfo(a.uv.level).label}</span>
                            {isBest && <span className={styles.hourBestTag}>★ Terbaik</span>}
                          </article>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <EmptyState message="Data kualitas udara per jam belum tersedia untuk lokasi ini." />
                )
              }
            </AsyncBoundary>
          </>
        ) : (
          <AsyncBoundary
            result={dailyView}
            loading={
              <div className={styles.days}>
                {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} height={46} />
                ))}
              </div>
            }
          >
            {(data) =>
              data.some((r) => assess(r).ispu !== null) ? (
                <ol className={styles.days}>
                  {data.map((r, i) => {
                    const a = assess(r);
                    return (
                      <li key={r.time} className={styles.day}>
                        <span className={styles.dayName}>
                          <strong>{i === 0 ? "Hari ini" : i === 1 ? "Besok" : formatDay(r.time)}</strong>
                          <span className={styles.dayDate}>{formatShortDate(r.time)}</span>
                        </span>
                        <span className={styles.dayValues}>
                          <CategoryPill category={a.category} value={a.ispu} size="sm" />
                          <UvPill level={a.uv.level} value={a.uv.value} size="sm" />
                        </span>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <EmptyState message="Data kualitas udara 7 hari belum tersedia untuk lokasi ini." />
              )
            }
          </AsyncBoundary>
        )}

        <div className={styles.notes}>
          <span className={styles.noteItem}>
            ISPU <InfoTip term="ispu" />
          </span>
          <span className={styles.noteItem}>
            UV <InfoTip term="uv" />
          </span>
          <span className={styles.noteItem}>
            Nilai per jam bersifat perkiraan <InfoTip term="indikatif" />
          </span>
        </div>
        <CategoryLegend compact className={styles.legend} />
      </div>
    </Card>
  );
}
