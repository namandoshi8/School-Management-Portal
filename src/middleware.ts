import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "./lib/sessionToken";
import { routeAccessMap } from "./lib/settings";

const routes = Object.entries(routeAccessMap);

export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // The sign-in page.
  if (pathname === "/") return NextResponse.next();

  const session = await verifySessionToken(
    req.cookies.get(SESSION_COOKIE)?.value
  );
  if (!session) return NextResponse.redirect(new URL("/", req.url));

  const match = routes.find(
    ([route]) => pathname === route || pathname.startsWith(`${route}/`)
  );
  if (match && !match[1].includes(session.role)) {
    return NextResponse.redirect(new URL(`/${session.role}`, req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
