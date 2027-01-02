import assert from "node:assert/strict";
import ts from "typescript";

export function collectPackageSpecifiers(path, content) {
  assert.ok(typeof content === "string" && content.trim(), `${path} 不能为空`);
  const file = ts.createSourceFile(path, content, ts.ScriptTarget.Latest);
  const diagnostic = file.parseDiagnostics[0];
  if (diagnostic) {
    throw new Error(
      `${path} 语法错误：${ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")}`,
    );
  }

  const specifiers = new Set();
  function add(literal) {
    assert.ok(
      literal && ts.isStringLiteralLike(literal),
      `${path} 只允许字面量模块引用`,
    );
    specifiers.add(literal.text);
  }
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier) add(node.moduleSpecifier);
    } else if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) add(node.arguments[0]);
      if (ts.isIdentifier(node.expression) && node.expression.text === "require") {
        throw new Error(`${path} 不允许 CommonJS require 调用`);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return [...specifiers];
}
