import { sendWaitingMessages } from "../lib/push-queue";

/** Called by the website right after an order, so the shop hears about it within seconds.
 *  It takes no input and reveals nothing: it only sends what the database has already queued. */
export default async (request: Request) => {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  try {
    await sendWaitingMessages();
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error(error);
    return new Response(null, { status: 500 });
  }
};
