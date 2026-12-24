import { expect, test } from "@playwright/test";
import type pg from "pg";
import { connect, createTrip, resetData, setAccessLists, signUp, type Person } from "../db/helpers";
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
});

test.afterAll(async () => {
  await db.end();
});

test("owner sees Notes tab and getting-around template", async ({ page }) => {
  await installSession(page, await sessionFrom(owner));
  await page.goto(`/trips/${tripId}`);
  await page.getByRole("tab", { name: "Notes" }).click();
  await expect(page.getByText("Getting around")).toBeVisible();
  await expect(page.getByText("Trip note")).toBeVisible();
  const mediaDir = process.env.PHASE3_MEDIA_DIR;
  if (mediaDir) {
    await page.screenshot({ path: `${mediaDir}/notes-tab-getting-around.png`, fullPage: false });
  }
});