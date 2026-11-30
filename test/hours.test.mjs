import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { getStatus } from "../src/lib/hours.mjs";

const restaurant = JSON.parse(fs.readFileSync("clients/malhar-dining/site.json", "utf8")).hours;
const banquet = JSON.parse(fs.readFileSync("clients/ivory-courtyard/site.json", "utf8")).hours;

test("restaurant is open during Tuesday lunch in IST", () => {
  const status = getStatus(new Date("2026-03-03T07:30:00Z"), restaurant);
  assert.equal(status.open, true);
  assert.equal(status.today, "tuesday");
  assert.equal(status.closeTime, "3:30 pm");
});

test("restaurant is between shifts on Tuesday afternoon", () => {
  const status = getStatus(new Date("2026-03-03T11:30:00Z"), restaurant);
  assert.equal(status.open, false);
  assert.equal(status.next.when, "today");
  assert.equal(status.next.time, "7:00 pm");
});

test("restaurant skips Monday and names Tuesday", () => {
  const status = getStatus(new Date("2026-03-08T18:10:00Z"), restaurant);
  assert.equal(status.open, false);
  assert.equal(status.today, "sunday");
  assert.equal(status.next.when, "weekday");
  assert.equal(status.next.day, "tuesday");
  assert.equal(status.next.time, "12:30 pm");
});

test("banquet desk is open late morning and shut after 7:30", () => {
  const open = getStatus(new Date("2026-03-04T05:30:00Z"), banquet);
  const shut = getStatus(new Date("2026-03-04T15:30:00Z"), banquet);
  assert.equal(open.open, true);
  assert.equal(open.closeTime, "7:30 pm");
  assert.equal(shut.open, false);
  assert.equal(shut.next.when, "tomorrow");
  assert.equal(shut.next.time, "10:00 am");
});

test("a noon-to-midnight shift is open at 11pm", () => {
  const hours = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((day) => ({
    day,
    shifts: day === "tuesday" ? [{ open: "13:30", close: "00:00" }] : [{ open: "12:00", close: "00:00" }],
  }));
  const late = getStatus(new Date("2026-03-02T17:30:00Z"), hours);
  assert.equal(late.open, true);
  assert.equal(late.today, "monday");
  assert.equal(late.closeTime, "12:00 am");
});

test("overnight shift is open after midnight", () => {
  const hours = [
    { day: "monday", shifts: [] },
    { day: "tuesday", shifts: [] },
    { day: "wednesday", shifts: [] },
    { day: "thursday", shifts: [] },
    { day: "friday", shifts: [{ open: "19:00", close: "01:00" }] },
    { day: "saturday", shifts: [] },
    { day: "sunday", shifts: [] },
  ];
  const late = getStatus(new Date("2026-03-06T17:30:00Z"), hours);
  const after = getStatus(new Date("2026-03-06T19:30:00Z"), hours);
  assert.equal(late.open, true);
  assert.equal(late.closeTime, "1:00 am");
  assert.equal(after.open, false);
});
