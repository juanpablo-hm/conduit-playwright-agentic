import { test } from "../../playwright-utils/fixtures";

test.describe("Create article access", () => {
  test.beforeEach(async ({ pom }) => {
    await pom.homePage.open();
  });

  test("Guest cannot see the New Article option", async ({ pom }) => {
    await pom.headerComponent.expectNavigationLinks({ visible: ["Sign in", "Sign up"], hidden: ["New Article"] });
  });

  test("Guest cannot open the editor by URL", async ({ pom, page }) => {
    await page.goto("/editor");
    await pom.homePage.expectHomeUrl();
    await pom.headerComponent.expectNavigationLinks({ visible: ["Sign in"] });
    await pom.editorPage.expectEditorHidden();
  });
});
