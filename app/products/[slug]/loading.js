import Footer from "@/components/Footer";
import { ProductPageSkeleton } from "@/components/LoadingSkeletons";
import Navbar from "@/components/Navbar";
import styles from "./page.module.css";

export default function ProductLoading() {
  return (
    <div className={styles.page}>
      <Navbar variant="subpage" />
      <ProductPageSkeleton />
      <Footer />
    </div>
  );
}
