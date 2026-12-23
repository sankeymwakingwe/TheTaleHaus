// Builds sitemap.xml and a plain-HTML fallback (<noscript id="seo">) in each
// page from assets/js/content.js, so crawlers that don't run JavaScript still
// see the studio's text and links. Run on every deploy: node tools/build-seo.js
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
global.window = {};
require(path.join(root, "assets/js/content.js"));
const H = window.HAUS;
const SITE = "https://thetale.haus/";
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const plain = (t) => String(t || "").replace(/\*/g, "").replace(/\[\[|\]\]/g, "");
const projects = H.projects.filter((p) => p.show ?? Boolean(p.cover));
const today = new Date().toISOString().slice(0, 10);

const urls = [
  ["", "1.0"], ["projects.html", "0.8"], ["services.html", "0.8"], ["about.html", "0.7"],
  ...H.services.map((s) => [`services.html?s=${s.slug}`, "0.7"]),
  ...projects.map((p) => [`project.html?p=${p.slug}`, "0.6"]),
];
fs.writeFileSync(path.join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(([u, pr]) => `  <url><loc>${esc(SITE + u)}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join("\n") +
  `\n</urlset>\n`);

const links = (list) => `<ul>${list.map(([href, text]) => `<li><a href="${esc(href)}">${esc(text)}</a></li>`).join("")}</ul>`;
const block = `<noscript id="seo">
    <h1>${esc(H.name)} — Creative Agency &amp; Production Company in Tanzania</h1>
    <p>${esc(plain(H.about.statement))}</p>
    ${H.about.paragraphs.map((p) => `<p>${esc(plain(p))}</p>`).join("")}
    <h2>Services</h2>
    ${links(H.services.map((s) => [`services.html?s=${s.slug}`, `${s.title} — ${s.blurb || ""}`]))}
    <h2>Projects</h2>
    ${links(projects.map((p) => [`project.html?p=${p.slug}`, `${p.title} — ${p.tag}`]))}
    <h2>Contact</h2>
    <p><a href="mailto:${esc(H.contact.email)}">${esc(H.contact.email)}</a> · <a href="https://wa.me/${esc(H.contact.whatsapp)}">WhatsApp +${esc(H.contact.whatsapp)}</a> · <a href="${esc(H.contact.instagram)}">Instagram</a> · <a href="${esc(H.contact.youtube)}">YouTube</a></p>
    ${links([["index.html", "Home"], ["projects.html", "Work"], ["services.html", "Services"], ["about.html", "About us"]])}
  </noscript>`;

for (const f of ["index.html", "projects.html", "project.html", "services.html", "about.html"]) {
  const file = path.join(root, f);
  let html = fs.readFileSync(file, "utf8");
  html = /<noscript id="seo">[\s\S]*?<\/noscript>/.test(html)
    ? html.replace(/<noscript id="seo">[\s\S]*?<\/noscript>/, block)
    : html.replace("<main></main>", `<main></main>\n  ${block}`);
  fs.writeFileSync(file, html);
}
console.log(`sitemap.xml: ${urls.length} URLs; noscript fallback written to 5 pages`);
