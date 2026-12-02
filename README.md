# Kişisel Website (Kaan İlker Nacar)

Framework'süz statik site (TR/EN, GitHub Pages). Derleyici: `build.mjs` (marked + KaTeX). Backend yok.

## Komutlar
- `npm install`
- `npm run dev`: derler, `http://localhost:4321/tr/` açar, dosya değişince yeniden derler
- `npm run build`: `dist/` üretir

## Yeni yazı yayımlamak
`content/writing/yazi-adi.md` dosyasını ekle ve `git push` yap. Başka dosya düzenleme.

```yaml
---
title: "Başlık"        # zorunlu
date: 2026-12-02       # zorunlu
lang: tr               # tr | en (varsayılan tr)
tags: [fizik]          # isteğe bağlı
summary: "Kısa özet"   # isteğe bağlı
draft: false           # true ise yayımlanmaz
---
```
Matematik: `$x^2$`, `$$...$$` (KaTeX). Hatalı front matter derlemeyi dosya adıyla birlikte durdurur.

## Diğer içerik
`content/projects/`, `content/research/`, `content/achievements/` (`type: award | certificate | event`): her kayıt bir `.md` dosyası. `placeholder: true` olanlar "örnek içerik" etiketi taşır; kendi verinle değiştirince sil.

## Yapı
- `site/`: olduğu gibi kopyalanan dosyalar (`style.css`, `js/nn.js` sinir ağı, `js/figure.js` çizim, `js/app.js`)
- `content/`: Markdown içerik
- `build.mjs`: şablonlar ve derleme

## Yayın
Repo adı `kaanilker.r` (proje sitesi): adres `https://kaanilker.github.io/kaanilker.r/`. Taban yol `build.mjs` içinde `BASE` (varsayılan `/kaanilker.r`); kök adreste (`kaanilker.github.io` reposu) yayınlamak için `SITE_BASE=` boş vererek derle. Settings → Pages → Source: GitHub Actions. `main`'e push edince `.github/workflows/deploy.yml` yayınlar.
