import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const FORCE_CHANGE_COOKIE = "gigsona:force-pw-change";

// Paths allowed even when force-change is active
const ALLOW_PREFIXES = [
    "/change-password",
    "/api/auth",
    "/_next",
    "/favicon.ico",
    "/icon.png",
];

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Always let these through
    if (ALLOW_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
        return NextResponse.next();
    }

    const forceChange = request.cookies.get(FORCE_CHANGE_COOKIE);
    if (forceChange?.value === "1") {
        const url = request.nextUrl.clone();
        url.pathname = "/change-password";
        return NextResponse.redirect(url);
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        // Run on everything except static assets and image optimisation
        "/((?!_next/static|_next/image|favicon\\.ico|icon\\.png).*)",
    ],
};
