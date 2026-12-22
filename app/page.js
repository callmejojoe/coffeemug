import { Suspense } from "react";
import BackToTop from "@/components/BackToTop";
import CatalogSection from "@/components/CatalogSection";
import Footer from "@/components/Footer";
import HeroSlideshow from "@/components/HeroSlideshow";
import { CatalogSkeleton } from "@/components/LoadingSkeletons";
import Navbar from "@/components/Navbar";
import { getAvailableProducts } from "@/lib/queries";
import styles from "./page.module.css";

async function CatalogLoader() {
  const products = await getAvailableProducts();
  return <CatalogSection products={products} />;
}

export default function HomePage() {
  return (
    <div className={styles.page}>
      <Navbar variant="home" />

      <HeroSlideshow />

      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogLoader />
      </Suspense>

      <Footer />

      <BackToTop />
    </div>
  );
}
