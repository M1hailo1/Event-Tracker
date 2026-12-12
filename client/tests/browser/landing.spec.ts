import { test, expect, viewer, signedIn } from "./fixtures";

const landing = (value: "dashboard" | "events") => async (route: import("@playwright/test").Route) => route.fulfill({ json: { landing: value } });

test("active members start on the dashboard once, then the events link stays on the list", async ({ page, api }) => {
  await signedIn(page);
  api.handlers["/users/me/landing"] = landing("dashboard");
  await page.goto("/");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: /^Welcome back/ })).toBeVisible();
  await page.getByRole("link", { name: "EventTracker" }).click();
  await expect(page.getByRole("heading", { name: "Events", exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  expect(api.calls.filter(call => call.path === "/users/me/landing")).toHaveLength(1);
});

test("members without upcoming activity stay on the events list", async ({ page }) => {
  await signedIn(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Events", exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("a deep link is never replaced by the dashboard", async ({ page, api }) => {
  await signedIn(page);
  api.handlers["/users/me/landing"] = landing("dashboard");
  await page.goto("/saved");
  await expect(page.getByRole("heading", { name: "Saved events" })).toBeVisible();
  await expect(page).toHaveURL(/\/saved$/);
  expect(api.calls.filter(call => call.path === "/users/me/landing")).toHaveLength(0);
});

test("signing in lands active members on their dashboard", async ({ page, api }) => {
  api.handlers["/auth/login"] = async route => route.fulfill({ json: { user: viewer, token: api.nextToken } });
  api.handlers["/users/me/landing"] = landing("dashboard");
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(viewer.email);
  await page.getByLabel("Password", { exact: true }).fill("valid-password-123");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(api.calls.filter(call => call.path === "/users/me/landing")).toHaveLength(1);
});
