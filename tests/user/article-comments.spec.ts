import { test, expect } from "../../playwright-utils/fixtures";
import { createCommentText } from "../../playwright-utils/helpers/test-data";

test.describe("Article comments", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("User can add and delete a comment on an article", async ({ page }) => {
    const commentText = createCommentText();
    await page.getByText("Global Feed").click();
    const firstArticleHeading = page.getByTestId("article-preview-card").filter({ hasNotText: "Playwright article" }).first().getByRole("heading", { level: 1 });
    await expect(firstArticleHeading).toBeVisible();
    const articleTitleValue = await firstArticleHeading.innerText();
    await firstArticleHeading.click();
    await expect(page.getByTestId("article-banner").getByRole("heading", { level: 1 })).toHaveText(articleTitleValue);
    await page.getByRole("textbox", { name: "Write a comment..." }).fill(commentText);
    await page.getByRole("button", { name: "Post Comment" }).click();
    const comment = page.locator("app-article-comment", { hasText: commentText });
    await expect(comment).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Write a comment..." })).toHaveValue("");
    await comment.getByTestId("comment-delete-icon").click();
    await expect(comment).toBeHidden();
    await page.reload();
    await expect(page.getByTestId("article-banner").getByRole("heading", { level: 1 })).toHaveText(articleTitleValue);
    await expect(comment).toBeHidden();
  });
});
