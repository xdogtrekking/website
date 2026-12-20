"use client";

import { usePathname } from "next/navigation";
import { NavDates } from "./NavDates";

function hasCategoryRow(path: string): boolean {
  return path === "/" || path === "/products/" || path.startsWith("/products/categories/");
}

/** Phone date bar for pages that do not already place the control under the category row. */
export function MobileNavDates() {
  const path = usePathname() || "/";
  if (hasCategoryRow(path)) return null;
  return <NavDates place="page" />;
}
