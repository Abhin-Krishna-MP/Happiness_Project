export interface NavLink {
  label: string;
  href: string;
  description?: string;
}

export interface NavItem {
  key: "tours" | "vehicles" | "events" | "destinations" | "journal" | "about" | "contact";
  label: string;
  href: string;
  children?: NavLink[];
}

export const NAV: NavItem[] = [
  {
    key: "tours",
    label: "Tours",
    href: "/packages",
    children: [
      { label: "All tour packages", href: "/packages", description: "Every Kerala & India journey" },
      { label: "Kerala tours", href: "/packages?category=kerala", description: "Backwaters, hills & coastal cliffs" },
      { label: "India tours", href: "/packages?category=india", description: "Goa, Rajasthan, Hampi & more" },
      { label: "Honeymoon escapes", href: "/packages?category=honeymoon", description: "Private retreats & houseboats" },
      { label: "Family journeys", href: "/packages?category=family", description: "Unhurried routes for all ages" },
      { label: "Group tours", href: "/packages?category=group", description: "Coordinated group travel" },
      { label: "Journey builder", href: "/plan", description: "Build a custom stop-by-stop route" },
    ],
  },
  {
    key: "vehicles",
    label: "Vehicles",
    href: "/fleet",
    children: [
      { label: "Explore full fleet", href: "/fleet", description: "Travellers, Urbania, Innova & buses" },
      { label: "12–26 Seater Travellers", href: "/fleet/traveller-17-seater", description: "Group tours & family retreats" },
      { label: "Force Urbania", href: "/fleet/force-urbania", description: "Premium executive cabin" },
      { label: "Toyota Innova", href: "/fleet/toyota-innova", description: "Airport & family transfers" },
      { label: "49-Seater Coach", href: "/fleet/bus-49-seater", description: "Large weddings & institutions" },
      { label: "Trip cost estimator", href: "/#estimator", description: "Indicative route estimate" },
    ],
  },
  {
    key: "events",
    label: "Events",
    href: "/events",
    children: [
      { label: "All celebrations", href: "/events", description: "Complete event management" },
      { label: "Design your celebration", href: "/events#configurator", description: "Interactive concept studio" },
      { label: "Weddings & receptions", href: "/events#weddings", description: "Stage, mandap & guest logistics" },
      { label: "Engagements & baptisms", href: "/events#engagements", description: "Floral & ceremony styling" },
      { label: "Catering & Kerala Sadya", href: "/events#catering", description: "Traditional banana-leaf feasts" },
    ],
  },
  {
    key: "destinations",
    label: "Destinations",
    href: "/destinations",
  },
  {
    key: "journal",
    label: "Journal",
    href: "/journal",
  },
  {
    key: "about",
    label: "About",
    href: "/about",
  },
  {
    key: "contact",
    label: "Contact",
    href: "/contact",
  },
];
