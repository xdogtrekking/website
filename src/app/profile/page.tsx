import { AccountTabs, ProfileStatus } from "@/components/account/AccountTabs";
import { ProfileForm } from "@/components/account/ProfileForm";
import styles from "../listing.module.css";

export const metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className={`container ${styles.page} ${styles.walkIn}`}>
      <h1 className={styles.title}>Profile</h1>
      <AccountTabs current="profile" />
      <ProfileStatus />
      <ProfileForm />
    </div>
  );
}
