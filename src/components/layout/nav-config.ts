export interface NavLink { label: string; href: string; description?: string }
export interface NavItem { label: string; href: string; children?: NavLink[] }

export const NAV: NavItem[] = [
  {
    label: "Tours", href: "/packages",
    children: [
      { label: "All tour packages", href: "/packages", description: "Every journey we offer" },
      { label: "Kerala tours", href: "/packages?category=kerala", description: "Hills, backwaters & coast" },
      { label: "India tours", href: "/packages?category=india", description: "Goa, Rajasthan, Karnataka & more" },
      { label: "Honeymoon", href: "/packages?category=honeymoon" },
      { label: "Family tours", href: "/packages?category=family" },
      { label: "Group tours", href: "/packages?category=group" },
      { label: "Weekend getaways", href: "/packages?category=weekend" },
      { label: "Custom tour", href: "/plan", description: "Build your own route" },
      { label: "Fleet & rentals", href: "/fleet", description: "Travellers, buses & Innova" },
    ],
  },
  {
    label: "Events", href: "/events",
    children: [
      { label: "All celebrations", href: "/events", description: "Complete event management" },
      { label: "Weddings", href: "/events#weddings" },
      { label: "Engagements", href: "/events#engagements" },
      { label: "Baptism & First Communion", href: "/events#baptism-first-communion" },
      { label: "Birthdays", href: "/events#birthdays" },
      { label: "Receptions & anniversaries", href: "/events#receptions-anniversaries" },
      { label: "Catering & Kerala Sadya", href: "/events#catering" },
    ],
  },
  { label: "Destinations", href: "/destinations" },
  { label: "Journal", href: "/#gallery" },
  { label: "Contact", href: "/contact" },
];
