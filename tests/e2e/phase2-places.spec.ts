import { expect, test } from "@playwright/test";
import type pg from "pg";
import {
  addPlace,
  connect,
  createTrip,
  resetData,
  setAccessLists,
  signUp,
  type Person,
} from "../db/helpers";
import { installSession, sessionFrom } from "./auth";

test.describe.configure({ mode: "serial" });

let db: pg.Client;
let owner: Person;
let tripId: string;

test.beforeAll(async () => {
  db = await connect();
  await resetData(db);
  await setAccessLists("super@example.test", ["owner@example.test"]);
  owner = await signUp(db, "owner@example.test");
  const trip = await createTrip(owner, "London and Paris");
  tripId = trip.id;
  await addPlace(owner, trip.id, "British Museum");
});

test.afterAll(async () => {
  await db.end();
});

test("owner can save a place from mocked Google search", async ({ page }) => {
  await page.route("**/api/places/autocomplete", async (route) => {
    await route.fulfill({
      json: { suggestions: [{ placeId: "mock-louvre", label: "lou — Louvre (mock)" }] },
    });
  });

  await installSession(page, await sessionFrom(owner));
  await page.goto(`/trips/${tripId}`);
  await page.getByPlaceholder("Search places").fill("lou");
  await page.getByRole("option").click();
  await expect(page.getByText("lou", { exact: false }).first()).toBeVisible({ timeout: 10_000 });
});