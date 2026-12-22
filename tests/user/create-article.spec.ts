import { test, expect } from "../../playwright-utils/fixtures";
import { createArticleData } from "../../playwright-utils/helpers/test-data";

test.describe("Create article", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("User can publish an article with two tags and find it in the Global Feed", async ({
    page,
  }) => {
    const article = createArticleData();
    const tags = ["playwright", "automation"];
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(article.title);
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(article.description);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(article.body);
    const tagField = page.getByRole("textbox", { name: "Enter tags" });
    for (const tag of tags) {
      await tagField.fill(tag);
      await tagField.press("Enter");
    }
    await expect(page.getByTestId("editor-tag-pill")).toHaveText(tags);
    await expect(tagField).toHaveValue("");
    const authorNameValue = (
      await page
        .getByRole("navigation")
        .locator('a[href^="/profile/"]')
        .innerText()
    ).trim();
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    await expect(
      page.getByTestId("article-banner").getByRole("heading", { level: 1 }),
    ).toHaveText(article.title);
    await expect(
      page
        .getByTestId("article-banner")
        .getByRole("link", { name: authorNameValue, exact: true }),
    ).toBeVisible();
    await expect(page.getByText(article.body)).toBeVisible();
    await expect(
      page.getByTestId("article-tag-list").getByRole("listitem"),
    ).toHaveCount(tags.length);
    for (const tag of tags) {
      await expect(
        page.getByTestId("article-tag-list").getByText(tag, { exact: true }),
      ).toBeVisible();
    }
    await page.getByRole("link", { name: "Home", exact: true }).click();
    await page.getByText("Global Feed").click();
    const articleCard = page
      .getByTestId("article-preview-card")
      .filter({ has: page.getByRole("heading", { name: article.title }) });
    await expect(articleCard).toContainText(article.description);
    await expect(
      articleCard.getByRole("link", { name: authorNameValue, exact: true }),
    ).toBeVisible();
    await expect(articleCard.getByRole("listitem")).toHaveCount(tags.length);
    for (const tag of tags) {
      await expect(
        articleCard.getByRole("listitem").getByText(tag, { exact: true }),
      ).toBeVisible();
    }
  });

  test("User can publish an article without tags", async ({ page }) => {
    const article = createArticleData();
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(article.title);
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(article.description);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(article.body);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    await expect(
      page.getByTestId("article-banner").getByRole("heading", { level: 1 }),
    ).toHaveText(article.title);
    await expect(page.getByText(article.body)).toBeVisible();
    await expect(
      page.getByTestId("article-tag-list").getByRole("listitem"),
    ).toHaveCount(0);
  });

  test("User sees markdown formatting in the published article", async ({
    page,
  }) => {
    const article = createArticleData();
    const markdownBody = [
      "## Formatted heading",
      "- First item\n- Second item",
      "[Playwright docs](https://playwright.dev/)",
    ].join("\n\n");
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(article.title);
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(article.description);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(markdownBody);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(
      page.getByTestId("article-banner").getByRole("heading", { level: 1 }),
    ).toHaveText(article.title);
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(
      "Formatted heading",
    );
    await expect(
      page.getByRole("listitem").getByText("First item", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("listitem").getByText("Second item", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Playwright docs", exact: true }),
    ).toHaveAttribute("href", "https://playwright.dev/");
  });

  test("User can remove a tag before publishing", async ({ page }) => {
    const article = createArticleData();
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(article.title);
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(article.description);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(article.body);
    const tagField = page.getByRole("textbox", { name: "Enter tags" });
    for (const tag of ["playwright", "automation"]) {
      await tagField.fill(tag);
      await tagField.press("Enter");
    }
    await expect(page.getByTestId("editor-tag-pill")).toHaveText([
      "playwright",
      "automation",
    ]);
    await page
      .getByTestId("editor-tag-pill")
      .filter({ hasText: "playwright" })
      .locator("i")
      .click();
    await expect(page.getByTestId("editor-tag-pill")).toHaveText([
      "automation",
    ]);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(
      page.getByTestId("article-banner").getByRole("heading", { level: 1 }),
    ).toHaveText(article.title);
    await expect(
      page.getByTestId("article-tag-list").getByRole("listitem"),
    ).toHaveText(["automation"]);
  });

  test("User can publish a tag typed without pressing Enter", async ({
    page,
  }) => {
    const article = createArticleData();
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(article.title);
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(article.description);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(article.body);
    await page.getByRole("textbox", { name: "Enter tags" }).fill("playwright");
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(
      page.getByTestId("article-banner").getByRole("heading", { level: 1 }),
    ).toHaveText(article.title);
    await expect(
      page.getByTestId("article-tag-list").getByRole("listitem"),
    ).toHaveText(["playwright"]);
  });

  test("User cannot add the same tag twice", async ({ page }) => {
    await page.getByRole("link", { name: "New Article" }).click();
    const tagField = page.getByRole("textbox", { name: "Enter tags" });
    await tagField.fill("playwright");
    await tagField.press("Enter");
    await expect(page.getByTestId("editor-tag-pill")).toHaveText([
      "playwright",
    ]);
    await tagField.fill("playwright");
    await tagField.press("Enter");
    await expect(tagField).toHaveValue("");
    await expect(page.getByTestId("editor-tag-pill")).toHaveText([
      "playwright",
    ]);
  });

  test("User cannot add a blank tag", async ({ page }) => {
    await page.getByRole("link", { name: "New Article" }).click();
    const tagField = page.getByRole("textbox", { name: "Enter tags" });
    await tagField.fill("   ");
    await tagField.press("Enter");
    await expect(tagField).toHaveValue("");
    await tagField.fill("playwright");
    await tagField.press("Enter");
    await expect(page.getByTestId("editor-tag-pill")).toHaveText([
      "playwright",
    ]);
  });

  test("User creates only one article when double-clicking Publish", async ({
    page,
  }) => {
    const article = createArticleData();
    const publishRequests: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST" && /\/articles\/?$/.test(request.url()))
        publishRequests.push(request.url());
    });
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(article.title);
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(article.description);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(article.body);
    await page.getByRole("button", { name: "Publish Article" }).dblclick();
    await expect(
      page.getByTestId("article-banner").getByRole("heading", { level: 1 }),
    ).toHaveText(article.title);
    await page.getByRole("link", { name: "Home", exact: true }).click();
    await page.getByText("Global Feed").click();
    await expect(
      page
        .getByTestId("article-preview-card")
        .filter({ hasText: article.title }),
    ).toHaveCount(1);
    expect(publishRequests).toHaveLength(1);
  });

  test("User sees an error when publishing without a title", async ({
    page,
  }) => {
    const article = createArticleData();
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(article.description);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(article.body);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(
      page.getByRole("listitem").filter({ hasText: "title can't be blank" }),
    ).toBeVisible();
    await expect(page).toHaveURL("/editor");
    await expect(
      page.getByRole("textbox", { name: "What's this article about?" }),
    ).toHaveValue(article.description);
    await expect(
      page.getByRole("textbox", { name: "Write your article (in markdown)" }),
    ).toHaveValue(article.body);
    await expect(
      page.getByRole("button", { name: "Publish Article" }),
    ).toBeEnabled();
  });

  test("User sees an error when publishing without a description", async ({
    page,
  }) => {
    const article = createArticleData();
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(article.title);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(article.body);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(
      page
        .getByRole("listitem")
        .filter({ hasText: "description can't be blank" }),
    ).toBeVisible();
    await expect(page).toHaveURL("/editor");
    await expect(
      page.getByRole("textbox", { name: "Article Title" }),
    ).toHaveValue(article.title);
    await expect(
      page.getByRole("textbox", { name: "Write your article (in markdown)" }),
    ).toHaveValue(article.body);
    await expect(
      page.getByRole("button", { name: "Publish Article" }),
    ).toBeEnabled();
  });

  test("User sees an error when publishing without a body", async ({
    page,
  }) => {
    const article = createArticleData();
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(article.title);
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(article.description);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(
      page.getByRole("listitem").filter({ hasText: "body can't be blank" }),
    ).toBeVisible();
    await expect(page).toHaveURL("/editor");
    await expect(
      page.getByRole("textbox", { name: "Article Title" }),
    ).toHaveValue(article.title);
    await expect(
      page.getByRole("textbox", { name: "What's this article about?" }),
    ).toHaveValue(article.description);
    await expect(
      page.getByRole("button", { name: "Publish Article" }),
    ).toBeEnabled();
  });

  test("User can publish after correcting a validation error", async ({
    page,
  }) => {
    const article = createArticleData();
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(article.description);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(article.body);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(
      page.getByRole("listitem").filter({ hasText: "title can't be blank" }),
    ).toBeVisible();
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(article.title);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    await expect(
      page.getByTestId("article-banner").getByRole("heading", { level: 1 }),
    ).toHaveText(article.title);
    await expect(page.getByText(article.body)).toBeVisible();
  });

  test("User sees an error when the title is already used", async ({
    page,
  }) => {
    const existingArticle = createArticleData();
    const newArticle = createArticleData();
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(existingArticle.title);
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(existingArticle.description);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(existingArticle.body);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(
      page.getByTestId("article-banner").getByRole("heading", { level: 1 }),
    ).toHaveText(existingArticle.title);
    await page.getByRole("link", { name: "New Article" }).click();
    await page
      .getByRole("textbox", { name: "Article Title" })
      .fill(existingArticle.title);
    await page
      .getByRole("textbox", { name: "What's this article about?" })
      .fill(newArticle.description);
    await page
      .getByRole("textbox", { name: "Write your article (in markdown)" })
      .fill(newArticle.body);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(
      page.getByRole("listitem").filter({ hasText: "title must be unique" }),
    ).toBeVisible();
    await expect(page).toHaveURL("/editor");
  });
});
