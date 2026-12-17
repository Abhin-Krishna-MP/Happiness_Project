import { NextResponse, type NextRequest } from "next/server";

/** Cheap first gate for /admin and /driver. Real validation happens server-side on every page and action. */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const open = pathname === "/admin/login";
  if (!open && !req.cookies.get("hp_admin")?.value) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "no-store");
  return res;
}
export const config = { matcher: ["/admin/:path*", "/driver/:path*"] };
