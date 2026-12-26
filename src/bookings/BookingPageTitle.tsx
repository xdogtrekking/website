import Link from "next/link";
import { Icon } from "@/components/Icon";
import listing from "@/app/listing.module.css";
import styles from "./CustomerBooking.module.css";

/** Title row with a back icon. Chrome stays on the first paint. */
export function BookingPageTitle({
  title,
  href,
  label,
}: {
  title: string;
  href: string;
  label: string;
}) {
  return (
    <div className={styles.pageHeading}>
      <Link href={href} className={styles.pageBack} aria-label={label}>
        <Icon name="chevron-left" />
      </Link>
      <h1 className={`${listing.title} ${styles.pageTitle}`}>{title}</h1>
    </div>
  );
}
