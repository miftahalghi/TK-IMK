
import {
  Card,
  Skeleton,
  ErrorState,
  EmptyState,
  Icon,
  useActiveLocation,
  useCurrent,
  getRecommendations,
} from "@shared";

import styles from "./insights.module.css";

export function RecommendationsCard() {
  const { locationId } = useActiveLocation();
  const { status, assessment, reload } = useCurrent(locationId);

  if (status === "loading") {
    return (
      <Card title="Rekomendasi Sehat">
        <div className={styles.recommendationList}>
          <Skeleton height={64} />
          <Skeleton height={64} />
          <Skeleton height={64} />
        </div>
      </Card>
    );
  }

  if (status === "error") {
    return (
      <Card title="Rekomendasi Sehat">
        <ErrorState
          message="Rekomendasi gagal dimuat."
          onRetry={reload}
        />
      </Card>
    );
  }

  if (!assessment) {
    return (
      <Card title="Rekomendasi Sehat">
        <EmptyState message="Data kualitas udara belum tersedia." />
      </Card>
    );
  }

  const recommendations = getRecommendations(assessment);

  if (recommendations.length === 0) {
    return (
      <Card title="Rekomendasi Sehat">
        <EmptyState message="Belum ada rekomendasi untuk lokasi ini." />
      </Card>
    );
  }

  return (
    <Card
      title="Rekomendasi Sehat"
      subtitle="Saran aktivitas berdasarkan kondisi udara"
    >
      <div className={styles.recommendationList}>
        {recommendations.map((item) => (
          <article key={item.id} className={styles.recommendationItem}>
            <div className={styles.recommendationIcon}>
              <Icon name={item.icon} />
            </div>

            <div className={styles.recommendationContent}>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </div>
          </article>
        ))}
      </div>
    </Card>
  );
}
