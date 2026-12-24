# Deployment

The live site is https://pcacademy.kisahkitadigital.com. It is a folder of plain files on Cloudflare Workers. There is no server code, database, account or secret key.

```mermaid
flowchart LR
  A[Branch] -->|pull request| B[CI checks]
  B -->|all green, merge| C[main]
  C --> D[Cloudflare builds and publishes]
  D --> E[Live site]
  C -->|tag v*| F[Release workflow repeats the checks]
  F -->|all green| G[GitHub release]
```

## Publish a version

1. Work on a branch and open a pull request to `main`.
2. Wait until every job in `.github/workflows/ci.yml` is green. **Merging publishes the site.** Cloudflare builds each push to `main` by itself and does not wait for the checks, so never merge before they pass.
3. Set the version in `package.json` and give it a heading in `CHANGELOG.md`.
4. After the merge, tag the commit, for example `git tag -a v2.0.0 -m "PC Academy 2.0.0"`, and push the tag. The release workflow repeats the checks and publishes the notes from the changelog. It stops when a check fails or when the versions differ.
5. Check the live site: `PW_BASE_URL=https://pcacademy.kisahkitadigital.com npx playwright test site home`.

## Cloudflare settings

| Setting | Value |
| --- | --- |
| Worker | `pc-academy` |
| Build command | `npm run build:static` |
| Deploy command | `npx wrangler deploy` |
| Address, folder and 404 page | [wrangler.jsonc](wrangler.jsonc) |

The address is a custom domain route in `wrangler.jsonc`. Do not remove it, or the next deploy detaches the domain. Cloudflare holds the access to the account. No key belongs in this repository.

### Web Analytics

Web Analytics is on for the whole domain, so Cloudflare adds its script to every page. The content security policy refuses it: PC Academy promises no tracking, and nothing is sent. The browser console then shows one refused script per page. Visitors do not notice it. To remove the message, turn off the automatic setup in Cloudflare under **Web Analytics**, **Manage site**. That setting covers every site on the domain.

The header `Cache-Control: no-transform` would also stop it, but it turns off compression as well, and the homepage would grow from about 8 to 32 KB.

## What the build does

`npm run build:static` writes the site to `out`:

- one HTML file per page, 127 in version 2.0
- `_headers`, made from [security-headers.json](security-headers.json)
- a content security policy inside every page, with the fingerprints of that page's own inline scripts

Any static host can serve the folder. Hosts that ignore `_headers` still get the policy inside the pages, but not the other headers.

## Try the published files on your computer

Run `npm run build:static`, then `npx wrangler dev --port 3100`, and open http://127.0.0.1:3100. Restart Wrangler after each build, because it keeps the old list of files. On Windows, a long project path can stop Wrangler from opening its database. Add `--persist-to` with a short folder.

## Go back to an earlier version

In Cloudflare, open the `pc-academy` Worker, then **Deployments**, choose the earlier version and roll back.

Be careful with a return to 1.0.0. Progress is stored in each browser with a version number, and version 1 cannot read what version 2 saved, so learners who already opened version 2 would start from zero there. Fix the problem in a new 2.x version instead when you can. Version 2 reads everything that version 1 saved.

## Your own server

`npm run build` writes a standalone Node.js server to `.next/standalone`. `npm start` copies the static files next to it and starts it on port 3000. The Docker image does the same as an unprivileged user. `docker compose up` starts it. The headers come from the same file.
