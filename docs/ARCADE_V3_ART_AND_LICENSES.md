# Original artwork and third-party notices

All 30 WebP cover/banner assets under `public/assets/covers/` were rendered for Febro Arcade from original procedural Three.js compositions. Eight robot avatar SVGs under `public/assets/avatars/`, the horse, octopus, runner, fruit illustrations, signage, and Passport artwork are original geometry/Canvas/SVG compositions. No commercial game artwork, characters, downloaded textures, or external image services were used.

The authoring source is `scripts/arcade-art-studio.html` and `scripts/render-arcade-art.mjs`. Models are in `public/assets/arcade-models.js`; fruit illustrations are in `public/assets/fruit-painter.js`. Build-time PNGs were converted to WebP at quality 86. Existing GhaffiLand artwork and assets were retained byte for byte.

Runtime libraries are vendored locally; no CDN is required:

- Three.js 0.180.0, MIT. `public/assets/vendor/THREE-LICENSE.txt`. Official project: https://github.com/mrdoob/three.js
- Matter.js 0.20.0, MIT. `public/assets/vendor/MATTER-LICENSE.txt`. Official project: https://github.com/liabru/matter-js

Matter.js was packaged as ESM using esbuild 0.25.11. TypeScript suppression is confined to this untyped minified third-party distribution. Authored shared rules and physics pass the configured checkJs check. System fonts are used for preview and export. The optional image authoring toolchain is isolated in `.arcade-v3/deps/` and is not a runtime dependency; its final npm audit reports zero known vulnerabilities.
