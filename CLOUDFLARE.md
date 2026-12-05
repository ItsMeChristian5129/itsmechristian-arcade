# Cloudflare Pages mirror

Create a **Pages** project from this GitHub repository. If Cloudflare requests
GitHub access, limit its installation to this public arcade repository.

- Production branch: `main`
- Framework preset: **None**
- Build command: `bash scripts/build-cloudflare-pages.sh`
- Build output directory: `site`
- Root directory: leave blank (repository root)

This adds a public `pages.dev` copy without changing the GitHub Pages site.
The Cloudflare build checks the same original game archives and uses the same
arcade overlay. It divides only oversized embedded game data into smaller
files without changing game logic or art. No custom domain or paid plan is
needed for the initial setup.
