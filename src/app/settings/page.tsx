import { AccountTabs, SettingsSignOut } from "@/components/account/AccountTabs";
import frame from "@/components/account/AccountTabs.module.css";
import styles from "../listing.module.css";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className={`container ${styles.page}`}>
      <div className={frame.frame}>
        <AccountTabs current="settings" />
        <div className={frame.body}>
          <h1 className={styles.title}>Settings</h1>
          <SettingsSignOut />
        </div>
      </div>
    </div>
  );
}
