import { test as base, expect, type Response } from "@playwright/test";

// The body is read as soon as the response arrives: it is lost once the page navigates.
type CreatedResource = { response: Response; body: Promise<any> };

type Fixtures = {
  articleCleanup: void;
  commentCleanup: void;
};

export const test = base.extend<Fixtures>({
  // Deletes every article published through the UI, even when the test fails.
  articleCleanup: [
    async ({ page, request }, use) => {
      const createdResources: CreatedResource[] = [];
      page.on("response", (response) => {
        const isArticleCreation =
          response.request().method() === "POST" &&
          /\/api\/articles\/?$/.test(response.url());
        if (isArticleCreation && response.ok())
          createdResources.push({ response, body: response.json() });
      });

      await use();

      for (const { response, body } of createdResources) {
        const { article } = await body;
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
  // Deletes every comment posted through the UI that the test did not delete itself.
  commentCleanup: [
    async ({ page, request }, use) => {
      const createdResources: CreatedResource[] = [];
      const deletedUrls = new Set<string>();
      page.on("response", (response) => {
        if (!response.ok()) return;
        const method = response.request().method();
        const url = response.url();
        if (method === "POST" && /\/comments\/?$/.test(url))
          createdResources.push({ response, body: response.json() });
        if (method === "DELETE" && /\/comments\/\d+$/.test(url))
          deletedUrls.add(url);
      });

      await use();

      for (const { response, body } of createdResources) {
        const { comment } = await body;
        const commentUrl = `${response.url().replace(/\/$/, "")}/${comment.id}`;
        if (deletedUrls.has(commentUrl)) continue;
        const authorization = (await response.request().allHeaders())[
          "authorization"
        ];
        const deleteResponse = await request.delete(commentUrl, {
          headers: { authorization },
        });
        expect(
          deleteResponse.ok(),
          `Cleanup of comment ${comment.id} failed with status ${deleteResponse.status()}`,
        ).toBe(true);
      }
    },
    { auto: true },
  ],
});

export { expect };
