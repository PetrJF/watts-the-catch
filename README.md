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

Prepared for the registered ChatGPT Site `appgprj_6b343dc88a888191b289f7f56f83b716`, expected origin `https://watts-the-catch.peterjohnflynn-uk.chatgpt.site`. This expected address is not proof of publication. The source repository endpoint was unreachable from the restricted local shell, and local preview server binding was denied. The existing Site remains unpublished until the supported Git source-and-deploy workflow completes.

The private GitHub repository preserves the source and checks. GitHub Pages currently requires a plan upgrade or making this new repository public; neither has been done. Changing host requires updating the origin/canonical URLs and privacy hosting description, then rebuilding and testing. Do not publish a package with stale host URLs.

## Launch checks

- Finish the supported source sync and deployment, or approve/configure another host.
- Review the browser workflow results and desktop/mobile screenshots.
- Verify live article paths, 404 status, canonical URLs, security headers and outgoing destinations.
- Make the chosen site publicly accessible only when authorised; submit its sitemap and configure consent-appropriate aggregate measurement if desired.
- Recheck time-sensitive stories on their review dates. No unattended publishing schedule is configured.
