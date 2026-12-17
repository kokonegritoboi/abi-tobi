import { NextResponse } from "next/server";
import { evaluateAndDispatchPushAlerts } from "@/lib/push";

function isAuthorized(req: Request): boolean {
  const secret = process.env.PUSH_CRON_SECRET;
  if (!secret) return true;
  const authHeader = req.headers.get("authorization") || "";
  return authHeader === `Bearer ${secret}`;
}

export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await evaluateAndDispatchPushAlerts();
    return NextResponse.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error en push check";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function GET(req: Request) {
  return POST(req);
}
