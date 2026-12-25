import styles from "./AdminSkeleton.module.css";

export default function AdminSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Loading admin studio">
      <div className={styles.shell}>
        <div className={styles.navSkeleton} aria-hidden="true">
          <div className={styles.navBrand}>
            <div className={styles.circle} />
            <div className={styles.pill} style={{ width: "150px" }} />
          </div>
          <div className={styles.pill} style={{ width: "104px", height: "44px" }} />
        </div>

        <div className={styles.headerCard} aria-hidden="true">
          <div className={styles.stack}>
            <div className={styles.pill} style={{ width: "220px", height: "32px" }} />
            <div className={styles.pill} style={{ width: "320px", maxWidth: "100%" }} />
          </div>
          <div className={styles.pill} style={{ width: "240px", height: "44px" }} />
        </div>

        <div className={styles.list} aria-hidden="true">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className={styles.rowCard}>
              <div className={styles.rowLeft}>
                <div className={styles.thumb} />
                <div className={styles.stack} style={{ flex: 1 }}>
                  <div className={styles.pill} style={{ width: "45%" }} />
                  <div className={styles.pill} style={{ width: "30%" }} />
                </div>
              </div>
              <div className={styles.rowRight}>
                <div className={styles.pill} style={{ width: "110px", height: "36px" }} />
                <div className={styles.pill} style={{ width: "96px", height: "44px" }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
