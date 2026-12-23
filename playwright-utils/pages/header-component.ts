import { type Page, expect } from "@playwright/test";

export class HeaderComponent {
  constructor(private page: Page) {}

  async openHome() {
    await this.page.getByRole("link", { name: "Home", exact: true }).click();
    await expect(this.page).toHaveURL("/");
  }

  async openNewArticleEditor() {
    await this.page.getByRole("link", { name: "New Article" }).click();
    await expect(this.page).toHaveURL("/editor");
  }

  async readUsername(): Promise<string> {
    const profileLink = this.page.getByRole("navigation").locator('a[href^="/profile/"]');
    await expect(profileLink).toBeVisible();
    return (await profileLink.innerText()).trim();
  }

  async expectNavigationLinks({ visible, hidden = [] }: { visible: string[]; hidden?: string[] }) {
    for (const name of visible) {
      await expect(this.page.getByRole("link", { name })).toBeVisible();
    }
    for (const name of hidden) {
      await expect(this.page.getByRole("link", { name })).toBeHidden();
    }
  }
}
