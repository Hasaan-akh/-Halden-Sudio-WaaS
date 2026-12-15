import fs from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const portalSrcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.test-dist', 'src');

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const targetBase = path.resolve(portalSrcRoot, specifier.slice(2));
      const candidates = [`${targetBase}.js`, path.join(targetBase, 'index.js')];
      for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
          return nextResolve(pathToFileURL(candidate).href, context);
        }
      }
    }

    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      context.parentURL?.startsWith('file://') &&
      !path.extname(specifier)
    ) {
      const parentPath = fileURLToPath(context.parentURL);
      const baseTarget = path.resolve(path.dirname(parentPath), specifier);
      const candidates = [`${baseTarget}.js`, path.join(baseTarget, 'index.js')];

      for (const candidate of candidates) {
        if (fs.existsSync(candidate)) {
          return nextResolve(pathToFileURL(candidate).href, context);
        }
      }
    }

    return nextResolve(specifier, context);
  },
});
