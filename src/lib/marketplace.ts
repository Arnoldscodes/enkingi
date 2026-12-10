import type { OrderStatus } from "@/lib/types";

/** Flat delivery fee per shop order, Ruyenzi only. */
export const DELIVERY_FEE = 1000;

export type PaymentMethod = "cash_on_delivery" | "mtn_momo" | "airtel_money";
export type PaymentStatus = "not_required" | "pending_verification" | "verified" | "rejected";

export function needsTransactionId(method: string): boolean {
  return method === "mtn_momo" || method === "airtel_money";
}
export function initialPaymentStatus(method: string): PaymentStatus {
  return needsTransactionId(method) ? "pending_verification" : "not_required";
}

/** Four customer-facing steps: Received, Preparing, On the way, Delivered. */
export const DISPLAY_STEPS = ["placed", "preparing", "out_for_delivery", "delivered"] as const;
export function displayStepIndex(status: OrderStatus): number {
  if (status === "placed") return 0;
  if (status === "accepted" || status === "preparing" || status === "ready") return 1;
  if (status === "out_for_delivery") return 2;
  if (status === "delivered") return 3;
  return -1;
}

/** Rwandan phone to wa.me digits: 078… -> 25078…, keeps 250 prefix. */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("250")) return digits;
  if (digits.startsWith("0")) return `250${digits.slice(1)}`;
  return digits.length === 9 ? `250${digits}` : digits;
}
export function whatsappLink(phone: string, message: string): string {
  return `https://wa.me/${whatsappNumber(phone)}?text=${encodeURIComponent(message)}`;
}

export function canReviewOrder(status: string, customerId: string, userId: string | undefined): boolean {
  return status === "delivered" && !!userId && customerId === userId;
}
