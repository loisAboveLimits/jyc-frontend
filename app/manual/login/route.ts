import { NextResponse, type NextRequest } from "next/server";
import { MANUAL_COOKIE, createSessionValue, loginWithDrupal, manualAuthConfigured } from "@/lib/manualAuth";

/** POST /manual/login — the sign-in form on /manual. See lib/manualAuth.ts. */
export async function POST(request: NextRequest) {
  const back = (error?: string, name?: string) => {
    const url = new URL("/manual", request.url);
    if (error) url.searchParams.set("error", error);
    if (name) url.searchParams.set("name", name);
    return NextResponse.redirect(url, 303);
  };

  if (!manualAuthConfigured()) return back("config");

  const form = await request.formData().catch(() => null);
  const name = String(form?.get("name") ?? "").trim().slice(0, 120);
  const pass = String(form?.get("pass") ?? "");
  if (!name || !pass) return back("invalid", name);

  const result = await loginWithDrupal(name, pass);
  if (!result.ok) return back(result.reason, name);

  const { value, maxAge } = createSessionValue(result.uid, result.name);
  const secure =
    request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  const response = back();
  response.cookies.set(MANUAL_COOKIE, value, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/manual",
    maxAge,
  });
  return response;
}

/** Anything else just goes back to the form. */
export function GET(request: NextRequest) {
  return NextResponse.redirect(new URL("/manual", request.url), 303);
}
