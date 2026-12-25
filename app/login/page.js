import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import LoginForm from "./LoginForm";
import styles from "./page.module.css";

export const metadata = {
  title: "Admin Login — CoffeeMug",
  description: "Sign in to manage CoffeeMug listings.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function LoginPage() {
  return (
    <div className={styles.page}>
      {/* <Navbar variant="subpage" /> */}

      <main className={styles.main}>
        <LoginForm />
      </main>

      {/* <Footer /> */}
    </div>
  );
}
