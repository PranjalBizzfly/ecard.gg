"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Award } from "lucide-react";

export function AwardsButton({ href }: { href: string }) {
  if (usePathname() === href) return null;
  return <Link href={href} className="awards-fab" aria-label="Awards and Recognition" data-tip="Awards & Recognition"><Award aria-hidden /></Link>;
}
