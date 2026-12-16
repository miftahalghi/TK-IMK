import { useEffect, useState } from "react";
import {
  Button,
  CategoryPill,
  Icon,
  ISPU_ADVICE,
  useActiveLocation,
  useCurrent,
  useLocations,
  useSettings,
} from "@shared";
import styles from "./settings.module.css";

function getAdviceText(categoryKey) {
  if (!ISPU_ADVICE) {
    return "Kurangi aktivitas berat di luar ruangan dan gunakan masker bila perlu.";
  }
  if (typeof ISPU_ADVICE === "string") {
    return ISPU_ADVICE;
  }
  const entry = ISPU_ADVICE[categoryKey];
  if (!entry) {
    return "Kurangi aktivitas berat di luar ruangan dan gunakan masker bila perlu.";
  }
  if (typeof entry === "string") return entry;
  if (Array.isArray(entry)) return entry[0] || "Kurangi aktivitas di luar ruangan.";
  return (
    entry.advice ||
    entry.saran ||
    entry.text ||
    "Kurangi aktivitas berat di luar ruangan dan gunakan masker bila perlu."
  );
}

export function AlertBanner() {
  const { alertThreshold } = useSettings();
  const { locationId } = useActiveLocation();
  const { assessment } = useCurrent(locationId);
  const { locations = [] } = useLocations();

  const [dismissed, setDismissed] = useState(false);

  const categoryKey = assessment?.category ?? "";

  useEffect(() => {
    setDismissed(false);
  }, [locationId, categoryKey]);

  if (
    dismissed ||
    alertThreshold === null ||
    alertThreshold === undefined ||
    !assessment ||
    assessment.ispu === null ||
    assessment.ispu === undefined ||
    Number(assessment.ispu) < Number(alertThreshold)
  ) {
    return null;
  }

  const matchedLocation = locations.find(
    (loc) => (loc?.locationId ?? loc?.id) === locationId
  );
  const locationName =
    matchedLocation?.name ??
    matchedLocation?.label ??
    assessment?.locationName ??
    locationId ??
    "Lokasi aktif";

  const advice = getAdviceText(categoryKey);

  return (
    <div className={styles.banner} role="status">
      <Icon name="alert" />
      <div className={styles.bannerBody}>
        <div className={styles.bannerHeader}>
          <strong>Peringatan kualitas udara di {locationName}.</strong>
          <span>ISPU {assessment.ispu}</span>
          {categoryKey && <CategoryPill category={categoryKey} />}
        </div>
        <p className={styles.bannerText}>
          Melewati batas {alertThreshold}. {advice}
        </p>
        <div className={styles.bannerLinks}>
          <a href="#/settings" className={styles.bannerLink}>
            Ubah batas peringatan
          </a>
        </div>
      </div>
      <Button
        type="button"
        variant="ghost"
        aria-label="Tutup banner peringatan"
        onClick={() => setDismissed(true)}
      >
        Tutup
      </Button>
    </div>
  );
}