import { randomUUID } from "node:crypto";

export function createArticleData() {
  const uniqueId = randomUUID();
  return {
    title: `Playwright article ${uniqueId}`,
    description: `Description ${uniqueId}`,
    body: `Body ${uniqueId}`,
  };
}

export function createCommentText() {
  return `Playwright comment ${randomUUID()}`;
}
