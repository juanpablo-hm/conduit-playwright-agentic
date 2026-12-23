import { test } from "../../playwright-utils/fixtures";

test.describe("Guest smoke", () => {
  test.beforeEach(async ({ pom }) => {
    await pom.homePage.open();
  });

  test("Home page loads", async ({ pom }) => {
    await pom.homePage.expectHomeUrl();
    await pom.headerComponent.expectNavigationLinks({ visible: ["Sign in"] });
  });
});
