import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const backendRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const scanRoots = ["src", "scripts", "test"];
const files = [];

function visit(directory) {
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) visit(path);
    else if (extname(entry.name) === ".js" && path !== fileURLToPath(import.meta.url)) files.push(path);
  }
}

for (const root of scanRoots) visit(join(backendRoot, root));

for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || `Syntax check failed: ${relative(backendRoot, file)}\n`);
    process.exit(result.status || 1);
  }
}

console.log(`Syntax OK (${files.length} JavaScript files).`);
