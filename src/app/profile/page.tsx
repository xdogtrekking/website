import { AccountPage, ProfileStatus } from "@/components/account/AccountTabs";
import { ProfileForm } from "@/components/account/ProfileForm";

export const metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <AccountPage current="profile" title="Profile">
      <ProfileStatus />
      <ProfileForm />
    </AccountPage>
  );
}
