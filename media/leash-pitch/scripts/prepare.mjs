import fs from "node:fs";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "../../..");
const project = path.resolve(import.meta.dirname, "..");
const pub = path.join(project, "public");
fs.mkdirSync(path.join(pub, "assets"), { recursive: true });
fs.mkdirSync(path.join(pub, "fonts"), { recursive: true });
fs.mkdirSync(path.join(project, "out"), { recursive: true });
for (const file of [
  "leash-hero.webp",
  "agent.webp",
  "shield.webp",
  "pass.webp",
])
  fs.copyFileSync(
    path.join(root, "apps/web/public/art", file),
    path.join(pub, "assets", file),
  );
for (const file of [
  "owner-desktop.png",
  "hosted-research-result.png",
  "qualification-locked.png",
]) {
  const source = path.join(project, "fixtures", file);
  fs.copyFileSync(source, path.join(pub, "assets", file));
}
for (const [family, weight] of [
  ["anton", 400],
  ["inter", 500],
  ["inter", 600],
  ["inter", 700],
]) {
  const name = `${family}-latin-${weight}-normal.woff2`;
  fs.copyFileSync(
    path.join(root, "apps/web/node_modules/@fontsource", family, "files", name),
    path.join(pub, "fonts", name),
  );
}
const live = JSON.parse(
  fs.readFileSync(
    path.join(root, "docs/deployments/onleash-qualified-agent.json"),
    "utf8",
  ),
);
const rejected = JSON.parse(
  fs.readFileSync(
    path.join(root, "docs/deployments/onleash-policy-rejection.json"),
    "utf8",
  ),
);
const allowed = live.transactions.find((t) =>
  t.operation_id.endsWith(":receipt:submit"),
);
const chrome = fs.readFileSync(
  path.join(root, "apps/web/src/app/chrome.tsx"),
  "utf8",
);
const logo = chrome.match(/d="(M18\.44[^"]+)"/)[1];
fs.writeFileSync(
  path.join(project, "src/evidence.json"),
  JSON.stringify({ live, rejected, allowed, logo }, null, 2) + "\n",
);
console.log("Prepared repo assets, fonts and exact public evidence.");
