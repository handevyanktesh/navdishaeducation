import assert from "node:assert/strict";
import test from "node:test";
import { getMobileAccessOutcome, isApprovedMobileUser } from "./index.ts";

test("active student enters student home", () => {
  assert.equal(getMobileAccessOutcome({ role: "student", status: "active" }), "student");
  assert.equal(isApprovedMobileUser({ role: "student", status: "active" }), true);
});

test("active teacher enters teacher home", () => {
  assert.equal(getMobileAccessOutcome({ role: "teacher", status: "active" }), "teacher");
  assert.equal(isApprovedMobileUser({ role: "teacher", status: "active" }), true);
});

test("pending status maps to pending", () => {
  assert.equal(getMobileAccessOutcome({ role: "pending", status: "pending" }), "pending");
  assert.equal(getMobileAccessOutcome({ role: "student", status: "pending" }), "pending");
  assert.equal(getMobileAccessOutcome({ role: "teacher", status: "pending" }), "pending");
  assert.equal(isApprovedMobileUser({ role: "student", status: "pending" }), false);
});

test("rejected status maps to rejected", () => {
  assert.equal(getMobileAccessOutcome({ role: "pending", status: "rejected" }), "rejected");
  assert.equal(getMobileAccessOutcome({ role: "student", status: "rejected" }), "rejected");
  assert.equal(isApprovedMobileUser({ role: "student", status: "rejected" }), false);
});

test("suspended status maps to suspended", () => {
  assert.equal(getMobileAccessOutcome({ role: "student", status: "suspended" }), "suspended");
  assert.equal(getMobileAccessOutcome({ role: "teacher", status: "suspended" }), "suspended");
  assert.equal(isApprovedMobileUser({ role: "teacher", status: "suspended" }), false);
});

test("admin role maps to admin regardless of status", () => {
  assert.equal(getMobileAccessOutcome({ role: "admin", status: "active" }), "admin");
  assert.equal(getMobileAccessOutcome({ role: "admin", status: "pending" }), "admin");
  assert.equal(isApprovedMobileUser({ role: "admin", status: "active" }), false);
});

test("missing, unknown, or malformed values fail closed to missing", () => {
  assert.equal(getMobileAccessOutcome(null), "missing");
  assert.equal(getMobileAccessOutcome(undefined), "missing");
  assert.equal(getMobileAccessOutcome("bad"), "missing");
  assert.equal(getMobileAccessOutcome({}), "missing");
  assert.equal(getMobileAccessOutcome({ role: "pending", status: "active" }), "missing");
  assert.equal(getMobileAccessOutcome({ role: "superadmin", status: "active" }), "missing");
  assert.equal(getMobileAccessOutcome({ role: "student", status: "approved" }), "missing");
  assert.equal(getMobileAccessOutcome({ role: 123, status: "active" }), "missing");
});
