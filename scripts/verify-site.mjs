import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

const ASSET_PATTERN =
  /\/(?:leadtop|polaris|helios)\/[A-Za-z0-9_./-]+\.(?:png|jpg|jpeg|svg|webp|avif)/g;

const BANNED_PATTERNS = [
  { label: "wp_http_validate_url", regex: /\bwp_http_validate_url\b/ },
  { label: "GITHUB_PAGES", regex: /\bGITHUB_PAGES\b/ },
  { label: "unoptimized: true", regex: /\bunoptimized\s*:\s*true\b/ },
];

const TEXT_EXTENSIONS = new Set([
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".css",
  ".json",
  ".php",
]);

function rel(filePath) {
  return path.relative(ROOT, filePath).replace(/\\/g, "/");
}

function walkFiles(dirPath, predicate = () => true) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;

  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (entry.name === ".DS_Store") continue;
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, predicate));
    } else if (entry.isFile() && predicate(fullPath, entry.name)) {
      results.push(fullPath);
    }
  }
  return results.sort();
}

function checkJsSyntax(failures) {
  const targets = [
    path.join(ROOT, "next.config.mjs"),
    ...walkFiles(path.join(ROOT, "lib"), (_, name) => name.endsWith(".js")),
    path.join(ROOT, "app", "robots.js"),
    path.join(ROOT, "app", "sitemap.js"),
    ...walkFiles(path.join(ROOT, "app", "api"), (_, name) => name === "route.js"),
    path.join(ROOT, "components", "servicePageData.js"),
  ];

  let checkedCount = 0;
  for (const target of targets) {
    if (!fs.existsSync(target)) {
      failures.push(`[js-syntax] Missing expected file: ${rel(target)}`);
      continue;
    }
    try {
      execFileSync(process.execPath, ["--check", target], { stdio: "pipe" });
      checkedCount += 1;
    } catch (error) {
      const stderr = error.stderr?.toString().trim() || error.message;
      failures.push(`[js-syntax] Syntax error in ${rel(target)}:\n${stderr}`);
    }
  }
  return checkedCount;
}

function verifyCssBracesInFile(filePath, failures) {
  const source = fs.readFileSync(filePath, "utf8");
  let depth = 0;
  let line = 1;
  let state = "normal";
  const openLines = [];

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];

    if (ch === "\n") {
      line += 1;
    }

    if (state === "comment") {
      if (ch === "*" && next === "/") {
        state = "normal";
        i += 1;
      }
      continue;
    }

    if (state === "single") {
      if (ch === "\\") {
        if (next === "\n") line += 1;
        i += 1;
      } else if (ch === "'" || ch === "\n") {
        state = "normal";
      }
      continue;
    }

    if (state === "double") {
      if (ch === "\\") {
        if (next === "\n") line += 1;
        i += 1;
      } else if (ch === '"' || ch === "\n") {
        state = "normal";
      }
      continue;
    }

    if (ch === "/" && next === "*") {
      state = "comment";
      i += 1;
      continue;
    }

    if (ch === "'") {
      state = "single";
      continue;
    }

    if (ch === '"') {
      state = "double";
      continue;
    }

    if (ch === "{") {
      depth += 1;
      openLines.push(line);
    } else if (ch === "}") {
      depth -= 1;
      if (depth < 0) {
        failures.push(
          `[css-braces] Unexpected closing '}' in ${rel(filePath)} at line ${line}`
        );
        return;
      }
      openLines.pop();
    }
  }

  if (state === "comment") {
    failures.push(`[css-braces] Unterminated comment in ${rel(filePath)}`);
  } else if (depth !== 0) {
    const lastOpen = openLines[openLines.length - 1] ?? "?";
    failures.push(
      `[css-braces] Unbalanced braces in ${rel(filePath)} (net ${depth > 0 ? `+${depth}` : depth}, last unclosed '{' near line ${lastOpen})`
    );
  }
}

function checkCssBraces(failures) {
  const cssFiles = [
    ...walkFiles(path.join(ROOT, "app"), (_, name) => name.endsWith(".css")),
    ...walkFiles(path.join(ROOT, "components"), (_, name) => name.endsWith(".css")),
  ];

  for (const cssFile of cssFiles) {
    verifyCssBracesInFile(cssFile, failures);
  }
  return cssFiles.length;
}

function checkStaticAssets(failures) {
  const sourceFiles = [
    ...walkFiles(path.join(ROOT, "app"), (fp) => TEXT_EXTENSIONS.has(path.extname(fp))),
    ...walkFiles(path.join(ROOT, "components"), (fp) => TEXT_EXTENSIONS.has(path.extname(fp))),
    ...walkFiles(path.join(ROOT, "lib"), (fp) => TEXT_EXTENSIONS.has(path.extname(fp))),
  ];

  const referencedAssets = new Map();

  for (const filePath of sourceFiles) {
    const content = fs.readFileSync(filePath, "utf8");
    const matches = content.match(ASSET_PATTERN);
    if (!matches) continue;

    for (const assetPath of matches) {
      if (!referencedAssets.has(assetPath)) {
        referencedAssets.set(assetPath, new Set());
      }
      referencedAssets.get(assetPath).add(rel(filePath));
    }
  }

  for (const [assetPath, refs] of referencedAssets.entries()) {
    const diskPath = path.join(ROOT, "public", assetPath.slice(1));
    if (!fs.existsSync(diskPath)) {
      failures.push(
        `[static-assets] Missing public${assetPath} (referenced in ${Array.from(refs).join(", ")})`
      );
    }
  }

  return referencedAssets.size;
}

function checkBannedPatterns(failures) {
  const filesToScan = [
    path.join(ROOT, "next.config.mjs"),
    path.join(ROOT, ".env.example"),
    ...walkFiles(path.join(ROOT, "app"), (fp) => TEXT_EXTENSIONS.has(path.extname(fp))),
    ...walkFiles(path.join(ROOT, "components"), (fp) => TEXT_EXTENSIONS.has(path.extname(fp))),
    ...walkFiles(path.join(ROOT, "lib"), (fp) => TEXT_EXTENSIONS.has(path.extname(fp))),
    ...walkFiles(path.join(ROOT, "wordpress"), (fp) => TEXT_EXTENSIONS.has(path.extname(fp))),
  ].filter((fp) => fs.existsSync(fp));

  for (const filePath of filesToScan) {
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    lines.forEach((lineText, idx) => {
      for (const { label, regex } of BANNED_PATTERNS) {
        if (regex.test(lineText)) {
          failures.push(
            `[banned-pattern] Found "${label}" in ${rel(filePath)}:${idx + 1}`
          );
        }
      }
    });
  }

  return filesToScan.length;
}

const failures = [];
const jsCount = checkJsSyntax(failures);
const cssCount = checkCssBraces(failures);
const assetCount = checkStaticAssets(failures);
const scannedForBanned = checkBannedPatterns(failures);

if (failures.length > 0) {
  console.error(`Site verification FAILED (${failures.length} issue${failures.length === 1 ? "" : "s"}):`);
  for (const failure of failures) {
    console.error(`  - ${failure}`);
  }
  process.exit(1);
}

console.log(
  [
    "Site verification PASSED:",
    `  - JS syntax (node --check): ${jsCount} files OK`,
    `  - CSS brace balance: ${cssCount} stylesheets OK`,
    `  - Public static assets: ${assetCount} unique referenced paths exist`,
    `  - Banned patterns: 0 regressions across ${scannedForBanned} source files`,
  ].join("\n")
);
