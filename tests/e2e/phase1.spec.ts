import { expect, test } from "@playwright/test";
import type pg from "pg";
import {
  addPlace,
  connect,
  createTrip,
  invite,
  resetData,
  setAccessLists,
  signUp,
  type Person,
} from "../db/helpers";
import { installSession, sessionFrom } from "./auth";

test.describe.configure({ mode: "serial" });

let db: pg.Client;
let owner: Person;
let editor: Person;
let viewer: Person;
let stranger: Person;
let tripId: string;

test.beforeAll(async () => {
  db = await connect();
  await resetData(db);
  await setAccessLists("super@example.test", ["owner@example.test"]);
  owner = await signUp(db, "owner@example.test");
  editor = await signUp(db, "editor@example.test");
  viewer = await signUp(db, "viewer@example.test");
  stranger = await signUp(db, "stranger@example.test");
  const trip = await createTrip(owner, "London and Paris");
  tripId = trip.id;
  await invite(owner, tripId, editor.email, "editor");
  await invite(owner, tripId, viewer.email, "viewer");
  await addPlace(owner, tripId, "British Museum");
});

test.afterAll(async () => {
  await db.end();
});

test.beforeEach(async ({ page }) => {
  await page.route("**/maps.googleapis.com/**", (route) => route.abort());
  await page.route("**/maps.gstatic.com/**", (route) => route.abort());
});

test("signed-out visitors are sent to sign-in", async ({ page }) => {
  const response = await page.goto("/trips");
  expect(response?.url()).toContain("/login");
});

test("responses carry noindex", async ({ page }) => {
  await installSession(page, await sessionFrom(owner));
  const response = await page.goto("/trips");
  expect(response?.headers()["x-robots-tag"]).toMatch(/noindex/i);
  await expect(page.getByRole("heading", { name: "All trips" })).toBeVisible();
});

test("owner sees all trips and the stand-in map", async ({ page }) => {
  await installSession(page, await sessionFrom(owner));
  await page.goto("/trips");
  await expect(page.getByRole("heading", { name: "All trips" })).toBeVisible();
  await expect(page.getByRole("link", { name: "London and Paris" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Map" })).toBeVisible();
  await expect(page.locator("article").filter({ hasText: "London and Paris" })).toContainText("1 place");
});

test("editor can share and edit", async ({ page }) => {
  await installSession(page, await sessionFrom(editor));
  await page.goto(`/trips/${tripId}`);
  await expect(page.getByRole("button", { name: "Share" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete", exact: true })).toBeHidden();
});

test("viewer sees the trip but no edit controls", async ({ page }) => {
  await installSession(page, await sessionFrom(viewer));
  await page.goto(`/trips/${tripId}`);
  await expect(page.getByRole("heading", { name: "London and Paris" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Share" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Edit" })).toBeHidden();
});

test("stranger sees no access and no trip title in the shell", async ({ page }) => {
  await installSession(page, await sessionFrom(stranger));
  await page.goto(`/trips/${tripId}`);
  await expect(page.getByRole("heading", { name: "No access" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "London and Paris" })).toBeHidden();
});

test("owner can create a trip from the dialog", async ({ page }) => {
  await installSession(page, await sessionFrom(owner));
  await page.goto("/trips");
  await page.getByRole("button", { name: "New trip" }).click();
  await page.getByLabel("Name").fill("Rome weekend");
  await page.getByRole("button", { name: "Create trip" }).click();
  await expect(page).toHaveURL(/\/trips\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: "Rome weekend" })).toBeVisible();
});