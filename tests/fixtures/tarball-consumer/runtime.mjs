import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  createDocument,
  createParagraph,
  createText,
  validateDocument,
} from "@crucialy-rich/core";
import { RichTextEditor } from "@crucialy-rich/react";
import { fileURLToPath } from "node:url";
import { relative, isAbsolute, sep } from "node:path";

const document = createDocument([createParagraph([createText("归档消费")])]);
assert.equal(validateDocument(document).valid, true);
assert.match(
  renderToStaticMarkup(createElement(RichTextEditor, { value: document })),
  /归档消费/,
);
for (const name of ["core", "react"]) {
  const moduleRoot = fileURLToPath(
    new URL(`./node_modules/@crucialy-rich/${name}/`, import.meta.url),
  );
  const runtime = fileURLToPath(import.meta.resolve(`@crucialy-rich/${name}`));
  const path = relative(moduleRoot, runtime);
  assert.ok(!isAbsolute(path) && path !== ".." && !path.startsWith(`..${sep}`));
  const manifest = await import(`@crucialy-rich/${name}/package.json`, {
    with: { type: "json" },
  });
  assert.equal(manifest.default.type, "module");
  await assert.rejects(import(`@crucialy-rich/${name}/src/index.ts`), {
    code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
  });
}
for (const name of ["typescript", "tar"]) {
  await assert.rejects(import(name), { code: "ERR_MODULE_NOT_FOUND" });
}
