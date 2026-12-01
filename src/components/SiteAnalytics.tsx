"use client";

import { Analytics } from "@vercel/analytics/next";

// only the public customer side is counted; staff visits to the private portals would
// distort the visitor numbers
const PRIVATE_PATHS = ["/kitchen", "/admin", "/login"];

export function SiteAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        const path = new URL(event.url).pathname;
        const isPrivate = PRIVATE_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
        return isPrivate ? null : event;
      }}
    />
  );
}
