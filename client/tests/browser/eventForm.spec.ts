import { test, expect, signedIn, viewer, event } from "./fixtures";

test("create and edit date controls follow the app theme", async ({ page, api }, testInfo) => {
  await signedIn(page);
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  api.handlers[`/events/${event.id}`] = async route => route.fulfill({ json: { ...event, createdByUserId: viewer.id } });
  for (const path of ["/events/new", `/events/${event.id}/edit`]) {
    await page.goto(path);
    const dates = page.locator('input[type="datetime-local"]');
    await expect(dates).toHaveCount(2);
    for (const input of await dates.all()) await expect(input).toHaveCSS("color-scheme", "dark");
    await dates.first().scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath(path === "/events/new" ? "create-dark.png" : "edit-dark.png") });
    await page.evaluate(() => document.documentElement.classList.remove("dark"));
    for (const input of await dates.all()) await expect(input).toHaveCSS("color-scheme", "light");
  }
});

test("a one-character title shows a plain-language error without submitting", async ({ page, api }) => {
  await signedIn(page);
  api.handlers[`/events/${event.id}`] = async route => route.fulfill({ json: { ...event, createdByUserId: viewer.id } });
  await page.goto(`/events/${event.id}/edit`);
  await page.getByLabel("Title").fill("A");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("alert")).toHaveText("Title must be at least 2 characters");
  expect(api.calls.filter(call => call.method === "PUT")).toEqual([]);
});

test("event attendees show avatars, an overflow count and a full list", async ({ page, api }) => {
  const attendees = Array.from({ length: 12 }, (_, index) => ({ id: `r${index}`, user: { id: `u${index}`, name: `Demo Member ${index + 1}` } }));
  api.handlers[`/events/${event.id}/attendees`] = async route => route.fulfill({ json: { items: attendees, page: 1, pageSize: 20, total: 12, totalPages: 1 } });
  await page.goto(`/events/${event.id}`);
  const section = page.getByRole("region", { name: /Attendees/ });
  await expect(section.getByRole("link")).toHaveCount(8);
  await section.getByRole("button", { name: "Show all 12 attendees" }).click();
  const dialog = page.getByRole("dialog", { name: /Attendees/ });
  await expect(dialog.getByRole("link")).toHaveCount(12);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("region", { name: "Organizer" })).toContainText("rated 4.5 (2)");
});
