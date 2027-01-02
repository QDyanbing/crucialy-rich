import assert from "node:assert/strict";
import { isBuiltin } from "node:module";
import ts from "typescript";
import { packageNamePattern } from "./package-artifacts.mjs";

function packageName(specifier, context) {
  const segments = specifier.split("/");
  const name = segments.splice(0, specifier.startsWith("@") ? 2 : 1).join("/");
  assert.ok(
    packageNamePattern.test(name) &&
      !isBuiltin(specifier) &&
      segments.every((segment) => /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(segment)),
    `${context} 不支持的模块引用：${specifier}`,
  );
  return name;
}

export function validatePackageImports(manifest, path, content) {
  const context = `${manifest.name} ${path}`;
  const names = new Set();
  for (const specifier of collectPackageSpecifiers(path, content)) {
    const name = packageName(specifier, context);
    const requiredPeer =
      Object.hasOwn(manifest.peerDependencies ?? {}, name) &&
      manifest.peerDependenciesMeta?.[name]?.optional !== true;
    assert.ok(
      !Object.hasOwn(manifest.optionalDependencies ?? {}, name) &&
        (Object.hasOwn(manifest.dependencies ?? {}, name) || requiredPeer),
      `${context} 引用了 ${specifier}，必须由本包声明必需依赖：${name}`,
    );
    names.add(name);
  }
  return [...names].sort();
}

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
  assert.ok(
    !file.referencedFiles.length && !file.typeReferenceDirectives.length,
    `${path} 不允许额外的三斜线 path/types 引用`,
  );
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
    } else if (ts.isImportTypeNode(node)) {
      add(node.argument.literal);
    } else if (ts.isExternalModuleReference(node)) {
      add(node.expression);
    } else if (
      ts.isModuleDeclaration(node) &&
      ts.isStringLiteral(node.name) &&
      ts.isExternalModule(file)
    ) {
      add(node.name);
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
