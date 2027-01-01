import { PUSH_PUBLIC_KEY } from "../../src/lib/pushKey";
import { sendPush, type Device } from "./web-push";

// Same public address and key as the website itself (see .env). Neither is a secret.
const DATABASE_URL =
  process.env["VITE_SUPABASE_URL"] ??
  "https://c--ed25e20d-ece3-4fa1-b830-e49d742bc872-prod.lovable.cloud";
const DATABASE_KEY =
  process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? "sb_publishable_4n51BfibsfUdMr8YYnLT3w_b9KO5zDD";

interface QueuedMessage {
  id: string;
  kind: "order" | "weekly" | "test";
  order_number: string | null;
  total: number | null;
  devices: (Device & { lang: Language })[];
}

type Language = "rw" | "en";

/** What shop owners see, in the language they use on eNkingi.
 *  Customer names and phone numbers are never included. */
export function messageFor(
  item: Pick<QueuedMessage, "kind" | "order_number" | "total">,
  lang: Language,
) {
  const en = lang === "en";
  if (item.kind === "order") {
    const total = Math.round(Number(item.total ?? 0)).toLocaleString("en-US");
    return {
      lang,
      title: en ? "You have a new customer!" : "Wabonye umukiriya mushya!",
      body: en
        ? `Order ${item.order_number}: RWF ${total}. Tap to see it.`
        : `Ibyatumijwe ${item.order_number}: RWF ${total}. Kanda hano ubirebe.`,
      url: "/seller/orders",
      tag: `order-${item.order_number}`,
    };
  }
  if (item.kind === "weekly") {
    return {
      lang,
      title: en ? "Check your shop" : "Reba ku iduka ryawe",
      body: en
        ? "Add what's missing and what you've just stocked, and update your prices."
        : "Ongeramo ibibura n'ibyo waranguye, kandi uvugurure ibiciro.",
      url: "/seller/products",
      tag: "weekly",
    };
  }
  return {
    lang,
    title: en ? "It works!" : "Byakunze!",
    body: en
      ? "You'll get a message here when a customer buys from your shop."
      : "Uzajya umenyeshwa hano igihe umukiriya aguze mu iduka ryawe.",
    url: "/seller",
    tag: "test",
  };
}

async function call<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const response = await fetch(`${DATABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: DATABASE_KEY, "content-type": "application/json" },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw new Error(`${name} failed: ${response.status} ${(await response.text()).slice(0, 200)}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Sends everything that is waiting. Safe to call at any time: nothing waiting means nothing sent. */
export async function sendWaitingMessages(): Promise<void> {
  const secret = process.env["PUSH_SERVER_SECRET"];
  const privateKey = process.env["VAPID_PRIVATE_KEY"];
  if (!secret || !privateKey)
    throw new Error("PUSH_SERVER_SECRET or VAPID_PRIVATE_KEY is missing in Netlify");
  const keys = {
    publicKey: PUSH_PUBLIC_KEY,
    privateKey,
    subject: "mailto:enkingientreprise@gmail.com",
  };

  const queue = await call<QueuedMessage[]>("claim_push_batch", { _secret: secret });
  if (!queue.length) return;
  const sent: string[] = [];
  const gone: string[] = [];
  await Promise.all(
    queue.map(async (item) => {
      const results = await Promise.all(
        item.devices.map(async (device) => {
          const result = await sendPush(
            device,
            JSON.stringify(messageFor(item, device.lang)),
            keys,
          );
          if (result === "gone") gone.push(device.endpoint);
          return result;
        }),
      );
      // Done once any device has it, or when no device is left to try.
      if (results.includes("sent") || results.every((result) => result === "gone"))
        sent.push(item.id);
    }),
  );
  await call("finish_push_batch", { _secret: secret, _sent: sent, _gone: gone });
}
