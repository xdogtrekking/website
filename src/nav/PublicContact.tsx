import { siteConfig } from "@/config/site";
import { Icon } from "@/components/Icon";

/** Shop phone, email, address, GST, and site. Read from `siteConfig.contact`. */
export function PublicContact({
  rowClass,
  linesClass,
}: {
  rowClass: string;
  linesClass: string;
}) {
  const { contact } = siteConfig;
  return (
    <>
      <li className={rowClass}>
        <Icon name="phone" size={18} />
        <a href={`tel:${contact.phoneTel}`}>{contact.phoneDisplay}</a>
      </li>
      <li className={rowClass}>
        <Icon name="email" size={18} />
        <a href={`mailto:${contact.email}`}>{contact.email}</a>
      </li>
      <li className={rowClass}>
        <Icon name="map-pin" size={18} />
        <span className={linesClass}>
          {contact.addressLines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      </li>
      <li className={rowClass}>
        <Icon name="receipt" size={18} />
        <span>GST: {contact.gstin}</span>
      </li>
      <li className={rowClass}>
        <Icon name="arrow-right" size={18} />
        <a href={contact.websiteHref} rel="noopener noreferrer">
          {contact.websiteDisplay}
        </a>
      </li>
    </>
  );
}
