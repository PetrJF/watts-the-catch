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

EVGuardian could not be verified through the available web reader. EV stories use a verified PowerGuardian route until the EVGuardian destination can be checked. This is not a diagnosis of an EVGuardian outage.

## Hosting state

The owner purchased `wattsthecatch.co.uk` at GoDaddy and approved making this pilot repository public and launching it. Canonical URLs, sitemap and feed now target `https://wattsthecatch.co.uk`; hosting disclosures describe GitHub Pages. This is configuration, not proof of publication.

The earlier source revision passed 10 content/interaction checks and 12 Chromium checks across desktop, 390px and 320px screens: https://github.com/PetrJF/watts-the-catch/actions/runs/52635880865. Screenshot downloads were interrupted and visual review remains outstanding. The updated domain configuration triggers the same verification workflow.

The repository remains private because the computer/browser environment disconnected before the authorised visibility change. The connected GitHub tools can save and test files but cannot edit repository visibility, Pages settings or GoDaddy DNS. No extra permission is needed for the already-approved launch; administration access must return. No changes were made to any other repository or domain.

A manual `Publish pilot` workflow is ready. It rebuilds and tests before deploying, and refuses deployment unless Pages is configured with the expected custom domain. See [LAUNCH.md](LAUNCH.md) for the remaining settings. This build uses root URLs for the custom domain, not a github.io project subdirectory.

The earlier ChatGPT Site registration remains unpublished. Do not send users to its expected address.

## Launch checks

- Configure the authorised visibility, Pages source and custom domain, then DNS.
- Run Publish pilot; inspect its result and desktop/mobile screenshots.
- Verify the live homepage, all 12 articles, search, navigation, canonical URLs, 404 response, HTTPS and outbound destinations.
- GitHub Pages does not apply the supplied `_headers` file; inspect actual live headers rather than assuming those optional host rules are active.
- Recheck time-sensitive stories on their review dates. No unattended editorial publishing schedule is configured.
