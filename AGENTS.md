# RAN WP UI Static Agent Guidance

- **Scope & zero-dependency discipline:** Keep `@rocketsarenostalgic/wp-ui-static` a tiny, zero-runtime-dependency Node ESM tool (`extract.mjs` + `cli.mjs`) that lifts static styles and manifests from `@wordpress/ui` without importing host-plugin specifics.
- **Required local gates:** Run `pnpm check`, `pnpm test:consumer`, and `npm pack --dry-run --ignore-scripts` before opening a PR. Confirm `node --version` (`24.21.0`) and `pnpm --version` (`11.7.0`) match `packageManager`.
- **Commits & PRs:** Conventional Commits (`<type>[scope]: <desc>`, imperative, lowercase, no trailing period, <=72 chars). Never merge PRs without explicit owner authorization. Never add AI attribution (`Co-Authored-By`, `Generated with`, etc.).
- **Trademarks:** Never use `"WordPress"` in the product title (use `RAN WP UI Static` / `@rocketsarenostalgic/wp-ui-static`); keep `™` only in formal notice/footer lines (never `®`).
