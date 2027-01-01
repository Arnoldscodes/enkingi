import { sendWaitingMessages } from "../lib/push-queue";

/** Every hour: sends anything that was missed, and the Monday morning reminder to check the shop. */
export default async () => {
  await sendWaitingMessages();
};

export const config = { schedule: "@hourly" };
