import { type Page, expect } from "@playwright/test";

type ArticleFields = { title?: string; description?: string; body?: string };

export class EditorPage {
  constructor(private page: Page) {}

  // Has no end check: signed-out users are redirected away from the editor.
  async openByUrl() {
    await this.page.goto("/editor");
  }

  // Fills only the given fields. `pendingTag` is typed without pressing Enter.
  async fillArticleForm({ title, description, body, pendingTag }: ArticleFields & { pendingTag?: string }) {
    if (title !== undefined) await this.page.getByRole("textbox", { name: "Article Title" }).fill(title);
    if (description !== undefined) await this.page.getByRole("textbox", { name: "What's this article about?" }).fill(description);
    if (body !== undefined) await this.page.getByRole("textbox", { name: "Write your article (in markdown)" }).fill(body);
    if (pendingTag !== undefined) await this.page.getByRole("textbox", { name: "Enter tags" }).fill(pendingTag);
    await expect(this.page.getByRole("button", { name: "Publish Article" })).toBeEnabled();
  }

  async addTags(tags: string[]) {
    const tagField = this.page.getByRole("textbox", { name: "Enter tags" });
    for (const tag of tags) {
      await tagField.fill(tag);
      await tagField.press("Enter");
      await expect(tagField).toHaveValue("");
    }
  }

  async removeTag(tag: string) {
    const tagPill = this.page.getByTestId("editor-tag-pill").filter({ hasText: tag });
    await tagPill.locator("i").click();
    await expect(tagPill).toBeHidden();
  }

  async publishArticle({ clickCount = 1 }: { clickCount?: number } = {}) {
    await this.page.getByRole("button", { name: "Publish Article" }).click({ clickCount });
    await expect(this.page).toHaveURL(/\/article\/.+/);
  }

  // The form is disabled while submitting and enabled again only when the API rejects the article.
  async submitRejectedArticle() {
    await this.page.getByRole("button", { name: "Publish Article" }).click();
    await expect(this.page.getByRole("button", { name: "Publish Article" })).toBeEnabled();
  }

  async expectTags(tags: string[]) {
    await expect(this.page.getByTestId("editor-tag-pill")).toHaveText(tags);
  }

  async expectValidationError(message: string) {
    await expect(this.page.getByRole("listitem").filter({ hasText: message })).toBeVisible();
    await expect(this.page).toHaveURL("/editor");
  }

  async expectArticleFormValues({ title, description, body }: ArticleFields) {
    if (title !== undefined) await expect(this.page.getByRole("textbox", { name: "Article Title" })).toHaveValue(title);
    if (description !== undefined) await expect(this.page.getByRole("textbox", { name: "What's this article about?" })).toHaveValue(description);
    if (body !== undefined) await expect(this.page.getByRole("textbox", { name: "Write your article (in markdown)" })).toHaveValue(body);
    await expect(this.page.getByRole("button", { name: "Publish Article" })).toBeEnabled();
  }

  async expectEditorHidden() {
    await expect(this.page.getByRole("button", { name: "Publish Article" })).toBeHidden();
  }
}
