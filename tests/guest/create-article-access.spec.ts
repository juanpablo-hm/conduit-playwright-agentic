import { test, expect } from "../../playwright-utils/fixtures";

test.describe("Create article access", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("Guest cannot see the New Article option", async ({ page }) => {
    await expect(page.getByRole("navigation").getByRole("link", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("navigation").getByRole("link", { name: "Sign up" })).toBeVisible();
    await expect(page.getByRole("navigation").getByRole("link", { name: "New Article" })).toBeHidden();
  });

  test("Guest cannot open the editor by URL", async ({ page }) => {
    await page.goto("/editor");
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("navigation").getByRole("link", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Publish Article" })).toBeHidden();
  });
});
