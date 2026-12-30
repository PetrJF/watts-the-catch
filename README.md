# Watt’s the Catch?

A small UK energy publication with 12 complete, source-led articles, a topic/search index, a dated changes calendar, an interactive “Does this affect me?” journey and a whole-home EV tariff comparison. Relevant external tools use descriptive links and visible shared-publisher disclosure.

Publisher: Peter Flynn. No Lovable development requests or credits are used.

## Build and check

Requires Node.js 22.16 or newer. No production dependencies.

```sh
node scripts/build.mjs
node --test tests/*.test.mjs
node scripts/serve.mjs
```

Local preview: http://127.0.0.1:4173. Deploy the generated `dist` directory with a static host that serves directory index files and `404.html` for missing paths. `_headers` contains security header rules for compatible hosts; verify them on the chosen host.

The GitHub verification workflow builds, runs 35 content, arithmetic, structure, interaction and asset checks, and runs 36 Chromium browser checks across 1440px, 390px and 320px. Browser-test dependencies are isolated to CI; the website itself uses no framework or remote assets. Verification artifacts include screenshots for visual review. The build creates 19 canonical sitemap routes and a separate noindex 404 page.

## Decision tools

`/does-this-affect-me/` offers five topics and 16 situations. Each answer explains the relevant boundary, gives practical checks, links to a full article and offers a purposeful next step. Great Britain, Northern Ireland, household, business and heat-network routes retain their different scopes. The journey does not decide personal eligibility or make a tariff or legal recommendation. All answers remain available without JavaScript. Edit `content/journeys.json`; the renderer and enhancement are `scripts/journey-page.mjs` and `public/assets/journey.js`.

`/ev-tariff-comparison/` compares two electricity quotes using the same annual grid-import kWh, including home charging. Each tariff has its own day rate, off-peak rate, achievable eligible off-peak share and daily standing charge. Use VAT-inclusive rates. The result separates electricity and standing charges, compares annual totals, and finds tariff B’s off-peak crossover while keeping tariff A’s quoted share fixed. Zero usage, equal rates, reversed rate ordering, endpoint equality and unreachable crossovers are handled explicitly.

The calculator starts blank. An optional illustration loads clearly fictitious figures; edits hide stale results, and clearing removes all inputs. It assumes 365 days, unchanged usage and two unchanged non-negative rates per tariff. It excludes installation and other one-off costs, exit fees, rewards, export income and public charging. It does not add charging or supply losses to a meter-based total or model half-hourly prices, negative prices, tiered rates or multiple off-peak bands. An arithmetic crossover does not establish that the required share is achievable or that a tariff is available. Check actual quote terms and eligibility.

The calculator model and browser enhancement are `public/assets/ev-tariff.js`; its page renderer is `scripts/ev-tariff-page.mjs`. Both new features use scoped CSS, bundled into the existing content-fingerprinted assets by `scripts/build.mjs`. No backend, accounts or production dependencies were added.

## Editorial updates

Edit `content/articles-households.json` or `content/articles-decisions.json`, verify original sources, update `checkedAt` and `reviewBy`, then rebuild and test. Keep announced plans separate from effective changes. Never refresh a checked date without a substantive source check. Browser warnings appear on and after the review date. Update the calendar and dated site copy in `scripts/build.mjs` where necessary.

Article sources and content were checked on 29 December 2026. Financial examples are illustrative, not personal advice. The data-centre article was independently reviewed and a mismatched source removed before delivery.

## Privacy and referrals

No visitor database, accounts, ads or analytics scripts. Topic search, journey choices and tariff calculations run in the browser. Calculator figures are not sent to a server, stored in cookies or browser storage, or added to URLs. The calculator form remains hidden until its local submission handler is installed, and inputs have no form names. Journey selections may appear as URL fragments and remain in browser history. Related-site links have non-personal UTM attribution tags. Destination sites handle their own analytics and signup consent. No claim is made that this pilot already measures conversions. Search terms in a shared/reloaded URL may be present in host request logs.

Article referrals use descriptive text links after the practical next steps, with nearby shared-publisher disclosure. The useful-tools page links to specific household, EV charging, business electricity and data-centre tools rather than homepages. EVGuardian is the motoring destination. Keep each link’s purpose and limitations accurate, preserve original article sources and checked dates when changing only referrals, and verify changed destinations before publication.

## Clearer specialist links

