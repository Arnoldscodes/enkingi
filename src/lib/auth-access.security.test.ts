import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

const signupSafety = readFileSync(
  new URL("../../drizzle/migrations/0012_remove_signup_admin_auto_grant.sql", import.meta.url),
  "utf8",
);

test("new accounts no longer receive admin through signup triggers", () => {
  for (const trigger of ["on_auth_user_created_grant_enkingi_admin", "on_auth_user_confirmed_grant_enkingi_admin"]) {
    assert.match(signupSafety, new RegExp(`DROP TRIGGER IF EXISTS ${trigger} ON auth\\.users`));
  }
  assert.match(signupSafety, /DROP FUNCTION IF EXISTS public\.grant_admin_for_enkingi_email\(\)/);
});

function publicRequest() {
  const url = process.env['VITE_SUPABASE_URL'];
  const key = process.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  assert.ok(url, "Database URL must be configured for security checks");
  assert.ok(key, "Publishable key must be configured for security checks");
  return { url: `${url}/rest/v1`, headers: { apikey: key, "Content-Type": "application/json" } };
}

test("products and categories remain readable without signing in", async () => {
  const { url, headers } = publicRequest();
  for (const table of ["products", "categories"]) {
    const response = await fetch(`${url}/${table}?select=id&limit=1`, { headers });
    assert.equal(response.status, 200, `${table} must remain public`);
    assert.ok(Array.isArray(await response.json()));
  }
});

test("guests cannot read roles or assign themselves admin", async () => {
  const { url, headers } = publicRequest();
  const read = await fetch(`${url}/user_roles?select=user_id,role&limit=1`, { headers });
  if (read.ok) {
    assert.deepEqual(await read.json(), [], "Guest role reads must return no records");
  } else {
    assert.ok(read.status === 401 || read.status === 403, `Guest role reads must be denied, got ${read.status}`);
  }

  const write = await fetch(`${url}/user_roles`, {
    method: "POST",
    headers,
    body: JSON.stringify({ user_id: randomUUID(), role: "admin" }),
  });
  assert.ok(write.status === 401 || write.status === 403, `Guest admin assignment must be denied, got ${write.status}`);
});
