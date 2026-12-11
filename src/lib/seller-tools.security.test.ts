import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const safeguards = readFileSync(new URL("../../drizzle/migrations/0011_protect_pro_trial_and_pending_payments.sql", import.meta.url), "utf8");

test("a shop can claim its 30-day trial only once through an atomic conditional upsert", () => {
  assert.match(safeguards, /now\(\) \+ interval '30 days'/);
  assert.match(safeguards, /ON CONFLICT \(seller_id\) DO UPDATE[\s\S]*WHERE NOT shop_plans\.trial_used\s+RETURNING pro_until INTO until/);
  assert.match(safeguards, /IF NOT FOUND THEN RAISE EXCEPTION 'The free trial has already been used'/);
});

test("the database enforces at most one pending Pro payment per shop", () => {
  assert.match(safeguards, /CREATE UNIQUE INDEX plan_payments_one_pending_per_shop ON public\.plan_payments \(seller_id\) WHERE status = 'pending_verification'/);
});

function publicRequest() {
  const url = process.env['VITE_SUPABASE_URL'];
  const key = process.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  assert.ok(url);
  assert.ok(key);
  return { url: `${url}/rest/v1`, headers: { apikey: key, "Content-Type": "application/json" } };
}

test("guests cannot read any seller tools or Pro payment records", async () => {
  const { url, headers } = publicRequest();
  for (const table of ["shop_plans", "plan_payments", "shop_sales", "shop_sale_items", "credit_customers", "credit_entries"]) {
    const response = await fetch(`${url}/${table}?select=*&limit=1`, { headers });
    if (response.ok) {
      assert.deepEqual(await response.json(), [], `${table} must expose zero records to guests`);
    } else {
      assert.ok(response.status === 401 || response.status === 403, `${table} must deny guest reads, got ${response.status}`);
    }
  }
});

test("guests cannot start a Pro trial", async () => {
  const { url, headers } = publicRequest();
  const response = await fetch(`${url}/rpc/start_pro_trial`, {
    method: "POST", headers,
    body: JSON.stringify({ _seller_id: "00000000-0000-0000-0000-000000000000" }),
  });
  assert.ok(response.status === 401 || response.status === 403, `Guest trials must be denied, got ${response.status}`);
});