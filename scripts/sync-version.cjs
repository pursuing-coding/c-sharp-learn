#!/usr/bin/env node
"use strict";

const { createHash } = require("node:crypto");
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const htmlPath = join(root, "index.html");
const html = readFileSync(htmlPath, "utf8");
const assets = [...html.matchAll(/(?:src|href)="([\w./-]+\.(?:css|js))(\?v=[0-9a-f]+)?"/g)]
  .map(([, file, q]) => [file, q || ""]);

const hash = createHash("sha256");
for (const [file] of [...assets].sort((a, b) => a[0].localeCompare(b[0]))) {
  hash.update(readFileSync(join(root, file)));
}
const expected = "?v=" + hash.digest("hex").slice(0, 12);

if (process.argv.includes("--check")) {
  const stale = assets.filter(([, q]) => q !== expected);
  if (stale.length > 0) {
    console.error("Stale asset version in index.html; expected", expected);
    process.exit(1);
  }
  console.log("Asset versions match:", expected);
} else {
  const updated = html.replace(/((?:src|href)="[\w./-]+\.(?:css|js))(\?v=[0-9a-f]+)?(?=")/g, "$1" + expected);
  writeFileSync(htmlPath, updated);
  console.log("Updated index.html asset versions to:", expected);
}
