"use client";

import { useLayoutEffect, type ReactNode } from "react";

/** Product pages always paint from the top, including links from a scrolled home row. */
export default function ProductTemplate({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return children;
}
