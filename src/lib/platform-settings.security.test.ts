import { test } from "node:test";
import assert from "node:assert/strict";

function publicSettingsRequest() {
  const url = process.env['VITE_SUPABASE_URL'];
  const key = process.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  assert.ok(url, "Database URL must be configured for security checks");
  assert.ok(key, "Publishable key must be configured for security checks");
  return {
    url: `${url}/rest/v1/platform_settings`,
    headers: { apikey: key, "Content-Type": "application/json" },
  };
}

test("guests can read the designated payment codes and return terms", async () => {
  const { url, headers } = publicSettingsRequest();
  const response = await fetch(`${url}?select=id,momo_merchant_code,airtel_merchant_code,return_terms_en,return_terms_rw`, { headers });
  assert.equal(response.status, 200);
  const rows = await response.json() as Array<Record<string, unknown>>;
  assert.equal(rows.length, 1);
  const row = rows[0];
  assert.ok(row);
  assert.equal(row['id'], 1);
  for (const field of ['momo_merchant_code', 'airtel_merchant_code', 'return_terms_en', 'return_terms_rw']) {
    assert.equal(typeof row[field], "string");
  }
});

test("guests cannot edit marketplace payment settings", async () => {
  const { url, headers } = publicSettingsRequest();
  const current = await fetch(`${url}?id=eq.1&select=momo_merchant_code`, { headers });
  assert.equal(current.status, 200);
  const rows = await current.json() as Array<{ momo_merchant_code: string }>;
  const row = rows[0];
  assert.ok(row);
  // Re-submit the existing value: an unexpected permission cannot alter data.
  const response = await fetch(`${url}?id=eq.1`, {
    method: "PATCH",
    headers: { ...headers, Prefer: "return=representation" },
    body: JSON.stringify({ momo_merchant_code: row.momo_merchant_code }),
  });
  if (response.ok) {
    assert.deepEqual(await response.json(), [], "Guest edits must affect zero records");
  } else {
    assert.ok(response.status === 401 || response.status === 403, "Guest edits must be denied");
  }
});