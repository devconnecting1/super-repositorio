import { NextResponse } from "next/server";

import { PRESENTATION_COOKIE } from "@/lib/presentation";

export function POST() {
  const response = new NextResponse(null, { status: 303, headers: { location: "/dashboard/default" } });
  response.cookies.delete(PRESENTATION_COOKIE);
  return response;
}
