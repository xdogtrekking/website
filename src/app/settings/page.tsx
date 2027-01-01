import { AccountPage, SettingsSignOut } from "@/components/account/AccountTabs";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <AccountPage current="settings" title="Settings">
      <SettingsSignOut />
    </AccountPage>
  );
}
