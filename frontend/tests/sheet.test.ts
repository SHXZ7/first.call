import test from "node:test";
import assert from "node:assert/strict";
import * as sheetHelpers from "../src/sheet.ts";
import {
  timeline,
  encodeSheet,
  decodeSheet,
  validateSheet,
} from "../src/sheet.ts";

const sheet = {
  version: 1 as const,
  title: "A quiet morning — 雨",
  date: "2026-12-15",
  location: "Studio 4",
  callTime: "07:00",
  notes: "",
  scenes: [
    { id: "s1", number: "12A", description: "Late arrival", time: "10:00" },
    { id: "s2", number: "2", description: "Opening", time: "08:00" },
  ],
  cast: [{ id: "c1", name: "Maya", character: "Asha", callTime: "07:30" }],
};

test("creates distinct, shareable scene and cast IDs on HTTP without randomUUID", () => {
  const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  const getRandomValues = globalThis.crypto.getRandomValues.bind(globalThis.crypto);
  Object.defineProperty(globalThis, "crypto", {
    configurable: true,
    value: { getRandomValues },
  });
  try {
    assert.equal(typeof sheetHelpers.createEntryId, "function");
    const ids = Array.from({ length: 500 }, () => sheetHelpers.createEntryId());
    assert.ok(ids.every(id => typeof id === "string" && id.length > 0));
    assert.equal(new Set(ids).size, ids.length);
    const draft = {
      ...sheet,
      scenes: [{ ...sheet.scenes[0], id: ids[0] }],
      cast: [{ ...sheet.cast[0], id: ids[1] }],
    };
    assert.deepEqual(decodeSheet(encodeSheet(draft)), draft);
  } finally {
    Object.defineProperty(globalThis, "crypto", originalCrypto!);
  }
});

test("combines cast calls and scenes chronologically without mutating the draft", () => {
  assert.deepEqual(
    timeline(sheet).map((item) => item.id),
    ["c1", "s2", "s1"],
  );
  assert.equal(sheet.scenes[0].id, "s1");
});

test("keeps unscheduled items after timed entries", () => {
  const draft = {
    ...sheet,
    scenes: [
      { id: "s3", number: "3", description: "", time: "" },
      ...sheet.scenes,
    ],
  };
  assert.equal(timeline(draft).at(-1)?.id, "s3");
});

test("share snapshots preserve Unicode and all sheet details", () => {
  assert.deepEqual(decodeSheet(encodeSheet(sheet)), sheet);
});

test("rejects corrupted links and incompatible or malformed data", () => {
  assert.equal(decodeSheet("broken-link"), null);
  assert.equal(validateSheet({ ...sheet, version: 2 }), false);
  assert.equal(
    validateSheet({
      ...sheet,
      scenes: [{ id: "x", number: "1", description: "x", time: "25:00" }],
    }),
    false,
  );
  assert.equal(validateSheet({ ...sheet, date: "2026-02-31" }), false);
  assert.equal(validateSheet({ ...sheet, cast: null }), false);
});

test("allows empty drafts so work can be saved before it is complete", () => {
  assert.equal(
    validateSheet({ ...sheet, date: "", callTime: "", scenes: [], cast: [] }),
    true,
  );
});

test("rejects null list entries and duplicate IDs without throwing", () => {
  assert.equal(validateSheet({ ...sheet, scenes: [null] }), false);
  assert.equal(
    validateSheet({ ...sheet, cast: [{ ...sheet.cast[0], id: "s1" }] }),
    false,
  );
});

test("accepts legacy sheets and preserves a valid optional location address", () => {
  assert.equal(validateSheet(sheet), true);
  const withAddress = { ...sheet, address: "12 Studio Road, Kochi" };
  assert.deepEqual(decodeSheet(encodeSheet(withAddress)), withAddress);
  assert.equal(validateSheet({ ...sheet, address: 123 }), false);
  assert.equal(validateSheet({ ...sheet, address: "a".repeat(5001) }), false);
});
