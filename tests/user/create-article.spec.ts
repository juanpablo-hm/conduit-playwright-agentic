import { test, expect } from "../../playwright-utils/fixtures";
import { createArticleData } from "../../playwright-utils/helpers/test-data";

test.describe("Create article", () => {
  test.beforeEach(async ({ pom }) => {
    await pom.homePage.open();
  });

  test("User can publish an article with two tags and find it in the Global Feed", async ({ pom }) => {
    const article = createArticleData();
    const tags = ["playwright", "automation"];
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm(article);
    await pom.editorPage.addTags(tags);
    await pom.editorPage.expectTags(tags);
    const authorNameValue = await pom.headerComponent.readUsername();
    await pom.editorPage.publishArticle();
    await pom.articlePage.expectArticle({ title: article.title, authorName: authorNameValue, body: article.body, tags });
    await pom.headerComponent.openHome();
    await pom.homePage.openGlobalFeed();
    await pom.homePage.expectArticleCard({ title: article.title, description: article.description, authorName: authorNameValue, tags });
  });

  test("User can publish an article without tags", async ({ pom }) => {
    const article = createArticleData();
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm(article);
    await pom.editorPage.publishArticle();
    await pom.articlePage.expectArticle({ title: article.title, body: article.body, tags: [] });
  });

  test("User sees markdown formatting in the published article", async ({ pom }) => {
    const article = createArticleData();
    const markdownBody = ["## Formatted heading", "- First item\n- Second item", "[Playwright docs](https://playwright.dev/)"].join("\n\n");
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm({ ...article, body: markdownBody });
    await pom.editorPage.publishArticle();
    await pom.articlePage.expectArticle({ title: article.title });
    await pom.articlePage.expectMarkdownContent({ heading: "Formatted heading", listItems: ["First item", "Second item"], link: { name: "Playwright docs", url: "https://playwright.dev/" } });
  });

  test("User can remove a tag before publishing", async ({ pom }) => {
    const article = createArticleData();
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm(article);
    await pom.editorPage.addTags(["playwright", "automation"]);
    await pom.editorPage.expectTags(["playwright", "automation"]);
    await pom.editorPage.removeTag("playwright");
    await pom.editorPage.expectTags(["automation"]);
    await pom.editorPage.publishArticle();
    await pom.articlePage.expectArticle({ title: article.title, tags: ["automation"] });
  });

  test("User can publish a tag typed without pressing Enter", async ({ pom }) => {
    const article = createArticleData();
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm({ ...article, pendingTag: "playwright" });
    await pom.editorPage.publishArticle();
    await pom.articlePage.expectArticle({ title: article.title, tags: ["playwright"] });
  });

  test("User cannot add the same tag twice", async ({ pom }) => {
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.addTags(["playwright"]);
    await pom.editorPage.expectTags(["playwright"]);
    await pom.editorPage.addTags(["playwright"]);
    await pom.editorPage.expectTags(["playwright"]);
  });

  test("User cannot add a blank tag", async ({ pom }) => {
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.addTags(["   ", "playwright"]);
    await pom.editorPage.expectTags(["playwright"]);
  });

  test("User creates only one article when double-clicking Publish", async ({ pom, page }) => {
    const article = createArticleData();
    const publishRequests: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST" && /\/articles\/?$/.test(request.url())) publishRequests.push(request.url());
    });
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm(article);
    await pom.editorPage.publishArticle({ clickCount: 2 });
    await pom.articlePage.expectArticle({ title: article.title });
    await pom.headerComponent.openHome();
    await pom.homePage.openGlobalFeed();
    await pom.homePage.expectArticleCardCount(article.title, 1);
    expect(publishRequests).toHaveLength(1);
  });

  test("User sees an error when publishing without a title", async ({ pom }) => {
    const { description, body } = createArticleData();
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm({ description, body });
    await pom.editorPage.submitRejectedArticle();
    await pom.editorPage.expectValidationError("title can't be blank");
    await pom.editorPage.expectArticleFormValues({ description, body });
  });

  test("User sees an error when publishing without a description", async ({ pom }) => {
    const { title, body } = createArticleData();
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm({ title, body });
    await pom.editorPage.submitRejectedArticle();
    await pom.editorPage.expectValidationError("description can't be blank");
    await pom.editorPage.expectArticleFormValues({ title, body });
  });

  test("User sees an error when publishing without a body", async ({ pom }) => {
    const { title, description } = createArticleData();
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm({ title, description });
    await pom.editorPage.submitRejectedArticle();
    await pom.editorPage.expectValidationError("body can't be blank");
    await pom.editorPage.expectArticleFormValues({ title, description });
  });

  test("User can publish after correcting a validation error", async ({ pom }) => {
    const { title, description, body } = createArticleData();
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm({ description, body });
    await pom.editorPage.submitRejectedArticle();
    await pom.editorPage.expectValidationError("title can't be blank");
    await pom.editorPage.fillArticleForm({ title });
    await pom.editorPage.publishArticle();
    await pom.articlePage.expectArticle({ title, body });
  });

  test("User sees an error when the title is already used", async ({ pom }) => {
    const existingArticle = createArticleData();
    const newArticle = createArticleData();
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm(existingArticle);
    await pom.editorPage.publishArticle();
    await pom.articlePage.expectArticle({ title: existingArticle.title });
    await pom.headerComponent.openNewArticleEditor();
    await pom.editorPage.fillArticleForm({ ...newArticle, title: existingArticle.title });
    await pom.editorPage.submitRejectedArticle();
    await pom.editorPage.expectValidationError("title must be unique");
  });
});
