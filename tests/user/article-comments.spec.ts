import { test } from "../../playwright-utils/fixtures";
import { createCommentText } from "../../playwright-utils/helpers/test-data";

test.describe("Article comments", () => {
  test.beforeEach(async ({ pom }) => {
    await pom.homePage.open();
  });

  test("User can add and delete a comment on an article", async ({ pom }) => {
    const commentText = createCommentText();
    await pom.homePage.openGlobalFeed();
    const articleTitleValue = await pom.homePage.openFirstArticle({ excludedText: "Playwright article" });
    await pom.articlePage.expectArticle({ title: articleTitleValue });
    await pom.articlePage.addComment(commentText);
    await pom.articlePage.expectCommentVisible(commentText);
    await pom.articlePage.deleteComment(commentText);
    await pom.articlePage.expectCommentHidden(commentText);
    await pom.articlePage.reloadArticle();
    await pom.articlePage.expectArticle({ title: articleTitleValue });
    await pom.articlePage.expectCommentHidden(commentText);
  });
});
