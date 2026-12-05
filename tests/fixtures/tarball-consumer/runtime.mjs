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

const document = createDocument([createParagraph([createText("归档消费")])]);
assert.equal(validateDocument(document).valid, true);
assert.match(
  renderToStaticMarkup(createElement(RichTextEditor, { value: document })),
  /归档消费/,
);
for (const name of ["core", "react"]) {
  const manifest = await import(`@crucialy-rich/${name}/package.json`, {
    with: { type: "json" },
  });
  assert.equal(manifest.default.type, "module");
  await assert.rejects(import(`@crucialy-rich/${name}/src/index.ts`), {
    code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
  });
}
