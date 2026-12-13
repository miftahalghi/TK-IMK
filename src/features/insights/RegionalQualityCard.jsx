
import {
  Card,
  Skeleton,
  ErrorState,
  EmptyState,
  CategoryPill,
  UvPill,
  CategoryLegend,
  useCurrentAll,
  useLocations,
  useActiveLocation,
  useSettings,
  useAuth,
  useToast,
  assess,
} from "@shared";

import styles from "./insights.module.css";

export function RegionalQualityCard() {
  const currentResult = useCurrentAll();
  const locationsResult = useLocations();

  const { locationId, setLocationId } = useActiveLocation();
  const { savedLocations } = useSettings();
  const { user } = useAuth();
  const toast = useToast();

  const loading =
    currentResult.status === "loading" ||
    locationsResult.status === "loading";

  const error =
    currentResult.status === "error" ||
    locationsResult.status === "error";

  const reload = () => {
    currentResult.reload();
    locationsResult.reload();
  };

  if (loading) {
    return (
      <Card title="Kualitas Udara Daerah">
        {[1, 2, 3, 4, 5].map((item) => (
          <Skeleton key={item} height={64} />
        ))}
      </Card>
    );
  }

  if (error) {
    return (
      <Card title="Kualitas Udara Daerah">
        <ErrorState
          message="Data kualitas udara daerah gagal dimuat."
          onRetry={reload}
        />
      </Card>
    );
  }

  const readings = currentResult.data ?? [];
  const locations = locationsResult.data ?? [];

  if (readings.length === 0 || locations.length === 0) {
    return (
      <Card title="Kualitas Udara Daerah">
        <EmptyState message="Data daerah belum tersedia." />
      </Card>
    );
  }

  const savedIds = user
    ? savedLocations.map((item) => item.locationId)
    : [];

  const regions = locations
    .map((location) => {
      const reading = readings.find(
        (item) => item.locationId === location.id,
      );

      if (!reading) return null;

      return {
        ...location,
        assessment: assess(reading),
        isSaved: savedIds.includes(location.id),
      };
    })
    .filter(Boolean);

  regions.sort((a, b) => {
    if (a.isSaved !== b.isSaved) {
      return a.isSaved ? -1 : 1;
    }

    const aValue = a.assessment.ispu;
    const bValue = b.assessment.ispu;

    if (aValue == null) return 1;
    if (bValue == null) return -1;

    return bValue - aValue;
  });

  const handleLocationChange = (region) => {
    if (region.id === locationId) return;

    setLocationId(region.id);
    toast.show(`Menampilkan ${region.name}.`);
  };

  return (
    <Card
      title="Kualitas Udara Daerah"
      subtitle="Diurutkan dari udara terburuk"
    >
      <div className={styles.regionList}>
        {regions.map((region) => {
          const assessment = region.assessment;
          const isActive = region.id === locationId;

          return (
            <button
              key={region.id}
              type="button"
              className={[
                styles.regionItem,
                isActive ? styles.regionActive : "",
              ].filter(Boolean).join(" ")}
              onClick={() => handleLocationChange(region)}
              aria-current={isActive ? "true" : undefined}
            >
              <div className={styles.regionMain}>
                <div className={styles.regionName}>
                  <strong>{region.name}</strong>

                  {region.isSaved && (
                    <span className={styles.savedLabel}>
                      Tersimpan
                    </span>
                  )}

                  {isActive && (
                    <span className={styles.activeLabel}>
                      Lokasi aktif
                    </span>
                  )}
                </div>

                <CategoryPill
                  category={assessment.category}
                  value={assessment.ispu}
                  size="sm"
                />
              </div>

              <div className={styles.regionDetails}>
                <span>
                  Polutan dominan: {assessment.dominant ?? "–"}
                </span>

                <UvPill
                  level={assessment.uv?.level}
                  value={assessment.uv?.value}
                  size="sm"
                />
              </div>
            </button>
          );
        })}
      </div>

      <CategoryLegend compact />
    </Card>
  );
}

