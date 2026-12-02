import { expect, test, type Page } from "@playwright/test";

const EMAIL = process.env.E2E_EMAIL ?? "owner@example.com";
const PASSWORD = process.env.E2E_PASSWORD ?? "local-dev-password-123";

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/");
}

test("signed-out visitors are sent to the login page", async ({ page }) => {
  await page.goto("/opportunities");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("API rejects anonymous agent runs", async ({ request }) => {
  const res = await request.post("/api/agents/run", { data: { agentId: "system-check" } });
  expect(res.status()).toBe(401);
});

test("wrong password is rejected", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill("definitely-wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText(/Email or password is incorrect/)).toBeVisible();
});

test("every dashboard section loads after sign-in", async ({ page }) => {
  await login(page);
  const sections: [string, RegExp][] = [
    ["/trends", /Trending Now/],
    ["/opportunities", /Product Opportunities/],
    ["/shops", /Etsy Shop Intelligence/],
    ["/studio", /AI Design Studio/],
    ["/store", /Store Management/],
    ["/analytics", /Analytics/],
    ["/agents", /Agent Team/],
    ["/approvals", /Approvals/],
    ["/notifications", /Notifications/],
    ["/settings", /Settings/],
  ];
  for (const [path, heading] of sections) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  }
});

test("the health check agent can be run from the dashboard", async ({ page }) => {
  await login(page);
  await page.getByRole("button", { name: "Run health check" }).click();
  await expect(page.getByRole("status")).toContainText("Database OK", { timeout: 20_000 });
});

test("signing out ends the session", async ({ page }) => {
  await login(page);
  await page.goto("/settings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});
