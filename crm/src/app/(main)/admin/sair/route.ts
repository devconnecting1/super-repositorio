import { NextResponse } from "next/server";

import { ADMIN_VIEW_COOKIE } from "@/lib/access";
import { ADMIN_COOKIE } from "@/lib/admin";

export function POST() {
  const response = new NextResponse(null, { status: 303, headers: { location: "/dashboard/default" } });
  response.cookies.delete(ADMIN_COOKIE);
  response.cookies.delete(ADMIN_VIEW_COOKIE);
  return response;
}
