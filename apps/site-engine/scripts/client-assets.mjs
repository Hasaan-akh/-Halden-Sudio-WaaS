import fs from 'node:fs';
import path from 'node:path';

const STAGED_MANIFEST_NAME = '.halden-staged-assets.json';
const RESERVED_ENGINE_FILES = new Set(['_headers']);

function listFilesRecursively(dirPath, rootDir = dirPath) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    if (entry.name === '.DS_Store') {
      continue;
    }
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursively(fullPath, rootDir));
    } else if (entry.isFile()) {
      results.push(path.relative(rootDir, fullPath));
    }
  }

  return results;
}

export function cleanupStagedClientAssets(siteEngineDir) {
  const publicDir = path.join(siteEngineDir, 'public');
  const manifestPath = path.join(siteEngineDir, STAGED_MANIFEST_NAME);

  if (fs.existsSync(manifestPath)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      const files = Array.isArray(manifest.files) ? manifest.files : [];
      for (const relPath of files) {
        const target = path.resolve(publicDir, relPath);
        if (target.startsWith(`${path.resolve(publicDir)}${path.sep}`)) {
          fs.rmSync(target, { force: true });
        }
      }
      const dirs = Array.isArray(manifest.dirs) ? [...manifest.dirs].sort((a, b) => b.length - a.length) : [];
      for (const relDir of dirs) {
        const targetDir = path.resolve(publicDir, relDir);
        if (
          targetDir.startsWith(`${path.resolve(publicDir)}${path.sep}`) &&
          fs.existsSync(targetDir) &&
          fs.readdirSync(targetDir).length === 0
        ) {
          fs.rmdirSync(targetDir);
        }
      }
    } catch {
      // Fall through to manifest removal
    }
    fs.rmSync(manifestPath, { force: true });
  }

  // Also ensure no leftover per-client images directory remains from prior sessions
  const leftoverImagesDir = path.join(publicDir, 'images');
  if (fs.existsSync(leftoverImagesDir)) {
    fs.rmSync(leftoverImagesDir, { recursive: true, force: true });
  }
}

export function stageClientPublicAssets({ clientId, clientsDir, siteEngineDir }) {
  cleanupStagedClientAssets(siteEngineDir);

  const resolvedClientsDir = path.resolve(clientsDir);
  const clientDir = path.resolve(resolvedClientsDir, clientId);
  if (!clientDir.startsWith(`${resolvedClientsDir}${path.sep}`)) {
    throw new Error(`Invalid client path outside clients directory: ${clientId}`);
  }

  const clientPublicDir = path.join(clientDir, 'public');
  if (!fs.existsSync(clientPublicDir) || !fs.statSync(clientPublicDir).isDirectory()) {
    return { stagedFiles: [] };
  }

  const publicDir = path.join(siteEngineDir, 'public');
  fs.mkdirSync(publicDir, { recursive: true });

  const relativeFiles = listFilesRecursively(clientPublicDir);
  const stagedFiles = [];
  const stagedDirs = new Set();

  for (const relPath of relativeFiles) {
    const normalizedRel = relPath.split(path.sep).join('/');
    if (RESERVED_ENGINE_FILES.has(normalizedRel)) {
      throw new Error(
        `Client "${clientId}" cannot define reserved engine public file "${normalizedRel}".`
      );
    }

    const src = path.join(clientPublicDir, relPath);
    const dest = path.resolve(publicDir, relPath);
    if (!dest.startsWith(`${path.resolve(publicDir)}${path.sep}`)) {
      throw new Error(`Refusing to stage asset outside public directory: ${relPath}`);
    }

    const destDir = path.dirname(dest);
    fs.mkdirSync(destDir, { recursive: true });
    fs.copyFileSync(src, dest);
    stagedFiles.push(relPath);

    let currentDir = path.relative(publicDir, destDir);
    while (currentDir && currentDir !== '.') {
      stagedDirs.add(currentDir);
      currentDir = path.dirname(currentDir);
    }
  }

  const manifestPath = path.join(siteEngineDir, STAGED_MANIFEST_NAME);
  fs.writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        clientId,
        files: stagedFiles,
        dirs: [...stagedDirs],
      },
      null,
      2
    )
  );

  return { stagedFiles };
}
