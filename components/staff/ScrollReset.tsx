"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Client-side navigations can keep the previous scroll offset; start every console page at the top. */
export default function ScrollReset() {
  const pathname = usePathname();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
