import { type Page, expect } from "@playwright/test";

type PublishedArticle = { title: string; authorName?: string; body?: string; tags?: string[] };
type MarkdownContent = { heading: string; listItems: string[]; link: { name: string; url: string } };

export class ArticlePage {
  constructor(private page: Page) {}

  async addComment(commentText: string) {
    await this.page.getByRole("textbox", { name: "Write a comment..." }).fill(commentText);
    await this.page.getByRole("button", { name: "Post Comment" }).click();
    await expect(this.page.getByRole("textbox", { name: "Write a comment..." })).toHaveValue("");
  }

  async deleteComment(commentText: string) {
    await this.page.locator("app-article-comment", { hasText: commentText }).getByTestId("comment-delete-icon").click();
    await expect(this.page.locator("app-article-comment", { hasText: commentText })).toBeHidden();
  }

  async reloadArticle() {
    await this.page.reload();
    await expect(this.page.getByTestId("article-banner")).toBeVisible();
  }

  // Checks only the given details.
  async expectArticle({ title, authorName, body, tags }: PublishedArticle) {
    await expect(this.page.getByTestId("article-banner").getByRole("heading", { level: 1 })).toHaveText(title);
    if (authorName !== undefined) await expect(this.page.getByTestId("article-banner").getByRole("link", { name: authorName, exact: true })).toBeVisible();
    if (body !== undefined) await expect(this.page.getByTestId("article-body")).toHaveText(body);
    if (tags !== undefined) {
      await expect(this.page.getByTestId("article-tag-list").getByRole("listitem")).toHaveCount(tags.length);
      for (const tag of tags) {
        await expect(this.page.getByTestId("article-tag-list").getByRole("listitem").getByText(tag, { exact: true })).toBeVisible();
      }
    }
  }

  async expectMarkdownContent({ heading, listItems, link }: MarkdownContent) {
    await expect(this.page.getByTestId("article-body").getByRole("heading", { level: 2 })).toHaveText(heading);
    for (const listItem of listItems) {
      await expect(this.page.getByTestId("article-body").getByRole("listitem").getByText(listItem, { exact: true })).toBeVisible();
    }
    await expect(this.page.getByTestId("article-body").getByRole("link", { name: link.name, exact: true })).toHaveAttribute("href", link.url);
  }

  async expectCommentVisible(commentText: string) {
    await expect(this.page.locator("app-article-comment", { hasText: commentText })).toBeVisible();
  }

  async expectCommentHidden(commentText: string) {
    await expect(this.page.locator("app-article-comment", { hasText: commentText })).toBeHidden();
  }
}
