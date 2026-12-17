import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/push";

export async function GET() {
  const sb = getServerSupabase();
  const { count, error } = await sb
    .from("patitas_push_subscriptions")
    .select("*", { count: "exact", head: true })
    .eq("enabled", true);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ activeCount: count ?? 0 });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { subscription, memberName, userAgent } = body || {};
    const endpoint = subscription?.endpoint;
    const p256dh = subscription?.keys?.p256dh;
    const auth = subscription?.keys?.auth;

    if (!endpoint || !p256dh || !auth) {
      return NextResponse.json({ error: "Suscripción Web Push inválida" }, { status: 400 });
    }

    const sb = getServerSupabase();
    const { error } = await sb.from("patitas_push_subscriptions").upsert(
      {
        endpoint,
        p256dh,
        auth,
        member_name: memberName || "Oscar",
        user_agent: userAgent || null,
        enabled: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "endpoint" }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error inesperado";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const body = await req.json();
    const endpoint = body?.endpoint;
    if (!endpoint) {
      return NextResponse.json({ error: "Falta endpoint" }, { status: 400 });
    }
    const sb = getServerSupabase();
    const { error } = await sb
      .from("patitas_push_subscriptions")
      .delete()
      .eq("endpoint", endpoint);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error inesperado";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
