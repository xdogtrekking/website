import { ProfileForm } from "@/components/account/ProfileForm";
import styles from "../listing.module.css";

export const metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className={`container ${styles.page} ${styles.walkIn}`}>
      <h1 className={styles.title}>Profile</h1>
      <p className={styles.lead}>Your mobile is verified. Save the rest of your details.</p>
      <ProfileForm />
    </div>
  );
}
