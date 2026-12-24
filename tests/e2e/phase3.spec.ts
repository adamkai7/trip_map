import { expect, test } from "@playwright/test";

test("web app manifest is linked and served", async ({ page }) => {
  await page.goto("/login");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(href).toBeTruthy();
  const response = await page.request.get(href!);
  expect(response.ok()).toBeTruthy();
  const json = (await response.json()) as { name?: string };
  expect(json.name).toContain("Trip map");
});