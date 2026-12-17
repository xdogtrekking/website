import { AccountTabs, SettingsSignOut } from "@/components/account/AccountTabs";
import styles from "../listing.module.css";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className={`container ${styles.page} ${styles.walkIn}`}>
      <h1 className={styles.title}>Settings</h1>
      <AccountTabs current="settings" />
      <SettingsSignOut />
    </div>
  );
}
