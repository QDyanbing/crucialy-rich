import { createRef } from "react";
import {
  createDocument,
  createParagraph,
  createText,
  type DocumentNode,
} from "@crucialy-rich/core";
import { RichTextEditor, type RichTextEditorHandle } from "@crucialy-rich/react";

const value: DocumentNode = createDocument([createParagraph([createText("类型消费")])]);
const ref = createRef<RichTextEditorHandle>();
export const editor = (
  <RichTextEditor
    ref={ref}
    value={value}
    onChange={(next) => {
      const document: DocumentNode = next;
      void document;
    }}
  />
);
// @ts-expect-error The published model declaration must not degrade to any.
const invalid: DocumentNode = "not a document";
void invalid;
