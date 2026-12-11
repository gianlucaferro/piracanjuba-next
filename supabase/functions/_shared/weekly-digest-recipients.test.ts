/// <reference lib="deno.ns" />

import { selectDigestRecipients } from "./weekly-digest-recipients.ts";

function assertEquals(actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    );
  }
}

Deno.test("sends once per normalized address and prefers a verified row", () => {
  const unverified = {
    id: "a",
    email: "same@example.com",
    is_verified: false,
  };
  const verified = {
    id: "b",
    email: " Same@Example.com ",
    is_verified: true,
  };
  const expected = [{ ...verified, email: "Same@Example.com" }];

  assertEquals(selectDigestRecipients([unverified, verified]), expected);
  assertEquals(selectDigestRecipients([verified, unverified]), expected);
  assertEquals(verified.email, " Same@Example.com ");
});

Deno.test("deduplicates identical unverified rows with a stable tie-breaker", () => {
  const first = { id: "a", email: "same@example.com", is_verified: false };
  const second = { ...first, id: "b" };

  assertEquals(selectDigestRecipients([first, second]), [first]);
  assertEquals(selectDigestRecipients([second, first]), [first]);
});

Deno.test("keeps a unique unverified recipient and does not collapse aliases", () => {
  const rows = [
    { id: "a", email: "alerts@example.com", is_verified: false },
    { id: "b", email: "alerts+local@example.com", is_verified: null },
  ];

  assertEquals(selectDigestRecipients(rows), rows);
});

Deno.test("returns no recipients for an empty active subscription list", () => {
  assertEquals(selectDigestRecipients([]), []);
});
