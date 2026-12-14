/**
 * Book a Demo settings. OWNER TO CONFIRM: the business time zone, the bookable days and the
 * slot times. Days are Monday to Saturday as requested; the times are a working default.
 */
export const DEMO = {
  /** IANA zone the slots are fixed in. */
  timeZone: "Asia/Kolkata",
  /** Short name used in "India time (IST)". */
  zoneName: "India",
  zoneAbbr: "IST",
  /** 0 = Sunday … 6 = Saturday. */
  days: [1, 2, 3, 4, 5, 6],
  /** Start times, business time, 24-hour HH:mm. */
  slots: ["10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00"],
  /** Bookable from tomorrow up to this many days ahead. */
  maxDaysAhead: 45,
  path: "/book-a-demo",
};
