"use client";

import { useSyncExternalStore } from "react";
import { JANUARY_WINDOW, januaryOffersActive } from "@/lib/data/januaryOffers2027";

/** Re-checks at the next window edge, so an open tab starts or drops the offers on time. */
function subscribe(onChange: () => void) {
  const now = Date.now();
  const edge = [JANUARY_WINDOW.startsAt, JANUARY_WINDOW.endsAt].map((d) => Date.parse(d)).find((t) => t > now);
  if (!edge || edge - now > 2 ** 31 - 1) return () => {};
  const timer = window.setTimeout(onChange, edge - now + 1000);
  return () => window.clearTimeout(timer);
}

/**
 * False during server render and hydration, then the browser clock decides. Static pages are
 * built before the window opens, so their HTML never holds a price outside January 4–31.
 */
export function useJanuaryOffersActive(): boolean {
  return useSyncExternalStore(subscribe, () => januaryOffersActive(), () => false);
}
