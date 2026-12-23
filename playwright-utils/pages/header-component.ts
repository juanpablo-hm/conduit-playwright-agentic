import { type Page, expect } from "@playwright/test";

export class HeaderComponent {
  constructor(private page: Page) {}

  async openHome() {
    await this.page.getByRole("navigation").getByRole("link", { name: "Home", exact: true }).click();
    await expect(this.page).toHaveURL("/");
  }

  async openNewArticleEditor() {
    await this.page.getByRole("navigation").getByRole("link", { name: "New Article" }).click();
    await expect(this.page).toHaveURL("/editor");
  }

  async readUsername(): Promise<string> {
    await expect(this.page.getByTestId("header-profile-link")).toBeVisible();
    return (await this.page.getByTestId("header-profile-link").innerText()).trim();
  }

  async expectNavigationLinks({ visible, hidden = [] }: { visible: string[]; hidden?: string[] }) {
    for (const name of visible) {
      await expect(this.page.getByRole("navigation").getByRole("link", { name })).toBeVisible();
    }
    for (const name of hidden) {
      await expect(this.page.getByRole("navigation").getByRole("link", { name })).toBeHidden();
    }
  }
}
