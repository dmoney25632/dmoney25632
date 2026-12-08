// Builds assets/projects/*.svg: terminal-style cards for public repos + a locked "vault" panel for private ones.
// Public repo stats are fetched live; private repos are never queried, only shown by name.
import { mkdirSync, writeFileSync } from "node:fs";

const OWNER = "dmoney25632";
const TOKEN = process.env.GH_STATS_TOKEN || process.env.GITHUB_TOKEN;
if (!TOKEN) throw new Error("Set GITHUB_TOKEN");

const PUBLIC = [
  { repo: "pqe", title: "pqe", tag: "post-quantum crypto", blurb: ["Find the cryptography quantum computers will", "break, and fix it. Site checker, MCP server,", "code scanner (SARIF + CBOM)."] },
  { repo: "mcpaudit", title: "mcpaudit", tag: "MCP security", blurb: ["Scan, guard and verify MCP servers: security", "auditing, an enforcing proxy and a web UI for", "the Model Context Protocol."] },
  { repo: "whatsrunning", title: "whatsrunning", tag: "network visibility", blurb: ["See what every device on your home network is", "talking to, from your laptop. No router changes,", "metadata only. macOS · Linux · Windows."] },
  { repo: "tgf", title: "tgf · Iron Horizon", tag: "browser FPS", blurb: ["A modern military FPS that runs in your browser.", "Survival, missions and online co-op. Built with", "Three.js + Next.js."] },
];
const VAULT = [
  { name: "valspark", line: "the shop console for tire stores", site: "valspark.ai" },
  { name: "evrcad-insurance", line: "ops platform for Medicare agencies", site: "evrcad.com" },
  { name: "6861636bllm", line: null, site: null }, // fully redacted
];

