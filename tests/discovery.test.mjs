import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");

for (const locale of ["en", "fa"]) {
  const folder = locale === "fa" ? "fa/" : "";
  const domain = "https://blog.mehdieslami.ir/";
  const journal = locale === "fa" ? domain : domain + "en/";
  const articles = locale === "fa"
    ? ["pnpm-12-26-project-tools-fa", "ai-build-failure-review-fa"]
    : ["pnpm-12-26-project-tools", "ai-build-failure-review"];

  test(`Homepage discovery links are present in the ${locale} HTML without script execution`, async () => {
    const home = await read(`${folder}index.html`);
    const nav = home.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/)?.[0] ?? "";
    assert.ok(nav.includes(`href="${journal}"`));
    const fallback = home.match(/<ul class="blog-fallback"[^>]*>[\s\S]*?<\/ul>/)?.[0] ?? "";
    assert.doesNotMatch(fallback.split(">")[0], /\bhidden\b/);
    assert.equal((fallback.match(/<li>/g) ?? []).length, articles.length);
    for (const slug of articles) assert.ok(fallback.includes(`href="${journal}posts/${slug}/"`));
  });

  test(`Service evidence links directly to the ${locale} municipal warehouse case study`, async () => {
    const source = await read(`${folder}services/custom-web-applications/index.html`);
    const path = `${folder}projects/gorgan-warehouse/`;
    assert.ok(source.includes(`href="/${path}"`));
    assert.ok(!source.includes("#project-warehouse"));
    assert.match(await read(`${path}index.html`), /<h1\b/);
  });
}
