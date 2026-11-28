import { createHmac, timingSafeEqual } from "node:crypto";
import { DRUPAL_BASE_URL } from "./drupal";

/**
 * Access to the editors' manual at /manual: only Drupal administrators.
 *
 * The visitor signs in with their Drupal username and password on /manual.
 * The website checks them with Drupal (POST /user/login?_format=json), reads
 * the account's roles from Drupal's answer and, if one of MANUAL_ROLES is
 * there, gives the browser its own signed cookie for MANUAL_SESSION_HOURS.
 * The password is never stored.
 *
 * Environment (.env.local / Vercel):
 *   MANUAL_SESSION_SECRET  required: long random text used to sign the cookie
 *   MANUAL_ROLES           optional: Drupal role machine names, comma separated
 *                          (default "administrator")
 */
export const MANUAL_COOKIE = "jyc_manual";
const SESSION_HOURS = 8;

export type ManualSession = { uid: string; name: string; exp: number };

const secret = () => process.env.MANUAL_SESSION_SECRET ?? "";

/** True when the secret is set, so sign-in can work at all. */
export const manualAuthConfigured = () => secret().length >= 16;

const allowedRoles = () =>
  (process.env.MANUAL_ROLES ?? "administrator")
    .split(",")
    .map((role) => role.trim())
    .filter(Boolean);

const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

/** Cookie value for a signed-in administrator. */
export function createSessionValue(uid: string, name: string): { value: string; maxAge: number } {
  const maxAge = SESSION_HOURS * 3600;
  const payload: ManualSession = { uid, name, exp: Math.floor(Date.now() / 1000) + maxAge };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return { value: `${data}.${sign(data)}`, maxAge };
}

/** The session in this cookie value, or null if missing, forged or expired. */
export function readSession(value: string | undefined): ManualSession | null {
  if (!value || !manualAuthConfigured()) return null;
  const [data, signature] = value.split(".");
  if (!data || !signature) return null;

  const expected = Buffer.from(sign(data));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  try {
    const session = JSON.parse(Buffer.from(data, "base64url").toString()) as ManualSession;
    return session.exp > Date.now() / 1000 ? session : null;
  } catch {
    return null;
  }
}

type DrupalLoginAnswer = {
  current_user?: { uid?: string | number; name?: string; roles?: string[] };
  logout_token?: string;
};

export type LoginResult =
  | { ok: true; uid: string; name: string }
  | { ok: false; reason: "invalid" | "denied" | "unavailable" };

/** Checks the username and password with Drupal and whether the account is an administrator. */
export async function loginWithDrupal(name: string, pass: string): Promise<LoginResult> {
  let res: Response;
  try {
    res = await fetch(`${DRUPAL_BASE_URL}/user/login?_format=json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ name, pass }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return { ok: false, reason: "unavailable" };
  }

  // 400: wrong username or password. 403: blocked account or too many attempts.
  if (res.status === 400 || res.status === 403) return { ok: false, reason: "invalid" };
  if (!res.ok) return { ok: false, reason: "unavailable" };

  const answer = (await res.json().catch(() => ({}))) as DrupalLoginAnswer;
  const user = answer.current_user;

  // We only needed the check: close the Drupal session the sign-in opened.
  const drupalCookie = res.headers.get("set-cookie")?.split(";")[0];
  if (answer.logout_token && drupalCookie) {
    fetch(`${DRUPAL_BASE_URL}/user/logout?_format=json&token=${encodeURIComponent(answer.logout_token)}`, {
      method: "POST",
      headers: { Cookie: drupalCookie },
      cache: "no-store",
    }).catch(() => {});
  }

  if (!user?.uid) return { ok: false, reason: "unavailable" };
  const roles = user.roles ?? [];
  if (!allowedRoles().some((role) => roles.includes(role))) return { ok: false, reason: "denied" };

  return { ok: true, uid: String(user.uid), name: user.name ?? name };
}
