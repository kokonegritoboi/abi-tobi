import { NextResponse } from "next/server";
import {
  getServerSupabase,
  sendPushToSubscriptions,
  StoredSubscription,
} from "@/lib/push";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const endpoint = body?.endpoint as string | undefined;

    const sb = getServerSupabase();
    let query = sb
      .from("patitas_push_subscriptions")
      .select("id, endpoint, p256dh, auth, member_name, enabled")
      .eq("enabled", true);

    if (endpoint) {
      query = query.eq("endpoint", endpoint);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const subs = (data || []) as StoredSubscription[];
    if (subs.length === 0) {
      return NextResponse.json(
        { error: "No hay ningún dispositivo suscrito todavía" },
        { status: 404 }
      );
    }

    const res = await sendPushToSubscriptions(subs, {
      title: "Abi & Tobi · Alertas activas",
      body: "Listo: recibirás avisos 10 min antes de pipí, al despertar, post-comida y 15 min antes de comer.",
      tag: "abi-tobi-test",
      url: "/",
    });

    return NextResponse.json({ ok: true, ...res });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Error al enviar prueba";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
