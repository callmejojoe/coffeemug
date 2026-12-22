import BackToTop from "@/components/BackToTop";
import CartView from "@/components/CartView";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import styles from "./page.module.css";

export const metadata = {
  title: "Your Cart — CoffeeMug",
  description: "Review items saved on your device and order via WhatsApp.",
};

export default function CartPage() {
  return (
    <div className={styles.page}>
      <Navbar variant="cart" />

      <main>
        <CartView />
      </main>

      <Footer />

      <BackToTop />
    </div>
  );
}
