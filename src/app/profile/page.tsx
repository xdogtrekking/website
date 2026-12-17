import { AccountTabs, ProfileStatus } from "@/components/account/AccountTabs";
import frame from "@/components/account/AccountTabs.module.css";
import { ProfileForm } from "@/components/account/ProfileForm";
import styles from "../listing.module.css";

export const metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={frame.frame}>
        <AccountTabs current="profile" />
        <div className={frame.body}>
          <h1 className={styles.title}>Profile</h1>
          <ProfileStatus />
          <ProfileForm />
        </div>
      </div>
    </div>
  );
}
