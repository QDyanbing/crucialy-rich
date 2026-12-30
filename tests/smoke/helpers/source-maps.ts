export const sourceMapBundle =
  "export const value = 1;\n//# sourceMappingURL=index.js.map\n";
export function sourceMapFixture(patch: Record<string, unknown> = {}) {
  return {
    version: 3,
    sources: ["../src/index.ts"],
    sourcesContent: ["export const value = 1;"],
    names: ["value"],
    mappings: "AAAA",
    ...patch,
  };
}
import { encode } from "@jridgewell/sourcemap-codec";
import type { SourceMapMappings } from "@jridgewell/sourcemap-codec";

export function mappedSourceFixture(
  mappings: SourceMapMappings,
  patch: Record<string, unknown> = {},
) {
  return sourceMapFixture({ ...patch, mappings: encode(mappings) });
}
