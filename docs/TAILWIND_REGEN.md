# Tailwind compiled CSS — regeneration

App no longer uses cdn.tailwindcss.com (Play CDN). Compiled file:
`app/assets/tailwind.<hash>.css` (Tailwind v3.4, preflight on, minified).

Regenerate after adding NEW utility classes anywhere in app/index.html or app/assets/*.js:
1. In a tools folder (not repo): `npm install tailwindcss@3.4.17`
2. tailwind.config.js: content = app/index.html + app/assets/*.js;
   safelist: grid-cols-1..12, and (text|bg|border)-<palette>-<shade> with hover variant.
3. input.css: @tailwind base; @tailwind components; @tailwind utilities;
4. Run: tailwindcss -c tailwind.config.js -i input.css -o out.css --minify
5. Hash-rename out.css to tailwind.<sha256-8>.css, update link in app/index.html
   and CORE_ASSETS in app/sw.js, bump CACHE_NAME version, delete old css.

Note: invalid tokens like bg-emerald-500/12, h-18, w-76, py-0.2 never generated
rules under Play CDN either; use standard scale values.
