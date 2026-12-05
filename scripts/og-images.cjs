"use strict";

// Generates Open Graph images for blog posts that don't set `open_graph.image`.
//
//   open_graph.illustration set   → "illustration" template (image card on the right)
//   no illustration               → "centered" template
//   open_graph.image set          → hand-made image, nothing generated
//
// Output: dist/blog/<slug>/og-image.webp (the path src/blog/blog.11tydata.js
// gives the templates). Renders are cached in .cache/og/, keyed by a hash of
// everything that affects the image, so Chrome only launches when something changed.

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");
const sharp = require("sharp");

// ─── Config ───────────────────────────────────────────────────────────────────

const ROOT = path.join(__dirname, "..");
const SRC_DIR = path.join(ROOT, "src", "blog");
const DIST_DIR = path.join(ROOT, "dist", "blog");
const CACHE_DIR = path.join(ROOT, ".cache", "og");

const OUTPUT_NAME = "og-image.webp";
const WIDTH = 1200;
const HEIGHT = 630;

const TEMPLATE = path.join(__dirname, "og", "template.html");
const TOKENS = path.join(ROOT, "src", "css", "config", "_variables.css");
const TYPOGRAPHY = path.join(ROOT, "src", "css", "base", "_typography.css");
const PROFILE = path.join(ROOT, "src", "imgs", "layout", "profile.webp");
const FONTS = [
  { family: "Merriweather", style: "italic", weight: 900, file: "merriweather-900italic.woff2" },
  { family: "Inconsolata", style: "normal", weight: 400, file: "inconsolata-regular.woff2" },
  { family: "Inconsolata", style: "normal", weight: 600, file: "inconsolata-600.woff2" },
].map((font) => ({ ...font, file: path.join(ROOT, "src", "fonts", font.file) }));

// The title shrinks in 2px steps from the template's size down to this before giving up.
const MIN_TITLE_SIZE = { illustration: 34, centered: 44 };

const MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function dataUri(file) {
  const mime = MIME[path.extname(file).toLowerCase()] || "font/woff2";
  return `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;
}

function buildHtml() {
  const fontFaces = FONTS.map(
    (font) => `@font-face {
      font-family: "${font.family}";
      font-style: ${font.style};
      font-weight: ${font.weight};
      src: url("${dataUri(font.file)}") format("woff2");
    }`,
  ).join("\n");

  return fs
    .readFileSync(TEMPLATE, "utf8")
    .replace("/*__TOKENS__*/", () => fs.readFileSync(TOKENS, "utf8"))
    .replace("/*__FONTS__*/", () => fontFaces);
}

// Characters the self-hosted font subsets cover, read from the site's own
// @font-face unicode-range so the two never drift apart.
function fontCoverage() {
  const css = fs.readFileSync(TYPOGRAPHY, "utf8");
  const range = css.match(/unicode-range:\s*([^;]+);/)?.[1] ?? "";
  return range.split(",").map((part) => {
    const [from, to = from] = part.trim().replace(/^U\+/i, "").split("-");
    return [parseInt(from, 16), parseInt(to, 16)];
  });
}

function uncoveredChars(text, coverage) {
  const missing = new Set();
  for (const char of text) {
    const code = char.codePointAt(0);
    if (!coverage.some(([from, to]) => code >= from && code <= to)) missing.add(char);
  }
  return [...missing];
}

// Hash of the shared inputs (template, tokens, fonts, avatar), computed once per run.
function baseHash() {
  const hash = crypto.createHash("sha256");
  for (const file of [TEMPLATE, TOKENS, PROFILE, ...FONTS.map((font) => font.file)]) {
    hash.update(fs.readFileSync(file));
  }
  return hash.digest("hex");
}

function jobHash(base, { template, title, illustration }) {
  const hash = crypto.createHash("sha256").update(base).update(template).update(title);
  if (illustration) hash.update(fs.readFileSync(illustration));
  return hash.digest("hex").slice(0, 16);
}

function collectJobs() {
  if (!fs.existsSync(SRC_DIR)) return [];
  const jobs = [];
  for (const entry of fs.readdirSync(SRC_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const postFile = path.join(SRC_DIR, entry.name, "index.md");
    if (!fs.existsSync(postFile)) continue;

    const { data } = matter(fs.readFileSync(postFile, "utf8"));
    if (data.open_graph?.image) continue;
    if (!data.title) throw new Error(`${postFile}: a title is needed to generate the OG image.`);

    let illustration = null;
    if (data.open_graph?.illustration) {
      illustration = path.join(SRC_DIR, entry.name, data.open_graph.illustration);
      if (!fs.existsSync(illustration)) {
        throw new Error(
          `${postFile}: open_graph.illustration "${data.open_graph.illustration}" not found in the post folder.`,
        );
      }
    }

    jobs.push({
      slug: entry.name,
      title: String(data.title),
      template: illustration ? "illustration" : "centered",
      illustration,
    });
  }
  return jobs;
}

// ─── Rendering ────────────────────────────────────────────────────────────────

// Launches Chrome on first use only, so runs where everything is cached stay fast.
function createRenderer() {
  let browserPromise;
  let pagePromise;
  const html = buildHtml();
  const avatar = dataUri(PROFILE);

  async function getPage() {
    if (!pagePromise) {
      const puppeteer = require("puppeteer");
      browserPromise = puppeteer.launch({ headless: true });
      pagePromise = browserPromise.then(async (browser) => {
        const page = await browser.newPage();
        await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
        return page;
      });
    }
    return pagePromise;
  }

  // Returns a PNG buffer.
  async function render({ title, template, illustration }) {
    const page = await getPage();
    await page.setContent(html, { waitUntil: "load" });

    const result = await page.evaluate(
      async ({ title, template, avatar, illustration, minSize }) => {
        document.body.dataset.template = template;
        document.querySelector("h1").textContent = title;

        const images = [[".avatar", avatar]];
        if (illustration) images.push([".card img", illustration]);
        await Promise.all(
          images.map(([selector, src]) => {
            const img = document.querySelector(selector);
            img.src = src;
            return img.decode();
          }),
        );
        await document.fonts.ready;

        // Shrink the title until it fits its box (height, and width for very long words).
        const box = document.querySelector(".title-box");
        const h1 = document.querySelector("h1");
        const fits = () =>
          h1.offsetHeight <= box.clientHeight && h1.scrollWidth <= h1.clientWidth;
        let size = parseFloat(getComputedStyle(h1).fontSize);
        while (!fits() && size > minSize) {
          size -= 2;
          document.body.style.setProperty("--title-size", `${size}px`);
        }
        return { fits: fits(), size };
      },
      {
        title,
        template,
        avatar,
        illustration: illustration ? dataUri(illustration) : null,
        minSize: MIN_TITLE_SIZE[template],
      },
    );

    if (!result.fits) {
      throw new Error(
        `Title too long for the "${template}" OG template, even at ${result.size}px: "${title}". ` +
          `Shorten it${template === "illustration" ? ", or drop open_graph.illustration to use the wider centered template" : ""}.`,
      );
    }

    return Buffer.from(await page.screenshot({ type: "png" }));
  }

  async function close() {
    if (browserPromise) await (await browserPromise).close();
  }

  return { render, close };
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function generateAll() {
  const jobs = collectJobs();
  if (!jobs.length) return;

  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const base = baseHash();
  const coverage = fontCoverage();
  const renderer = createRenderer();

  try {
    for (const job of jobs) {
      const missing = uncoveredChars(job.title, coverage);
      if (missing.length) {
        console.warn(
          `[og] ${job.slug}: ${missing.join(" ")} not in the site's font subset; it will render in a fallback font.`,
        );
      }

      const hash = jobHash(base, job);
      const cached = path.join(CACHE_DIR, `${job.slug}-${hash}.webp`);

      if (!fs.existsSync(cached)) {
        const png = await renderer.render(job);
        await sharp(png).webp({ quality: 85 }).toFile(cached);

        // Drop this post's older renders.
        for (const file of fs.readdirSync(CACHE_DIR)) {
          if (file.startsWith(`${job.slug}-`) && path.join(CACHE_DIR, file) !== cached) {
            fs.rmSync(path.join(CACHE_DIR, file));
          }
        }
      }

      const dest = path.join(DIST_DIR, job.slug, OUTPUT_NAME);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(cached, dest);
    }
  } finally {
    await renderer.close();
  }
}

// Renders both templates for a sample title, for working on the design:
//   bun run og:preview "Post title" [path/to/illustration.png]
async function preview(title, illustration) {
  if (!title) throw new Error('Usage: bun run og:preview "Post title" [illustration]');
  if (illustration && !fs.existsSync(illustration)) {
    throw new Error(`Illustration not found: ${illustration}`);
  }

  const outDir = path.join(CACHE_DIR, "preview");
  fs.mkdirSync(outDir, { recursive: true });
  const renderer = createRenderer();

  try {
    const templates = illustration ? ["illustration", "centered"] : ["centered"];
    for (const template of templates) {
      const png = await renderer.render({
        title,
        template,
        illustration: template === "illustration" ? path.resolve(illustration) : null,
      });
      const out = path.join(outDir, `${template}.png`);
      fs.writeFileSync(out, png);
      console.log(out);
    }
  } finally {
    await renderer.close();
  }
}

module.exports = { generateAll, OUTPUT_NAME };

if (require.main === module) {
  const [flag, ...args] = process.argv.slice(2);
  const run = flag === "--preview" ? preview(...args) : generateAll();
  run.catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
