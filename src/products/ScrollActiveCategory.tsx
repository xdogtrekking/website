"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** On a category URL, wait, then smooth-scroll the selected pill to the centre of the row. */
export function ScrollActiveCategory() {
  const pathname = usePathname();

  useEffect(() => {
    const slug = pathname.match(/\/products\/categories\/([^/]+)\/?$/)?.[1];
    if (!slug) return;

    const timer = window.setTimeout(() => {
      const section = document.getElementById("categories");
      const row = section?.querySelector<HTMLElement>("[data-category-row]");
      const active =
        section?.querySelector<HTMLElement>('[aria-current="page"]') ??
        section?.querySelector<HTMLElement>(`a[href*="/products/categories/${slug}/"]`);
      if (!row || !active) return;

      active.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    }, 500);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
