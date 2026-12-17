/** Brand, contact, and nav. Do not hardcode these in components. */
export const siteConfig = {
  brand: {
    name: "XDog Trekking",
    shortName: "XD Outdoor Gears",
    tagline: "Gear for the trail, ready when you are",
  },
  contact: {
    phoneDisplay: "+91 00000 00000",
    phoneTel: "+910000000000",
    email: "hello@xdogtrekking.com",
    addressLines: ["XDog Trekking", "Address TBD — set in site config", "India"],
    /** Temporary walk-in order handoff. Published shop phone on xdogtrekking.com. */
    whatsappE164: "919945555897",
  },
  nav: [
    { label: "Rent", href: "/#categories" },
    { label: "Buy", href: "/category/buy/" },
    { label: "Guides", href: "/guides/" },
    { label: "Contact", href: "/contact/" },
  ],
} as const;
