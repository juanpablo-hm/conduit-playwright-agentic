import type { Page } from "@playwright/test";
import { ArticlePage } from "../pages/article-page";
import { EditorPage } from "../pages/editor-page";
import { HeaderComponent } from "../pages/header-component";
import { HomePage } from "../pages/home-page";

export class PageManager {
  readonly articlePage: ArticlePage;
  readonly editorPage: EditorPage;
  readonly headerComponent: HeaderComponent;
  readonly homePage: HomePage;

  constructor(page: Page) {
    this.articlePage = new ArticlePage(page);
    this.editorPage = new EditorPage(page);
    this.headerComponent = new HeaderComponent(page);
    this.homePage = new HomePage(page);
  }
}
