import { NextResponse, type NextRequest } from "next/server";
import { MANUAL_COOKIE } from "@/lib/manualAuth";

/** POST /manual/logout — ends the manual session. */
export function POST(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/manual?error=signedout", request.url), 303);
  response.cookies.set(MANUAL_COOKIE, "", { path: "/manual", maxAge: 0 });
  return response;
}
