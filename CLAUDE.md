# CLAUDE.md

Personal site and blog for amandavilela.me: Eleventy 3, Nunjucks, Markdown, Lightning CSS, Bun. Static output in `dist/`, hosted on GitHub Pages.

See README.md for setup, writing posts, image handling, and deploying.

## Commands

- `bun run dev`: dev server at http://localhost:8080
- `bun run build`: production build into `dist/`. Run it to check changes.
- `bun run deploy`, `bun run build-branch <name>`: publish the live site.
  Never run these unless I ask.

## Required workflow for frontend changes

Before changing HTML, CSS, templates or client JS, invoke the `modern-web-guidance` skill and follow current web platform best practices.

A hook in `.claude/settings.json` blocks frontend edits until it has been invoked (see `.claude/hooks/require-modern-web-guidance.sh`).

## How things fit together

- Layouts: `src/_includes/layouts/base.njk` (head, nav, breadcrumbs, JSON-LD, footer) and `post.njk` (wraps base.njk for blog posts).
- Collections are defined in `eleventy.config.js`: `posts` (newest first) and `featured`.
- `tags.njk` builds a page for every collection that isn't in its `pagination.filter` list. Any new custom collection must be added to that list, or it becomes a tag page.
- Generated files that aren't pages (`sitemap.njk`, `feed.njk`, `llms.njk`) use `eleventyExcludeFromCollections: true`.
- Nunjucks autoescapes output. Use `| safe` for plain-text output (llms.txt) and `| escape` in XML.

## CSS

- No Sass, no BEM. Native CSS: nesting, custom properties, `clamp()`.
- Entry files in `src/css/*.css` only `@import` partials from `base/`, `config/`, `components/` and `sections/`.
- Each page's critical CSS (`critical.css`, `*_critical.css`, `header.css`) is inlined into the HTML from `dist/` at build time, so CSS has to be built before Eleventy runs. The build scripts handle this.
- A new CSS entry file has to be added to the entry lists in BOTH
  `scripts/build.cjs` and `scripts/dev.cjs`.
- Design tokens are in `src/css/config/_variables.css`. Use them instead of hard-coded values.

## Performance and accessibility are what this site is about

The site is a portfolio for performance and accessibility work, so
regressions here count as bugs.

- No new runtime dependencies or third-party scripts without asking.
- Images: set `width`/`height`, `loading="lazy"` below the fold, and use the `<picture>` pattern from the README for post images.
- Keep the semantic markup: landmarks, a single `<h1>`, heading order, `aria-current`, `u-focus-ring` on interactive elements, and visible focus styles. Links that open in a new tab get a visually hidden "(opens in a new tab)".
- In JSON-LD, insert strings with `{{ value | dump | safe }}`, never `"{{ value }}"`. Point author/publisher to the `https://amandavilela.me/#person` entity.

## Writing and editing posts

- Front matter fields are documented in the README. `date` must be `YYYY-MM-DD`.
- Section headings use self-linking anchors: `## <a href="#slug" id="slug">Heading</a>`
- Don't rewrite my wording or tone in posts unless I ask. Fix typos and broken markup only.

## Repo hygiene

- The repo root often has local audit files (`*_trace.json`, screenshots, `audits/`). Don't commit them, and don't delete them.
- Don't edit `dist/`. It's generated.
- Commit only when asked.
