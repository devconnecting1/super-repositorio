import { NextResponse } from "next/server";

import { ADMIN_VIEW_COOKIE } from "@/lib/access";
import { ADMIN_COOKIE, ADMIN_RETURN_COOKIE } from "@/lib/admin";
import { PRESENTATION_COOKIE } from "@/lib/presentation";

export function POST() {
  const response = new NextResponse(null, { status: 303, headers: { location: "/dashboard/default" } });
  response.cookies.delete(ADMIN_COOKIE);
  response.cookies.delete(ADMIN_VIEW_COOKIE);
  response.cookies.delete(ADMIN_RETURN_COOKIE);
  response.cookies.delete(PRESENTATION_COOKIE);
  return response;
}
