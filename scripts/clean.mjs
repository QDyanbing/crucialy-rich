import { fileURLToPath } from "node:url";
import { cleanWorkspace } from "./clean-workspace.mjs";

await cleanWorkspace(fileURLToPath(new URL("../", import.meta.url)));
