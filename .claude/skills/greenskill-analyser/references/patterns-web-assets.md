# Web assets and delivery (GS-AS)

References: Green IT "115 bonnes pratiques" (optimise images, cache static resources, compress, avoid unused resources, limit fonts), RGESN 2024 "Contenus" and "Hébergement" families. Page weight and request count are the two biggest inputs to the EcoIndex score.

## GS-AS-01: large static files (auto)
The scanner lists files in `public/`, `static/`, `assets/` and `dist/` above a size threshold (default 500 KB).
- **Images:** resize to the largest displayed size × 2, use AVIF/WebP, use `srcset`.
- **3D models (.glb/.gltf):** `gltf-transform optimize` (meshopt or Draco geometry, WebP or KTX2 textures, `--texture-size 1024`), and remove what isn't shown.
- **HDR environments:** a 1K `.hdr` is usually enough for lighting. Consider a smaller file, a prefiltered `.env`/KTX2, or the drei presets only for prototyping.
- **Audio/video:** lower bitrate (speech: 48 to 64 kbps mono Opus or AAC), `preload="none"`.

## GS-AS-02: unused static files (auto, partial)
The scanner reports files in `public/` whose name appears nowhere in the source. Confirm with a full-text search before deleting: the name may be built dynamically (template strings), or listed in a JSON file.

## GS-AS-03: no long cache for static files (auto)
Hashed build output (`/assets/*`) should get `Cache-Control: public, max-age=31536000, immutable`. Unhashed media (`/models`, `/audio`) should get a long `max-age` plus `stale-while-revalidate`. Check `vercel.json`, `netlify.toml`, `_headers` or the server config.

## GS-AS-04: big JS chunks (auto when `dist/` exists)
Chunks above 500 KB minified in `dist/assets`. Split heavy vendors (`manualChunks`), lazy-load routes and 3D, and visualise the bundle (`rollup-plugin-visualizer`).

## GS-AS-05: fonts (manual)
Count the families and weights you load. Prefer variable fonts and a `latin` subset (`unicode-range`), `font-display: swap`, and `preload` only the one font used above the fold. Remove font packages that nothing imports.

## GS-AS-06: compression (manual)
Text assets (JS, CSS, JSON, SVG, glTF JSON) should be served with Brotli or gzip. Vercel and Netlify do it automatically. On a custom server, enable it or precompress at build time.
