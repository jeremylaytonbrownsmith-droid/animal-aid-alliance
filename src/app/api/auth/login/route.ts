import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { parseArea } from "@/lib/auth/sign-in-area";
import { createSessionToken, SESSION_COOKIE } from "@/lib/auth/session";
import { rollDemoDayForward } from "@/lib/demo/roll-demo-day";

export async function POST(request: Request) {
  const formData = await request.formData();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const errorRedirect = (message: string) => {
    const url = new URL("/login", request.url);
    url.searchParams.set("as", parseArea(formData.get("as")));
    url.searchParams.set("error", message);
    return NextResponse.redirect(url, 303);
  };

  if (!email || !password) {
    return errorRedirect("Email and password are required");
  }

  const user = await prisma.appUser.findUnique({ where: { email } });
  if (!user || !user.active || !verifyPassword(password, user.passwordHash)) {
    // Same message either way — never reveal whether the email exists.
    return errorRedirect("Invalid email or password");
  }

  await rollDemoDayForward(user.id);

  const response = NextResponse.redirect(new URL("/", request.url), 303);
  response.cookies.set(SESSION_COOKIE, createSessionToken(user.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 60 * 60,
  });
  return response;
}
