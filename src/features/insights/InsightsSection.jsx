
import { RecommendationsCard } from "./RecommendationsCard.jsx";
import { PollutantsCard } from "./PollutantsCard.jsx";
import { RegionalQualityCard } from "./RegionalQualityCard.jsx";

import styles from "./insights.module.css";

export function InsightsSection() {
  return (
    <div className={styles.gridContainer}>
      <div className={styles.grid}>
        <div className={styles.health}>
          <RecommendationsCard />
        </div>

        <div className={styles.pollutants}>
          <PollutantsCard />
        </div>

        <div className={styles.regions}>
          <RegionalQualityCard />
        </div>
      </div>
    </div>
  );
}
