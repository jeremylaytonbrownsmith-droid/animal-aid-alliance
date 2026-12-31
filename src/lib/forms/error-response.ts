import { NextResponse } from "next/server";

/** Answers a request that can't go ahead. Someone submitting a form in the
 * browser goes back to the page they were on with the message at the top
 * (or to sign-in, if their session ended). Anything else gets JSON. */
export function errorResponse(request: Request, message: string, status: number): NextResponse {
  if (!request.headers.get("accept")?.includes("text/html")) {
    return NextResponse.json({ error: message }, { status });
  }
  if (status === 401) {
    return redirectTo(request, "/login", "Please sign in again to continue");
  }
  return redirectTo(request, refererPath(request), message);
}

function redirectTo(request: Request, path: string, message: string) {
  const url = new URL(path, request.url);
  url.searchParams.set("error", message);
  return NextResponse.redirect(url, 303);
}

/** Path only: the redirect always stays on this site. */
function refererPath(request: Request): string {
  try {
    const path = new URL(request.headers.get("referer") ?? "").pathname;
    return path.startsWith("//") ? "/board" : path;
  } catch {
    return "/board";
  }
}
