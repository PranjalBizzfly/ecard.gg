"use client";

import { useEffect } from "react";
import { captureUtm } from "@/lib/salesforge/tracking";

/** Stores the first landing page's UTM values for Salesforge leads. Renders nothing. */
export function SalesforgeTracking() {
  useEffect(() => { captureUtm(); }, []);
  return null;
}