const q = `query{ ${PUBLIC.map((p, i) => `r${i}: repository(owner:"${OWNER}", name:"${p.repo}"){ stargazerCount forkCount pushedAt homepageUrl primaryLanguage{ name color } }`).join(" ")} }`;
let data;
for (let a = 1; ; a++) {
  try {
    const res = await fetch("https://api.github.com/graphql", { method: "POST", headers: { Authorization: `bearer ${TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ query: q }) });
    ({ data } = await res.json());
    if (!data) throw new Error("no data");
    break;
  } catch (e) { if (a >= 3) throw e; await new Promise((r) => setTimeout(r, 5000 * a)); }
}

const C = { bg: "#0d1117", panel: "#161b22", line: "#30363d", green: "#39d353", dim: "#8b949e", text: "#e6edf3", key: "#ffa657", red: "#ff7b72" };
const FONT = `font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ago = (iso) => {
  const d = (Date.now() - new Date(iso)) / 864e5;
  return d < 1 ? "today" : d < 2 ? "yesterday" : d < 30 ? `${Math.floor(d)}d ago` : `${Math.floor(d / 30)}mo ago`;
};
const style = `<style>.cur{animation:b 1s steps(1) infinite}@keyframes b{50%{opacity:0}}</style>`;

mkdirSync("assets/projects", { recursive: true });

// ---- public cards (420 x 170)
PUBLIC.forEach((p, i) => {
  const r = data[`r${i}`];
  const W = 420, H = 170;
  const lang = r.primaryLanguage || { name: "—", color: C.dim };
  let site = (r.homepageUrl || "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  if (site.startsWith("npmjs.com")) site = "npm package";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${FONT}>${style}
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="10" fill="${C.bg}" stroke="${C.line}"/>
<path d="M.5 10.5a10 10 0 0 1 10-10h${W - 21}a10 10 0 0 1 10 10v18H.5z" fill="${C.panel}"/><line x1="0" y1="28.5" x2="${W}" y2="28.5" stroke="${C.line}"/>
<circle cx="16" cy="14.5" r="4.5" fill="#ff5f57"/><circle cx="31" cy="14.5" r="4.5" fill="#febc2e"/><circle cx="46" cy="14.5" r="4.5" fill="#28c840"/>
<text x="${W - 14}" y="19" text-anchor="end" font-size="10.5" fill="${C.green}">● PUBLIC</text>
<text x="18" y="56" font-size="17" font-weight="700" fill="${C.text}"><tspan fill="${C.green}">❯ </tspan>${esc(p.title)}</text>
<text x="18" y="74" font-size="11" fill="${C.key}">${esc(p.tag)}</text>
${p.blurb.map((l, j) => `<text x="18" y="${96 + j * 15}" font-size="11.5" fill="${C.dim}">${esc(l)}</text>`).join("")}
<line x1="18" y1="${H - 26}" x2="${W - 18}" y2="${H - 26}" stroke="${C.line}" stroke-dasharray="2 3"/>
<circle cx="23" cy="${H - 12}" r="4.5" fill="${lang.color}"/><text x="33" y="${H - 8}" font-size="11" fill="${C.text}">${esc(lang.name)}</text>
<text x="${W - 18}" y="${H - 8}" text-anchor="end" font-size="11" fill="${C.dim}">★ ${r.stargazerCount}  ⑂ ${r.forkCount}  · pushed ${ago(r.pushedAt)}</text>
${site ? `<text x="${W - 18}" y="74" text-anchor="end" font-size="11" fill="${C.green}">${esc(site.length > 22 ? site.slice(0, 21) + "…" : site)} ↗</text>` : ""}
</svg>`;
  writeFileSync(`assets/projects/${p.repo}.svg`, svg);
});

// ---- vault panel (860 wide)
{
  const W = 860, ROW = 34, H = 74 + (VAULT.length - 1) * ROW + 24;
  let rows = "";
  VAULT.forEach((v, i) => {
    const y = 74 + i * ROW;
    rows += `<rect x="18" y="${y - 20}" width="${W - 36}" height="${ROW - 6}" rx="6" fill="${C.panel}" stroke="${C.line}"/>
<text x="34" y="${y}" font-size="13">🔒</text>
<text x="58" y="${y}" font-size="13.5" font-weight="700" fill="${C.text}">${esc(v.name)}</text>`;
    if (v.line) rows += `<text x="250" y="${y}" font-size="12" fill="${C.dim}">${esc(v.line)}</text>`;
    else rows += `<rect x="250" y="${y - 11}" width="260" height="13" rx="2" fill="${C.line}"/><text x="520" y="${y}" font-size="11" fill="${C.red}">[REDACTED]</text>`;
    rows += `<text x="${W - 34}" y="${y}" text-anchor="end" font-size="11" fill="${v.site ? C.green : C.red}">${v.site ? esc(v.site) : "ACCESS DENIED"}</text>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${FONT}>${style}
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="10" fill="${C.bg}" stroke="${C.line}"/>
<path d="M.5 10.5a10 10 0 0 1 10-10h${W - 21}a10 10 0 0 1 10 10v18H.5z" fill="${C.panel}"/><line x1="0" y1="28.5" x2="${W}" y2="28.5" stroke="${C.line}"/>
<circle cx="16" cy="14.5" r="4.5" fill="#ff5f57"/><circle cx="31" cy="14.5" r="4.5" fill="#febc2e"/><circle cx="46" cy="14.5" r="4.5" fill="#28c840"/>
<text x="${W / 2}" y="19" text-anchor="middle" font-size="11" fill="${C.dim}">~/vault — private</text>
<text x="${W - 14}" y="19" text-anchor="end" font-size="10.5" fill="${C.red}">● LOCKED</text>
<text x="18" y="48" font-size="12" fill="${C.dim}"><tspan fill="${C.green}">$</tspan> ls -la ~/vault<tspan class="cur" fill="${C.green}"> ▍</tspan></text>
${rows}
<text x="${W - 18}" y="48" text-anchor="end" font-size="10.5" fill="${C.dim}">closed source · invite only</text>
</svg>`;
  writeFileSync("assets/projects/vault.svg", svg);
}
console.log("projects:", PUBLIC.map((p, i) => `${p.repo}★${data["r" + i].stargazerCount}`).join(" "), "+ vault");
