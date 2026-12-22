import { test as base, expect, type Response } from "@playwright/test";

type Fixtures = {
  articleCleanup: void;
};

export const test = base.extend<Fixtures>({
  // Deletes every article published through the UI, even when the test fails.
  articleCleanup: [
    async ({ page, request }, use) => {
      const createdResponses: Response[] = [];
      page.on("response", (response) => {
        const isArticleCreation =
          response.request().method() === "POST" &&
          /\/api\/articles\/?$/.test(response.url());
        if (isArticleCreation && response.ok()) createdResponses.push(response);
      });

      await use();

      for (const response of createdResponses) {
        const { article } = await response.json();
        const articleUrl = `${response.url().replace(/\/$/, "")}/${encodeURIComponent(article.slug)}`;
        const authorization = (await response.request().allHeaders())[
          "authorization"
        ];
        const deleteResponse = await request.delete(articleUrl, {
          headers: { authorization },
        });
        expect(
          deleteResponse.ok(),
          `Cleanup of article "${article.slug}" failed with status ${deleteResponse.status()}`,
        ).toBe(true);
      }
    },
    { auto: true },
  ],
});

export { expect };
