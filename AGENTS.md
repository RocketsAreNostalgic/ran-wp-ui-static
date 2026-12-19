# RAN WP UI Static Agent Guidance

## Critical: nothing from a local machine goes public

Treat everything on GitHub as public: PR and issue titles and bodies, comments, reviews, commit
messages, branch names, release notes, source, and docs. Editing a post doesn't remove the old text.

- **Never include** a real path from your machine (`/Users/...`, `/home/<name>/...`, `C:\...`,
  `file://...`, a worktree, or a temporary folder), a computer or login name (GitHub usernames are
  fine), a local site's name or URL (plain `localhost` is fine), or a link that only opens on one
  machine (`t3-thread://...`). This includes pasted commands, test output, and screenshots.
- **Write instead** a path inside the repository, or `/path/to/ran-wp-ui-static` if it has to be absolute.
  To link to a file, use its full `https://github.com/...` address at a commit.
- **Check before you commit or post.** Search the exact text for your home folder, login name, and
  local site names, then run this on it:

  ```sh
  grep -nE '/Users/|/home/|file://|t3-thread:|Local( |%20)Sites|/private/tmp|/var/folders|[A-Za-z]:\\|\.local([^[:alnum:]_-]|$)'
  ```

  Don't go ahead until every match is gone or is a made-up example. Reviewers check the PR's title,
  body, comments, and commit messages as well as the diff.
- **If something is already public,** edit the post, or fix the file in a new commit. Never rewrite
  pushed history. Then tell the owner. Pass this rule on to every agent you brief.

## Guidance

- **Scope & zero-dependency discipline:** Keep `@rocketsarenostalgic/wp-ui-static` a tiny, zero-runtime-dependency Node ESM tool (`extract.mjs` + `cli.mjs`) that lifts static styles and manifests from `@wordpress/ui` without importing host-plugin specifics.
- **Required local gates:** Run `pnpm check`, `pnpm test:consumer`, and `npm pack --dry-run --ignore-scripts` before opening a PR. Confirm `node --version` (`24.21.0`) and `pnpm --version` (`11.7.0`) match `packageManager`.
- **Commits & PRs:** Conventional Commits (`<type>[scope]: <desc>`, imperative, lowercase, no trailing period, <=72 chars). Never merge PRs without explicit owner authorization. Never add AI attribution (`Co-Authored-By`, `Generated with`, etc.).
- **Trademarks:** Never use `"WordPress"` in the product title (use `RAN WP UI Static` / `@rocketsarenostalgic/wp-ui-static`); keep `™` only in formal notice/footer lines (never `®`).
