import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/require-admin";
import LoginForm from "./LoginForm";
import styles from "./page.module.css";

export const metadata = {
  title: "Admin Login",
  description: "Sign in to manage this store.",
  robots: {
    index: false,
    follow: false,
  },
};

// Renders nothing, and doesn't hold up the form while it checks.
async function SkipIfSignedIn() {
  if (await isAdmin()) redirect("/admin");
  return null;
}

export default function LoginPage() {
  return (
    <div className={styles.page}>
      <Suspense>
        <SkipIfSignedIn />
      </Suspense>

      <main className={styles.main}>
        <LoginForm />
      </main>
    </div>
  );
}
