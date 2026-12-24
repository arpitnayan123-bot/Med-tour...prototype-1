/**
 * Lets `node --test` import the app's TypeScript modules directly.
 * Node 26 strips types natively; the only gap is extensionless relative imports
 * (e.g. `./catalog`), which this resolve hook fills in with `.ts`.
 */
import { registerHooks } from "node:module";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
        for (const ext of [".ts", ".tsx", "/index.ts"]) {
          const candidate = new URL(specifier + ext, context.parentURL);
          if (fs.existsSync(fileURLToPath(candidate))) return nextResolve(specifier + ext, context);
        }
      }
      throw err;
    }
  },
});
