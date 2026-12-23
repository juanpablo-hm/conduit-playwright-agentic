import { type Page, expect } from "@playwright/test";

type ArticleCard = { title: string; description: string; authorName: string; tags: string[] };

export class HomePage {
  constructor(private page: Page) {}

  async open() {
    await this.page.goto("/");
    await this.expectHomeUrl();
  }

  async openGlobalFeed() {
    await this.page.getByText("Global Feed").click();
    await expect(this.page.getByTestId("article-preview-card").first()).toBeVisible();
  }

  // Opens the first article whose card does not contain the excluded text and returns its title.
  async openFirstArticle({ excludedText }: { excludedText: string }): Promise<string> {
    const articleHeading = this.page.getByTestId("article-preview-card").filter({ hasNotText: excludedText }).first().getByRole("heading", { level: 1 });
    await expect(articleHeading).toBeVisible();
    const articleTitleValue = await articleHeading.innerText();
    await articleHeading.click();
    await expect(this.page).toHaveURL(/\/article\/.+/);
    return articleTitleValue;
  }

  async expectHomeUrl() {
    await expect(this.page).toHaveURL("/");
  }

  async expectArticleCard({ title, description, authorName, tags }: ArticleCard) {
    const articleCard = this.page.getByTestId("article-preview-card").filter({ has: this.page.getByRole("heading", { name: title }) });
    await expect(articleCard).toContainText(description);
    await expect(articleCard.getByRole("link", { name: authorName, exact: true })).toBeVisible();
    await expect(articleCard.getByRole("listitem")).toHaveCount(tags.length);
    for (const tag of tags) {
      await expect(articleCard.getByRole("listitem").getByText(tag, { exact: true })).toBeVisible();
    }
  }

  async expectArticleCardCount(title: string, count: number) {
    await expect(this.page.getByTestId("article-preview-card").filter({ hasText: title })).toHaveCount(count);
  }
}
