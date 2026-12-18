// apply-theme-classes.mjs: Replaces fixed Tailwind gray/indigo color classes with theme token classes (bg-card, text-foreground, border-border, bg-primary...) so the app follows the tweakcn theme. Run from the repo root: node apply-theme-classes.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

// Folders to update. components/ui is skipped: those are generated editor components.
const ROOTS = ["app", "components", "lib"];
const SKIP = [join("components", "ui"), "node_modules"];

// Variant prefixes kept as they are, for example hover: or focus-within:.
const V = "((?:(?:hover|focus|focus-within|focus-visible|disabled|placeholder|group-hover|active):)*)";

// Fixed class -> theme class. Order matters: specific patterns first.
const MAP = [
  // Overlays and translucent tints stay as they are.
  // Backgrounds
  [/bg-white(?![\w/-])/, "bg-card"],
  [/bg-zinc-(?:50|100)(?![\w/-])/, "bg-muted"],
  [/bg-zinc-200(?![\w/-])/, "bg-secondary"],
  [/bg-zinc-400\/40(?![\w-])/, "bg-muted"],
  [/bg-zinc-700(?![\w/-])/, "bg-primary/90"],
  [/bg-(?:zinc-(?:800|900)|indigo-600|black)(?![\w/-])/, "bg-primary"],
  [/bg-zinc-950(?![\w/-])/, "bg-background"],
  [/bg-indigo-50(?![\w/-])/, "bg-accent"],
  // Text
  [/text-white(?![\w/-])/, "text-primary-foreground"],
  [/text-zinc-(?:700|800|900)(?![\w/-])/, "text-foreground"],
  [/text-(?:zinc-(?:400|500|600)|gray-(?:400|500)|slate-500)(?![\w/-])/, "text-muted-foreground"],
  [/text-indigo-(?:600|700)(?![\w/-])/, "text-primary"],
  // Borders
  [/border-zinc-(?:100|200)(?![\w/-])/, "border-border"],
  [/border-zinc-300(?![\w/-])/, "border-input"],
  [/border-zinc-(?:400|500)(?![\w/-])/, "border-primary/50"],
  [/border-indigo-(?:300|400|500)(?![\w/-])/, "border-primary"],
  // Rings
  [/ring-(?:indigo|zinc)-500(?=\/|(?![\w-]))/, "ring-ring"],
];

// Removes dark: classes for grays/indigo/white/black: the theme tokens already switch in dark mode.
const DARK = /\s*dark:(?:(?:hover|focus|focus-within|disabled|placeholder|group-hover):)*(?:bg|text|border|ring|divide)-(?:(?:zinc|gray|slate|neutral|indigo)-\d+|white|black)(?:\/\d+)?(?![\w-])/g;

function files(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (SKIP.some((s) => path === s || path.startsWith(s + "/") || path.startsWith(s + "\\"))) continue;
    if (statSync(path).isDirectory()) files(path, out);
    else if (/\.(tsx|ts)$/.test(name)) out.push(path);
  }
  return out;
}

let changedFiles = 0;
let changes = 0;
for (const root of ROOTS) {
  for (const file of files(root)) {
    const before = readFileSync(file, "utf8");
    let after = before.replace(DARK, () => (changes++, ""));
    for (const [pattern, replacement] of MAP) {
      const re = new RegExp(`(?<![\\w-])${V}${pattern.source}`, "g");
      after = after.replace(re, (_m, variants) => (changes++, `${variants}${replacement}`));
    }
    if (after !== before) {
      writeFileSync(file, after);
      changedFiles++;
      console.log("updated", file);
    }
  }
}
console.log(`${changes} classes changed in ${changedFiles} files`);