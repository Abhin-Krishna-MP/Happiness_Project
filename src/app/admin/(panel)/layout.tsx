import Link from "next/link";
import { LayoutDashboard, Inbox, CalendarCheck, Car, Users, Route, PartyPopper, Wallet, ScrollText, LogOut, IdCard, ListChecks, Trash2, Search, MessageSquareText, BarChart3, MapPin, Globe } from "lucide-react";
import { can, type Permission } from "@/lib/permissions";
import { requireUser } from "@/server/auth/session";
import { isStaff } from "@/lib/permissions";
import { redirect } from "next/navigation";
import { logoutAction } from "../actions";

export const dynamic = "force-dynamic";
const NAV: { href: string; label: string; perm: Permission; icon: typeof Inbox }[] = [
  { href: "/admin", label: "Dashboard", perm: "dashboard.view", icon: LayoutDashboard },
  { href: "/admin/enquiries", label: "Enquiries", perm: "enquiries.read", icon: Inbox },
  { href: "/admin/bookings", label: "Bookings", perm: "bookings.read", icon: CalendarCheck },
  { href: "/admin/fleet", label: "Fleet & calendar", perm: "fleet.read", icon: Car },
  { href: "/admin/drivers", label: "Drivers", perm: "drivers.read", icon: IdCard },
  { href: "/admin/customers", label: "Customers", perm: "customers.read", icon: Users },
  { href: "/admin/packages", label: "Packages", perm: "packages.read", icon: Route },
  { href: "/admin/destinations", label: "Destinations", perm: "packages.read", icon: MapPin },
  { href: "/admin/events", label: "Events", perm: "events.read", icon: PartyPopper },
  { href: "/admin/content", label: "Site & Hero", perm: "settings.write", icon: Globe },
  { href: "/admin/reports", label: "Reports", perm: "reports.read", icon: BarChart3 },
  { href: "/admin/finance", label: "Finance", perm: "finance.read", icon: Wallet },
  { href: "/admin/templates", label: "Templates", perm: "enquiries.write", icon: MessageSquareText },
  { href: "/admin/tasks", label: "Follow-ups", perm: "tasks.write", icon: ListChecks },
  { href: "/admin/recycle", label: "Recycle bin", perm: "recycle.manage", icon: Trash2 },
  { href: "/admin/audit", label: "Audit log", perm: "audit.read", icon: ScrollText },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!isStaff(user.role)) redirect("/driver");
  const items = NAV.filter((n) => can(user.role, n.perm));
  return (
    <div className="min-h-screen bg-ivory md:flex">
      <aside className="bg-emerald text-ivory md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0">
        <div className="flex items-center justify-between px-4 py-3 md:block md:py-6">
          <p className="font-display text-2xl leading-none">Happiness <span className="text-gold">Projects</span></p>
          <p className="hidden text-xs text-ivory/60 md:mt-1 md:block">Admin</p>
        </div>
        <form action="/admin/search" role="search" className="hidden px-3 pb-3 md:block"><label className="relative block"><span className="sr-only">Search</span><Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ivory/50" aria-hidden /><input name="q" placeholder="Search…" className="h-9 w-full rounded-lg bg-white/10 pl-8 pr-2 text-sm text-white placeholder:text-ivory/50 outline-none focus:bg-white/20" /></label></form>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:overflow-visible md:pb-0">
          {items.map((n) => (
            <Link key={n.href} href={n.href} className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-ivory/85 hover:bg-white/10 hover:text-white">
              <n.icon className="h-4 w-4" aria-hidden />{n.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 p-4 text-xs md:absolute md:bottom-0 md:block md:w-60">
          <p className="font-semibold">{user.name}</p>
          <p className="text-ivory/60">{user.role.replace("_", " ").toLowerCase()}</p>
          <Link href="/admin/account" className="mt-2 inline-block text-ivory/80 hover:text-white">My account</Link>
          <form action={logoutAction}><button className="mt-3 inline-flex items-center gap-1.5 text-gold hover:underline"><LogOut className="h-3.5 w-3.5" />Sign out</button></form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
