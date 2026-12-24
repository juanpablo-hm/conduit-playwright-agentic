import { test, expect } from "../../playwright-utils/fixtures";

test.describe("Guest smoke", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("Home page loads", async ({ page }) => {
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("navigation").getByRole("link", { name: "Sign in" })).toBeVisible();
  });
});
