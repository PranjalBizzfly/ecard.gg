import { makeContactHandler } from "@/lib/contact-handler";

// Room for the Salesforge retry window (1 try + 3 retries, up to ~76 s), run after the
// response with after(). Retries are in memory: a deploy during that window loses them,
// and the lead is then logged as NOT delivered.
export const maxDuration = 90;

export const POST = makeContactHandler();
