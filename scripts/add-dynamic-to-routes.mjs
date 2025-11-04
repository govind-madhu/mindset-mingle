import fs from 'fs/promises';
import path from 'path';

const root = path.resolve(process.cwd(), 'src', 'app', 'api');

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walk(full));
    } else if (entry.isFile() && entry.name === 'route.ts') {
      files.push(full);
    }
  }
  return files;
}

async function insertDynamic(file) {
  const raw = await fs.readFile(file, 'utf8');
  if (raw.includes('export const dynamic')) {
    return false;
  }

  // Find last import statement
  const importRegex = /^import .*;$/gm;
  let lastMatch;
  let match;
  while ((match = importRegex.exec(raw)) !== null) {
    lastMatch = match;
  }

  const dynamicLine = 'export const dynamic = "force-dynamic";\n\n';

  let updated;
  if (lastMatch) {
    const insertPos = lastMatch.index + lastMatch[0].length;
    updated = raw.slice(0, insertPos) + '\n' + dynamicLine + raw.slice(insertPos).replace(/^\n/, '');
  } else {
    // No imports - just prepend
    updated = dynamicLine + raw;
  }

  await fs.writeFile(file, updated, 'utf8');
  return true;
}

(async function main(){
  try {
    const files = await walk(root);
    console.log(`Found ${files.length} route.ts files under src/app/api`);
    let changed = 0;
    for (const f of files) {
      const did = await insertDynamic(f);
      if (did) {
        console.log(`Updated: ${f}`);
        changed++;
      }
    }
    console.log(`Done. Modified ${changed} files.`);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();