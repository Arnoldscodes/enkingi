import { test } from "node:test";
import assert from "node:assert/strict";
import { canReviewOrder, DELIVERY_FEE, displayStepIndex, initialPaymentStatus, whatsappNumber } from "./marketplace";
import { formatRWF } from "./format";

test("delivery fee defaults to RWF 1,000", () => assert.equal(DELIVERY_FEE, 1000));
test("prices read RWF 6,000", () => assert.equal(formatRWF(6000), "RWF 6,000"));
test("MoMo and Airtel payments start pending verification", () => {
  assert.equal(initialPaymentStatus("mtn_momo"), "pending_verification");
  assert.equal(initialPaymentStatus("airtel_money"), "pending_verification");
  assert.equal(initialPaymentStatus("cash_on_delivery"), "not_required");
});
test("accepted and ready show as Preparing", () => {
  assert.equal(displayStepIndex("accepted"), 1);
  assert.equal(displayStepIndex("ready"), 1);
  assert.equal(displayStepIndex("out_for_delivery"), 2);
});
test("local phone becomes WhatsApp number", () => assert.equal(whatsappNumber("0791 861 439"), "250791861439"));

test("only the buyer can review after delivery", () => {
  assert.equal(canReviewOrder("preparing", "buyer", "buyer"), false);
  assert.equal(canReviewOrder("delivered", "buyer", "buyer"), true);
  assert.equal(canReviewOrder("delivered", "buyer", "another-buyer"), false);
  assert.equal(canReviewOrder("delivered", "buyer", undefined), false);
});