The release in [PR #2](https://github.com/PetrJF/watts-the-catch/pull/2) adds a restrained specialist-links section immediately after the homepage hero and after the journey. It names PowerGuardian for household bills, EVGuardian for home/public charging costs, EnergySector for business electricity, and AI Energy Intelligence for data-centre project evidence. Each brand links to its relevant tool with a short purpose description; shared ownership and the distinction between free linked tools and possible paid services are visible.

The four entries use four columns on wide screens, two at intermediate widths and one on small screens. The journey section sits outside the interactive state, so it remains available when readers choose, change or reset an answer. Relevant owned-site answer links also name their destination brand while keeping their descriptive action. The calculator, journey branching, article content and privacy behaviour are unchanged. The new links use fixed, non-personal placement tags. The shared renderer is `scripts/related-energy-sites.mjs`.

The current published application is `cdbf956a0dbc47683cbef9fed88a35992abc46b8`, merged through PR #2. [CI run 52655931326](https://github.com/PetrJF/watts-the-catch/actions/runs/52655931326) passed 35 Node and 36 browser checks. [Publication run 52656189234](https://github.com/PetrJF/watts-the-catch/actions/runs/52656189234) successfully deployed that exact release.

[Live run 52656494527, attempt 3](https://github.com/PetrJF/watts-the-catch/actions/runs/52656494527/attempts/3) completed successfully. [Browser job 162957811017](https://github.com/PetrJF/watts-the-catch/actions/runs/52656494527/job/162957811017) passed all 36 checks at 1440px, 390px and 320px. [HTTPS job 162957808550](https://github.com/PetrJF/watts-the-catch/actions/runs/52656494527/job/162957808550) passed at 01:49:05 UTC on 30 December 2026: all 19 canonical pages, metadata, sitemap, robots, RSS, genuine 404, and HTTP-apex/HTTP-www/HTTPS-www redirects passed normal TLS validation.

Desktop and fresh 390px mobile visual reviews confirmed both four-site sections: all links, descriptions and ownership disclosure were visible, in four columns on desktop and one on mobile, without clipping. [The initial browser artifact](https://github.com/PetrJF/watts-the-catch/actions/runs/52656494527/artifacts/18200304866) retains the release’s browser evidence.

[Domain diagnostic run 52657812108](https://github.com/PetrJF/watts-the-catch/actions/runs/52657812108) then passed all 48 probes at 01:50:29.930 UTC: both hostnames had valid certificates on all four Pages IPv4 addresses, and normal-DNS/fixed-IP redirects preserved the tested path and query. GitHub certificate provisioning completed; Pages reports successful DNS and Enforce HTTPS remains enabled. No DNS or Pages setting change, manual certificate fix or TLS bypass was needed to resolve the earlier failure.

## Hosting and launch

The pilot is published at [https://wattsthecatch.co.uk](https://wattsthecatch.co.uk) from this public repository using GitHub Pages and GitHub Actions. The GoDaddy DNS records point to GitHub Pages, domain ownership is verified, and Enforce HTTPS is enabled. Canonical URLs, sitemap and feed use the secure apex domain. Both hostnames pass normal TLS verification, and www redirects to the secure apex.

The decision-tool release was merged in [PR #1](https://github.com/PetrJF/watts-the-catch/pull/1) as commit `6f769ac46e39c2b00d3a980d08bd6e706444ab30`. It adds the journey and comparison, connects them from the homepage, navigation, useful-tools directory and EV article, and updates the privacy explanation. The 12 article bodies, official sources, checked dates and review dates remain intact. Existing descriptive referrals, EV/AI search behaviour and content-fingerprinted assets are retained.

[Verification run 52653273743](https://github.com/PetrJF/watts-the-catch/actions/runs/52653273743) passed all 35 Node checks and 36 browser checks before release. Browser coverage includes the journey’s 16 answers, keyboard navigation, no-JavaScript guidance, calculator validation and independent arithmetic examples, stale-result removal, local-only inputs, and desktop/mobile layouts.

[Publication run 52653526463](https://github.com/PetrJF/watts-the-catch/actions/runs/52653526463) passed all 35 Node checks and 36 browser checks, then successfully deployed commit `6f769ac46e39c2b00d3a980d08bd6e706444ab30`.

[Live verification run 52653814473](https://github.com/PetrJF/watts-the-catch/actions/runs/52653814473) tested that same commit. All 36 browser checks passed at 1440px, 390px and 320px. The HTTPS job passed all 19 canonical apex pages, canonical metadata, sitemap, robots, RSS, the genuine 404 response and the apex HTTP-to-HTTPS redirect. [Live verification artifact 18200872387](https://github.com/PetrJF/watts-the-catch/actions/runs/52653814473/artifacts/18200872387) contains the browser results and screenshots.

For the preceding decision-tool release, the live desktop journey’s home-charging answer and calculator were also checked manually. The fictitious illustration returned £1,682.50 for tariff A, £1,409.00 for tariff B and an approximately 20.46% crossover. Fresh 390px mobile captures of both tools were visually reviewed: the content was readable and no horizontal overflow was observed.

**Resolved certificate-provisioning history:** earlier checks at 01:21:44 and 01:40:53.707 UTC on 30 December 2026 received GitHub’s default wildcard certificate for www (`ERR_TLS_CERT_ALTNAME_INVALID`), including [the initial specialist-links HTTPS job](https://github.com/PetrJF/watts-the-catch/actions/runs/52656494527/job/162954102574). The apex already passed and the DNS records were correct, with no CAA restriction identified. Provisioning subsequently completed, and attempt 3 plus the 48-probe diagnostic above passed without changing DNS, Pages settings or certificate validation.

The manual `Publish pilot` workflow rebuilds and tests before deploying. Its guard accepts only `http://wattsthecatch.co.uk` or `https://wattsthecatch.co.uk`, allowing an initial deployment while GitHub provisions a certificate. This is not an HTTPS-readiness check: `Verify live site` requires the exact HTTPS production address and normal TLS validation. See [LAUNCH.md](LAUNCH.md) for the deployment procedure and DNS configuration.

The code uses root URLs for the custom domain, not a github.io project subdirectory. The earlier ChatGPT Site registration remains unpublished; do not send visitors to its expected address.

## Ongoing checks

- After a content or code change, run `Publish pilot`, then `Verify live site`; inspect failures and desktop/mobile screenshots. Use the manual `Verify domain certificates and redirects` workflow (`.github/workflows/domain-health.yml`) for the deeper 48-probe domain check.
- GitHub Pages does not apply the supplied `_headers` file. Do not assume those optional host rules are active.
- Recheck time-sensitive stories on their review dates. No unattended editorial publishing schedule is configured.
- The pilot has no conversion analytics; publication and working referral links are not evidence of traffic or sales.
