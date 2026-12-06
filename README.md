# kaanilker.r

**Personal website of Kaan İlker Nacar**
Personal project · Live site: kaanilker.github.io/kaanilker.r

A bilingual (Turkish and English) static website with essays, projects, research and achievements. It uses no front-end
framework and has no backend. A small Node.js script builds Markdown files into static pages.

Live site: <https://kaanilker.github.io/kaanilker.r/>

## What the site has

| Section | Source folder |
|---|---|
| Writing (essays, with math) | `content/writing/` |
| Projects | `content/projects/` |
| Research | `content/research/` |
| Achievements (`award`, `certificate`, `event`) | `content/achievements/` |
| Publications | `content/publications/` |

Every entry is one Markdown file. Math is written as `$x^2$` or `$$...$$` and rendered with KaTeX.

## Running it

```sh
npm install
npm run dev     # builds, opens http://localhost:4321/tr/ and rebuilds on every change
npm run build   # writes the site to dist/
```

## Adding a post

Add `content/writing/post-name.md` and push. No other file needs editing.

```yaml
---
title: "Title"          # required
date: 2026-12-02        # required
lang: tr                # tr | en (default: tr)
tags: [physics]         # optional
summary: "Short summary" # optional
draft: false            # true hides the post
---
```

A broken front matter stops the build and names the file. Entries marked `placeholder: true` show a "sample content"
label, so delete the flag when you replace them with real data.

## Project structure

```
build.mjs      templates and the build script (marked + KaTeX)
content/       Markdown content
site/          files copied as they are: style.css, js/nn.js, js/figure.js, js/app.js
```

## Deployment

The repository is named `kaanilker.r`, so GitHub Pages serves it as a project site under `/kaanilker.r`. That base path
is the `BASE` value in `build.mjs`. To publish from a root repository (`kaanilker.github.io`), build with `SITE_BASE=`
set to an empty value.

In Settings → Pages, set the source to GitHub Actions. Every push to `main` runs
`.github/workflows/deploy.yml` and publishes the site.

## Built with

Node.js, [marked](https://marked.js.org/), [KaTeX](https://katex.org/), vanilla JavaScript and CSS, GitHub Actions.

## License

GPL-2.0. See [`LICENSE`](LICENSE).
