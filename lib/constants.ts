export const dashboardNav = [
  { href: "/dashboard", label: "Overview", icon: "gauge" },
  { href: "/dashboard/cars", label: "Mobil", icon: "car" },
  { href: "/dashboard/promos", label: "Promo", icon: "sparkle" },
  { href: "/dashboard/testimonials", label: "Testimoni", icon: "quote" },
  { href: "/dashboard/leads", label: "Leads", icon: "inbox" },
  { href: "/dashboard/whatsapp-clicks", label: "WA Clicks", icon: "clock" },
  { href: "/dashboard/sales", label: "Sales (Admin)", icon: "users", adminOnly: true },
  { href: "/dashboard/admin/sales-unpaid", label: "Sales Unpaid", icon: "clock", adminOnly: true },
  { href: "/dashboard/profile", label: "Profil", icon: "user" }
];

export const transmissionOptions = [
  { value: "AUTOMATIC", label: "Automatic" },
  { value: "MANUAL", label: "Manual" }
] as const;
