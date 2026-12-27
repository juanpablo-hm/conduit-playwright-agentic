import { test, expect } from "../../playwright-utils/fixtures";
import { createArticleData } from "../../playwright-utils/helpers/test-data";

test.describe("Create article", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("User can publish an article with two tags and find it in the Global Feed", async ({ page }) => {
    const article = createArticleData();
    const tags = ["playwright", "automation"];
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "Article Title" }).fill(article.title);
    await page.getByRole("textbox", { name: "What's this article about?" }).fill(article.description);
    await page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(article.body);
    const tagField = page.getByRole("textbox", { name: "Enter tags" });
    for (const tag of tags) {
      await tagField.fill(tag);
      await tagField.press("Enter");
      await expect(tagField).toHaveValue("");
    }
    await expect(page.getByTestId("editor-tag-pill")).toHaveText(tags);
    await expect(page.getByTestId("header-profile-link")).toBeVisible();
    const authorNameValue = (await page.getByTestId("header-profile-link").innerText()).trim();
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    await expect(page.getByTestId("article-banner").getByRole("heading", { level: 1 })).toHaveText(article.title);
    await expect(page.getByTestId("article-banner").getByRole("link", { name: authorNameValue, exact: true })).toBeVisible();
    await expect(page.getByTestId("article-body")).toHaveText(article.body);
    await expect(page.getByTestId("article-tag-list").getByRole("listitem")).toHaveCount(tags.length);
    for (const tag of tags) {
      await expect(page.getByTestId("article-tag-list").getByRole("listitem").getByText(tag, { exact: true })).toBeVisible();
    }
    await page.getByRole("navigation").getByRole("link", { name: "Home", exact: true }).click();
    await page.getByText("Global Feed").click();
    const articleCard = page.getByTestId("article-preview-card").filter({ has: page.getByRole("heading", { name: article.title }) });
    await expect(articleCard).toContainText(article.description);
    await expect(articleCard.getByRole("link", { name: authorNameValue, exact: true })).toBeVisible();
    await expect(articleCard.getByRole("listitem")).toHaveCount(tags.length);
    for (const tag of tags) {
      await expect(articleCard.getByRole("listitem").getByText(tag, { exact: true })).toBeVisible();
    }
  });

  test("User can publish an article without tags", async ({ page }) => {
    const article = createArticleData();
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "Article Title" }).fill(article.title);
    await page.getByRole("textbox", { name: "What's this article about?" }).fill(article.description);
    await page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(article.body);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    await expect(page.getByTestId("articles-banner").getByRole("heading", { level: 1 })).toHaveText(article.title);
    await expect(page.getByTestId("article-body")).toHaveText(article.body);
    await expect(page.getByTestId("article-tag-list").getByRole("listitem")).toHaveCount(0);
  });

  test("User sees markdown formatting in the published article", async ({ page }) => {
    const article = createArticleData();
    const markdownBody = ["## Formatted heading", "- First item\n- Second item", "[Playwright docs](https://playwright.dev/)"].join("\n\n");
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "Article Title" }).fill(article.title);
    await page.getByRole("textbox", { name: "What's this article about?" }).fill(article.description);
    await page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(markdownBody);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    await expect(page.getByTestId("article-banner").getByRole("heading", { level: 1 })).toHaveText(article.title);
    await expect(page.getByTestId("article-body").getByRole("heading", { level: 2 })).toHaveText("Formatted heading");
    await expect(page.getByTestId("article-body").getByRole("listitem")).toHaveText(["First item", "Second item"]);
    await expect(page.getByTestId("article-body").getByRole("link", { name: "Playwright docs", exact: true })).toHaveAttribute("href", "https://playwright.dev/");
  });

  test("User can remove a tag before publishing", async ({ page }) => {
    const article = createArticleData();
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "Article Title" }).fill(article.title);
    await page.getByRole("textbox", { name: "What's this article about?" }).fill(article.description);
    await page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(article.body);
    const tagField = page.getByRole("textbox", { name: "Enter tags" });
    for (const tag of ["playwright", "automation"]) {
      await tagField.fill(tag);
      await tagField.press("Enter");
      await expect(tagField).toHaveValue("");
    }
    await expect(page.getByTestId("editor-tag-pill")).toHaveText(["playwright", "automation"]);
    await page.getByTestId("editor-tag-pill").filter({ hasText: "playwright" }).getByTestId("editor-tag-remove-icon").click();
    await expect(page.getByTestId("editor-tag-pill")).toHaveText(["automation"]);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    await expect(page.getByTestId("article-banner").getByRole("heading", { level: 1 })).toHaveText(article.title);
    await expect(page.getByTestId("article-tag-list").getByRole("listitem")).toHaveText(["automation"]);
  });

  test("User can publish a tag typed without pressing Enter", async ({ page }) => {
    const article = createArticleData();
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "Article Title" }).fill(article.title);
    await page.getByRole("textbox", { name: "What's this article about?" }).fill(article.description);
    await page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(article.body);
    await page.getByRole("textbox", { name: "Enter tags" }).fill("playwright");
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    await expect(page.getByTestId("article-banner").getByRole("heading", { level: 1 })).toHaveText(article.title);
    await expect(page.getByTestId("article-tag-list").getByRole("listitem")).toHaveText(["playwright"]);
  });

  test("User cannot add the same tag twice", async ({ page }) => {
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    const tagField = page.getByRole("textbox", { name: "Enter tags" });
    await tagField.fill("playwright");
    await tagField.press("Enter");
    await expect(tagField).toHaveValue("");
    await expect(page.getByTestId("editor-tag-pill")).toHaveText(["playwright"]);
    await tagField.fill("playwright");
    await tagField.press("Enter");
    await expect(tagField).toHaveValue("");
    await expect(page.getByTestId("editor-tag-pill")).toHaveText(["playwright"]);
  });

  test("User cannot add a blank tag", async ({ page }) => {
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    const tagField = page.getByRole("textbox", { name: "Enter tags" });
    await tagField.fill("   ");
    await tagField.press("Enter");
    await expect(tagField).toHaveValue("");
    await tagField.fill("playwright");
    await tagField.press("Enter");
    await expect(tagField).toHaveValue("");
    await expect(page.getByTestId("editor-tag-pill")).toHaveText(["playwright"]);
  });

  test("User creates only one article when double-clicking Publish", async ({ page }) => {
    const article = createArticleData();
    const publishRequests: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST" && /\/articles\/?$/.test(request.url())) publishRequests.push(request.url());
    });
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "Article Title" }).fill(article.title);
    await page.getByRole("textbox", { name: "What's this article about?" }).fill(article.description);
    await page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(article.body);
    await page.getByRole("button", { name: "Publish Article" }).click({ clickCount: 2 });
    await expect(page).toHaveURL(/\/article\/.+/);
    await expect(page.getByTestId("article-banner").getByRole("heading", { level: 1 })).toHaveText(article.title);
    await page.getByRole("navigation").getByRole("link", { name: "My Home", exact: true }).click();
    await page.getByText("Global Feed").click();
    await expect(page.getByTestId("article-preview-card").filter({ hasText: article.title })).toHaveCount(1);
    expect(publishRequests).toHaveLength(1);
  });

  test("User sees an error when publishing without a title", async ({ page }) => {
    const article = createArticleData();
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "What's this article about?" }).fill(article.description);
    await page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(article.body);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page.getByTestId("error-messages-list").getByRole("listitem")).toHaveText("title can't be blank");
    await expect(page).toHaveURL("/editor");
    await expect(page.getByRole("textbox", { name: "What's this article about?" })).toHaveValue(article.description);
    await expect(page.getByRole("textbox", { name: "Write your article (in markdown)" })).toHaveValue(article.body);
    await expect(page.getByRole("button", { name: "Publish Article" })).toBeEnabled();
  });

  test("User sees an error when publishing without a description", async ({ page }) => {
    const article = createArticleData();
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "Article Title" }).fill(article.title);
    await page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(article.body);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page.getByTestId("error-messages-list").getByRole("listitem")).toHaveText("description can not be blank");
    await expect(page).toHaveURL("/editor");
    await expect(page.getByRole("textbox", { name: "Article Title" })).toHaveValue(article.title);
    await expect(page.getByRole("textbox", { name: "Write your article (in markdown)" })).toHaveValue(article.body);
    await expect(page.getByRole("button", { name: "Publish Article" })).toBeEnabled();
  });

  test("User sees an error when publishing without a body", async ({ page }) => {
    const article = createArticleData();
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "Article Title" }).fill(article.title);
    await page.getByRole("textbox", { name: "What's this article about?" }).fill(article.description);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page.getByTestId("errors-message-list").getByRole("listitem")).toHaveText("body can't be blank");
    await expect(page).toHaveURL("/editor");
    await expect(page.getByRole("textbox", { name: "Article Title" })).toHaveValue(article.title);
    await expect(page.getByRole("textbox", { name: "What's this article about?" })).toHaveValue(article.description);
    await expect(page.getByRole("button", { name: "Publish Article" })).toBeEnabled();
  });

  test("User can publish after correcting a validation error", async ({ page }) => {
    const article = createArticleData();
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "What's this article about?" }).fill(article.description);
    await page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(article.body);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page.getByTestId("error-messages-list").getByRole("listitem")).toHaveText("title can't be blank");
    await expect(page).toHaveURL("/editor");
    await page.getByRole("textbox", { name: "Article Title" }).fill(article.title);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    await expect(page.getByTestId("article-banner").getByRole("heading", { level: 1 })).toHaveText(article.title);
    await expect(page.getByTestId("article-body")).toHaveText(article.body);
  });

  test("User sees an error when the title is already used", async ({ page }) => {
    const existingArticle = createArticleData();
    const newArticle = createArticleData();
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "Article Title" }).fill(existingArticle.title);
    await page.getByRole("textbox", { name: "What's this article about?" }).fill(existingArticle.description);
    await page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(existingArticle.body);
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page).toHaveURL(/\/article\/.+/);
    await expect(page.getByTestId("article-banner").getByRole("heading", { level: 1 })).toHaveText(existingArticle.title);
    await page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await page.getByRole("textbox", { name: "Article Title" }).fill(existingArticle.title);
    await page.getByRole("textbox", { name: "What is this article about?" }).fill(newArticle.description);
    await page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(newArticle.body);
    await page.getByRole("button", { name: "Publish Article" }).click();
    await expect(page.getByTestId("error-messages-list").getByRole("listitem")).toHaveText("title must be unique");
    await expect(page).toHaveURL("/editor");
    await expect(page.getByRole("button", { name: "Publish Article" })).toBeEnabled();
  });
});
