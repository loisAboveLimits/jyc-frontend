import { readFile } from "node:fs/promises";
import path from "node:path";
import type { NextRequest } from "next/server";
import { MANUAL_COOKIE, manualAuthConfigured, readSession } from "@/lib/manualAuth";

/**
 * /manual — the editors' Drupal manual (content/manual.html), for Drupal
 * administrators only. Without a valid sign-in it shows the sign-in form.
 * See lib/manualAuth.ts.
 */
const HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "same-origin",
};

const MESSAGES: Record<string, string> = {
  invalid: "Wrong username or password.",
  denied: "This account isn't a Drupal administrator, so it can't open the manual.",
  unavailable: "Drupal can't be reached right now. Please try again in a moment.",
  config: "Sign-in isn't set up on this website yet (MANUAL_SESSION_SECRET is missing).",
  signedout: "You have signed out.",
};

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function loginPage(message?: string, name = "") {
  const notice = message ? `<p class="msg" role="alert">${escape(message)}</p>` : "";
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Editors' manual · JYC</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&family=El+Messiri:wght@600;700&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(120% 90% at 85% 0%,#1b4a63 0%,transparent 55%),linear-gradient(180deg,#112d45,#06192a);color:#eef3f6;font:16px/1.6 Cairo,Tahoma,Arial,sans-serif}
main{width:100%;max-width:400px;background:rgba(17,45,69,.75);border:1px solid #24405a;border-radius:16px;padding:32px 28px;box-shadow:0 20px 50px rgba(0,0,0,.35)}
main::before{content:"";display:block;height:5px;margin:-32px -28px 24px;border-radius:16px 16px 0 0;background:linear-gradient(90deg,#319cad,#a8935e)}
h1{font:700 30px/1.15 "El Messiri",Cairo,serif;margin:0 0 6px}p{margin:0 0 20px;color:#b8c7d3}
label{display:block;font-weight:600;margin:14px 0 6px}
input{width:100%;height:46px;border-radius:999px;border:1px solid #34546e;background:#0b2236;color:#fff;padding:0 18px;font:inherit}
input:focus{outline:2px solid #319cad;outline-offset:1px}
button{width:100%;height:46px;margin-top:22px;border:0;border-radius:999px;background:#a8935e;color:#fff;font:700 16px Cairo,sans-serif;cursor:pointer}
button:hover{background:#319cad}
.msg{background:rgba(216,105,91,.12);border:1px solid #d8695b;color:#f6c3bb;border-radius:10px;padding:10px 14px}
small{display:block;margin-top:18px;color:#8ea3b4;font-size:13px}
</style></head><body><main>
<h1>Editors' manual</h1><p>Sign in with your Drupal administrator account.</p>${notice}
<form method="post" action="/manual/login">
<label for="name">Username</label><input id="name" name="name" autocomplete="username" required value="${escape(name)}">
<label for="pass">Password</label><input id="pass" name="pass" type="password" autocomplete="current-password" required>
<button type="submit">Sign in</button></form>
<small>Your password is checked by Drupal and isn't stored by the website.</small>
</main></body></html>`;
}

let manualHtml: Promise<string> | undefined;
const getManual = () => (manualHtml ??= readFile(path.join(process.cwd(), "content", "manual.html"), "utf8"));

/** Small "signed in as … · Sign out" bar added to the top of the manual. */
function withAccountBar(html: string, name: string) {
  const bar = `<form method="post" action="/manual/logout" style="position:fixed;right:16px;bottom:16px;z-index:50;margin:0;display:flex;gap:10px;align-items:center;background:#112d45;border:1px solid #24405a;border-radius:999px;padding:6px 6px 6px 16px;font:14px Cairo,sans-serif;color:#b8c7d3;box-shadow:0 8px 24px rgba(0,0,0,.35)" class="no-print">Signed in as ${escape(name)}<button type="submit" style="border:0;border-radius:999px;background:#a8935e;color:#fff;font:700 13px Cairo,sans-serif;padding:6px 14px;cursor:pointer">Sign out</button></form><style>@media print{.no-print{display:none!important}}</style>`;
  return html
    .replace("<head>", '<head>\n<meta name="robots" content="noindex, nofollow">')
    .replace(/<body>/, `<body>\n${bar}`);
}

export async function GET(request: NextRequest) {
  if (!manualAuthConfigured()) {
    return new Response(loginPage(MESSAGES.config), { status: 503, headers: HEADERS });
  }

  const session = readSession(request.cookies.get(MANUAL_COOKIE)?.value);
  if (!session) {
    const error = request.nextUrl.searchParams.get("error") ?? "";
    const name = request.nextUrl.searchParams.get("name") ?? "";
    return new Response(loginPage(MESSAGES[error], name), { status: 401, headers: HEADERS });
  }

  return new Response(withAccountBar(await getManual(), session.name), { headers: HEADERS });
}
