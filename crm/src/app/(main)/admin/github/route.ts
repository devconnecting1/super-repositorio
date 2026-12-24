import { NextResponse } from "next/server";

import { githubLogin } from "@/lib/admin";
import { GITHUB_STATE_COOKIE, GITHUB_STATE_PATH, startGithubLogin } from "@/server/admin-github";

const TEN_MINUTES = 60 * 10;

/** Manda o administrador ao GitHub. */
export function POST() {
  const config = githubLogin();
  if (!config) return new NextResponse(null, { status: 303, headers: { location: "/admin" } });

  const { url, cookie } = startGithubLogin(config);
  const response = new NextResponse(null, { status: 303, headers: { location: url } });
  response.cookies.set(GITHUB_STATE_COOKIE, cookie, {
    path: GITHUB_STATE_PATH,
    maxAge: TEN_MINUTES,
    // "lax" para o cookie voltar junto quando o GitHub devolver a pessoa para cá.
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
