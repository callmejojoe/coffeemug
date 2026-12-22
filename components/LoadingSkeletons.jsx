import styles from "./LoadingSkeletons.module.css";

function NavSkeleton() {
  return (
    <div className={styles.navSkeleton} aria-hidden="true">
      <div className={styles.circle} />
      <div className={styles.pill} style={{ width: "140px" }} />
    </div>
  );
}

export function CatalogSkeleton() {
  return (
    <div className={styles.stack} aria-busy="true" aria-label="Loading listings">
      <div className={styles.pill} style={{ width: "100%", height: "52px" }} />

      <div className={styles.masonry}>
        <div className={styles.card}>
          <div className={styles.media} />
          <div className={styles.pill} style={{ width: "70%" }} />
          <div className={styles.pill} style={{ width: "45%" }} />
        </div>
        <div className={styles.card}>
          <div className={`${styles.media} ${styles.mediaSquare}`} />
          <div className={styles.pill} style={{ width: "65%" }} />
          <div className={styles.pill} style={{ width: "40%" }} />
        </div>
        <div className={styles.card}>
          <div className={styles.media} />
          <div className={styles.pill} style={{ width: "75%" }} />
          <div className={styles.pill} style={{ width: "50%" }} />
        </div>
      </div>
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Loading CoffeeMug">
      <div className={styles.shell}>
        <NavSkeleton />

        <div className={styles.heroSkeleton}>
          <div className={styles.stack}>
            <div className={styles.pill} style={{ width: "140px" }} />
            <div className={styles.pill} style={{ width: "70%", height: "40px" }} />
            <div className={styles.pill} style={{ width: "90%" }} />
            <div className={styles.pill} style={{ width: "210px", height: "48px" }} />
          </div>
          <div className={styles.well} />
        </div>

        <div className={styles.pill} style={{ width: "100%", height: "52px" }} />

        <div className={styles.masonry}>
          <div className={styles.card}>
            <div className={styles.media} />
            <div className={styles.pill} style={{ width: "70%" }} />
            <div className={styles.pill} style={{ width: "45%" }} />
          </div>
          <div className={styles.card}>
            <div className={`${styles.media} ${styles.mediaSquare}`} />
            <div className={styles.pill} style={{ width: "65%" }} />
            <div className={styles.pill} style={{ width: "40%" }} />
          </div>
          <div className={styles.card}>
            <div className={styles.media} />
            <div className={styles.pill} style={{ width: "75%" }} />
            <div className={styles.pill} style={{ width: "50%" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductPageSkeleton() {
  return (
    <div className={styles.stack} aria-busy="true" aria-label="Loading product">
      <div className={styles.heroSkeleton}>
        <div className={styles.media} />
        <div className={styles.stack}>
          <div className={styles.pill} style={{ width: "130px" }} />
          <div className={styles.pill} style={{ width: "75%", height: "36px" }} />
          <div className={styles.pill} style={{ width: "40%" }} />
          <div className={styles.well} style={{ minHeight: "120px" }} />
          <div className={styles.pill} style={{ width: "100%", height: "52px" }} />
        </div>
      </div>
    </div>
  );
}

export function CartPageSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Loading cart">
      <div className={styles.shell}>
        <NavSkeleton />
        <div className={styles.card}>
          <div className={styles.pill} style={{ width: "35%", height: "32px" }} />
          <div className={styles.pill} style={{ width: "65%" }} />
        </div>
        <div className={styles.card}>
          <div className={styles.pill} style={{ width: "50%" }} />
          <div className={styles.pill} style={{ width: "80%" }} />
        </div>
      </div>
    </div>
  );
}

export function FaqPageSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Loading FAQ">
      <div className={styles.shell}>
        <NavSkeleton />
        <div className={styles.card}>
          <div className={styles.pill} style={{ width: "40%", height: "32px" }} />
          <div className={styles.pill} style={{ width: "70%" }} />
        </div>
        <div className={styles.stack}>
          <div className={styles.card}>
            <div className={styles.pill} style={{ width: "60%" }} />
          </div>
          <div className={styles.card}>
            <div className={styles.pill} style={{ width: "55%" }} />
          </div>
          <div className={styles.card}>
            <div className={styles.pill} style={{ width: "65%" }} />
          </div>
        </div>
      </div>
    </div>
  );
}
