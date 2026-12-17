import { LoginForm } from "@/components/account/LoginForm";
import styles from "../listing.module.css";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className={`container ${styles.page} ${styles.walkIn}`}>
      <h1 className={styles.title}>Log in</h1>
      <p className={styles.lead}>Use your mobile number. We will send a code.</p>
      <LoginForm />
    </div>
  );
}
