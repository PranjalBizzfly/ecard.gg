import type { IconName } from "@/content/types";

export interface NavItem { label: string; href: string; icon?: IconName; desc?: string }
export interface NavGroup { label: string; items: NavItem[]; footer?: NavItem }

export const NAV: NavGroup[] = [
  {
    label: "Product",
    items: [
      { label: "AI Card Scanning", href: "/product/ai-card-scanning", icon: "scan", desc: "Your choice of AI model, reviewed before saving" },
      { label: "Contact Management", href: "/product/contact-management", icon: "users", desc: "Tags, search, merge, CSV, Google Contacts" },
      { label: "Digital Business Card", href: "/product/digital-business-card", icon: "card", desc: "QR, Save-to-contacts, tracked links" },
      { label: "Email & WhatsApp Outreach", href: "/product/email-and-whatsapp-outreach", icon: "send", desc: "Intros that send themselves" },
      { label: "Telegram Bot", href: "/product/telegram-bot", icon: "message", desc: "Snap a card, saved and emailed" },
      { label: "Meeting Memory", href: "/product/meeting-memory", icon: "mic", desc: "Where you met, voice notes, AI summary" },
      { label: "Events & Expos", href: "/product/events-and-expos", icon: "calendar", desc: "Follow up with the whole room" },
      { label: "Link Tracking & Analytics", href: "/product/link-tracking-and-analytics", icon: "chart", desc: "Card, PDF and WhatsApp link opens" },
      { label: "Team & Security", href: "/product/team-and-security", icon: "shield", desc: "Roles, 2FA, audit log, white-label" },
    ],
    footer: { label: "Platform Overview", href: "/product/platform-overview" },
  },
  {
    label: "Solutions",
    items: [
      { label: "Real Estate", href: "/solutions/real-estate", icon: "building" },
      { label: "Events & Expos", href: "/solutions/events-and-expos", icon: "calendar" },
      { label: "Sales Teams", href: "/solutions/sales-teams", icon: "briefcase" },
      { label: "Agencies", href: "/solutions/agencies", icon: "palette" },
      { label: "Startup Founders", href: "/solutions/startup-founders", icon: "zap" },
      { label: "Recruiters", href: "/solutions/recruiters", icon: "users" },
    ],
    footer: { label: "Use Cases", href: "/solutions/use-cases" },
  },
  {
    label: "Integrations",
    items: [
      { label: "Telegram", href: "/integrations/telegram", icon: "message" },
      { label: "WhatsApp", href: "/integrations/whatsapp", icon: "phone" },
      { label: "Gmail", href: "/integrations/gmail", icon: "mail" },
      { label: "Google Contacts", href: "/integrations/google-contacts", icon: "users" },
      { label: "Webhooks", href: "/integrations/webhooks", icon: "webhook" },
      { label: "AI Model Selection", href: "/product/ai-card-scanning/ai-model-selection", icon: "brain" },
    ],
    footer: { label: "Integrations", href: "/integrations" },
  },
  {
    label: "Resources",
    items: [
      { label: "Guides", href: "/resources/guides", icon: "book" },
      { label: "Getting Started", href: "/resources/guides/getting-started", icon: "zap" },
      { label: "Help Center", href: "/resources/help-center", icon: "help" },
      { label: "FAQ", href: "/resources/help-center/faq", icon: "help" },
      { label: "Ask Me Anything", href: "/ama", icon: "help" },
      { label: "Glossary", href: "/resources/glossary", icon: "file" },
      { label: "Mobile Experience", href: "/product/mobile-experience", icon: "smartphone" },
      { label: "Our Other Products", href: "/our-other-products", icon: "grid" },
    ],
    footer: { label: "Resources", href: "/resources" },
  },
];
