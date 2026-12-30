# Watt’s the Catch?

A small UK energy publication with 12 complete, source-led articles, a topic/search index, a dated changes calendar and clearly disclosed links to the publisher’s relevant energy sites.

Publisher: Peter Flynn. No Lovable development requests or credits are used.

## Build and check

Requires Node.js 22.16 or newer. No production dependencies.

```sh
node scripts/build.mjs
node --test tests/site.test.mjs
node scripts/serve.mjs
```

Local preview: http://127.0.0.1:4173. Deploy the generated `dist` directory with a static host that serves directory index files and `404.html` for missing paths. `_headers` contains security header rules for compatible hosts; verify them on the chosen host.

The GitHub verification workflow builds, runs content/structure/interaction checks and tests Chromium at 1440px, 390px and 320px. Browser-test dependencies are isolated to CI; the website itself uses no framework or remote assets. Verification artifacts include screenshots for visual review.

## Editorial updates

Edit `content/articles-households.json` or `content/articles-decisions.json`, verify original sources, update `checkedAt` and `reviewBy`, then rebuild and test. Keep announced plans separate from effective changes. Never refresh a checked date without a substantive source check. Browser warnings appear on and after the review date. Update the calendar and dated site copy in `scripts/build.mjs` where necessary.

Sources and content were checked on 29 December 2026. Financial examples are illustrative, not personal advice. The data-centre article was independently reviewed and a mismatched source removed before delivery.

## Privacy and referrals

No visitor database, accounts, ads or analytics scripts. Topic search runs in the browser. Related-site links have non-personal UTM attribution tags. Destination sites handle their own analytics and signup consent. No claim is made that this pilot already measures conversions. Search terms in a shared/reloaded URL may be present in host request logs.

Article referrals use descriptive text links after the practical next steps, with nearby shared-publisher disclosure. The useful-tools page links to specific household, EV charging, business electricity and data-centre tools rather than homepages. EVGuardian is the motoring destination. Keep each link’s purpose and limitations accurate, preserve original article sources and checked dates when changing only referrals, and verify changed destinations before publication.

## Hosting and launch

The pilot is published at [https://wattsthecatch.co.uk](https://wattsthecatch.co.uk) from this public repository using GitHub Pages and GitHub Actions. The GoDaddy DNS records point to GitHub Pages, domain ownership is verified, GitHub reports an active TLS certificate, and Enforce HTTPS is enabled. The canonical apex address works securely; a later normal-browser check also verified the secure www redirect, as recorded below. Canonical URLs, sitemap and feed use this HTTPS domain.

The first successful publication was [Publish pilot run 52644682179](https://github.com/PetrJF/watts-the-catch/actions/runs/52644682179), from commit `8a77a1b`. It passed the build, 10 content/interaction checks and 12 Chromium checks before deployment.

The live homepage and an article were visually reviewed on desktop and 390px/320px mobile screens, including the mobile menu. All 10 unique related-site destinations were checked, including the full browser-rendered PowerGuardian tariff and support pages.

The current release is commit `4d0d423`, published successfully in [run 52645776499](https://github.com/PetrJF/watts-the-catch/actions/runs/52645776499). It fixes search so short queries such as EV and AI do not match unrelated word fragments.

[Live verification run 52646120962](https://github.com/PetrJF/watts-the-catch/actions/runs/52646120962) passed all 12 desktop/390px/320px browser tests, including the search checks. All 17 canonical HTTPS pages, metadata, sitemap, robots, RSS and genuine 404 checks passed; HTTP on the apex domain redirects to HTTPS.

The earlier live HTTPS/redirect job failed while the www certificate was still provisioning. A later normal-browser check on 30 December 2026 confirmed that `https://www.wattsthecatch.co.uk` opens securely and redirects to the canonical apex address. The final automated live suite must be repeated after publishing the referral-link update; do not describe that new run as passed before its result is available. Keep the correct DNS records stable and retain normal TLS validation.

The manual `Publish pilot` workflow rebuilds and tests before deploying. Its domain guard accepts only `http://wattsthecatch.co.uk` or `https://wattsthecatch.co.uk`, allowing the initial deployment while GitHub provisions a certificate. This does not establish HTTPS readiness: the separate `Verify live site` workflow requires the exact HTTPS production address, normal TLS validation, canonical URLs and HTTP/www redirects. See [LAUNCH.md](LAUNCH.md) for the deployment procedure and recorded configuration.

The code uses root URLs for the custom domain, not a github.io project subdirectory. The earlier ChatGPT Site registration remains unpublished; do not send visitors to its expected address.

## Ongoing checks

- After a content or code change, run `Publish pilot`, then `Verify live site`; inspect failures and desktop/mobile screenshots.
- GitHub Pages does not apply the supplied `_headers` file. Do not assume those optional host rules are active.
- Recheck time-sensitive stories on their review dates. No unattended editorial publishing schedule is configured.
- The pilot has no conversion analytics; publication and working referral links are not evidence of traffic or sales.
