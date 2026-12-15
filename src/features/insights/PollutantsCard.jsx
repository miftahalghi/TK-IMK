
import {
  Card,
  Skeleton,
  ErrorState,
  EmptyState,
  InfoTip,
  useActiveLocation,
  useCurrent,
  POLLUTANT_KEYS,
  POLLUTANTS,
  categoryInfo,
} from "@shared";

import styles from "./insights.module.css";

export function PollutantsCard() {
  const { locationId } = useActiveLocation();
  const { status, assessment, reload } = useCurrent(locationId);

  if (status === "loading") {
    return (
      <Card title="Rincian Polutan">
        {[1, 2, 3, 4, 5].map((item) => (
          <Skeleton key={item} height={48} />
        ))}
      </Card>
    );
  }

  if (status === "error") {
    return (
      <Card title="Rincian Polutan">
        <ErrorState
          message="Data polutan gagal dimuat."
          onRetry={reload}
        />
      </Card>
    );
  }

  if (!assessment) {
    return (
      <Card title="Rincian Polutan">
        <EmptyState message="Data polutan belum tersedia." />
      </Card>
    );
  }

  const pollutants = assessment.pollutants;

  return (
    <Card
      title="Rincian Polutan"
      subtitle="Konsentrasi dan nilai sub-indeks"
      action={
        <InfoTip
          term="sub-indeks"
          text="Sub-indeks menunjukkan kontribusi setiap polutan terhadap nilai ISPU."
        />
      }
    >
      <div className={styles.pollutantList}>
        {POLLUTANT_KEYS.map((key) => {
          const pollutant = pollutants[key];
          const info = POLLUTANTS[key];
          const isDominant = assessment.dominant === key;

          const hasData =
            pollutant?.value != null &&
            pollutant?.ispu != null;

          const category = hasData
            ? categoryInfo(pollutant.category)
            : null;

          const barWidth = hasData
            ? `${Math.min(100, Math.max(0, (pollutant.ispu / 500) * 100))}%`
            : "0%";

          return (
            <div key={key} className={styles.pollutantItem}>
              <div className={styles.pollutantHeader}>
                <div>
                  <strong>{info.label}</strong>
                  <span>{info.name}</span>
                </div>

                <div className={styles.pollutantValue}>
                  <strong>
                    {pollutant?.value ?? "–"}
                  </strong>
                  <span>{info.unit}</span>
                </div>
              </div>

              <div className={styles.pollutantIndex}>
                <span>
                  Sub-indeks: {hasData ? pollutant.ispu : "–"}
                </span>

                {isDominant && (
                  <span className={styles.dominantLabel}>
                    Polutan dominan
                  </span>
                )}
              </div>

              <div
                className={styles.pollutantTrack}
                role="img"
                aria-label={
                  hasData
                    ? `${info.label}, sub-indeks ${pollutant.ispu} dari 500`
                    : `${info.label}, tidak ada data`
                }
              >
                <div
                  className={styles.pollutantBar}
                  style={{
                    width: barWidth,
                    backgroundColor: category
                      ? `var(${category.colorVar})`
                      : "var(--cat-none)",
                  }}
                />
              </div>

              {!hasData && (
                <span className={styles.noPollutantData}>
                  Tidak ada data
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className={styles.pollutantUnitInfo}>
        Satuan konsentrasi: <InfoTip term="satuan" />
      </div>
    </Card>
  );
}
