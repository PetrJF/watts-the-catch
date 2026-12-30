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

The pilot is published at [https://wattsthecatch.co.uk](https://wattsthecatch.co.uk) from this public repository using GitHub Pages and GitHub Actions. The GoDaddy DNS records point to GitHub Pages, domain ownership is verified, and Enforce HTTPS is enabled. Canonical URLs, sitemap and feed use the secure apex domain; the separate www certificate check remains unresolved below.

The current published application is commit `302a7c77030c08f90659e7881fe7638a6898e6e2`. It includes the contextual, descriptive links to PowerGuardian, EVGuardian, EnergySector and AI Energy Intelligence, the EV/AI search correction, and CSS/JavaScript filenames derived from their contents so updated pages request the correct asset versions. Article bodies, official sources, checked dates and review dates were preserved.

[Verification run 52649759154](https://github.com/PetrJF/watts-the-catch/actions/runs/52649759154) passed 14 content, interaction and asset checks plus 15 Chromium browser checks. [Publication run 52649856856](https://github.com/PetrJF/watts-the-catch/actions/runs/52649856856) passed its checks and deployed this exact commit successfully.

[Final live verification run 52650077667](https://github.com/PetrJF/watts-the-catch/actions/runs/52650077667) passed all 15 browser checks at 1440px, 390px and 320px, including the descriptive referrals, two-column desktop/one-column mobile tool directory, EV/AI search, all 12 articles, navigation without JavaScript and a genuine 404. The HTTPS job passed all 17 canonical pages, canonical metadata, sitemap, robots, RSS, the 404 response and the apex HTTP-to-HTTPS redirect.

**One check remains unresolved:** the final live workflow has an overall failure because `https://www.wattsthecatch.co.uk` presented GitHub's default wildcard certificate to the GitHub runner at 00:56 UTC on 30 December 2026 (`ERR_TLS_CERT_ALTNAME_INVALID`). A manual browser visit redirected successfully, but that does not establish that the www certificate works for every client. The canonical `https://wattsthecatch.co.uk` address passed normal TLS checks. Keep correct DNS records stable, retain normal TLS validation, and rerun the failed HTTPS/redirect job when certificate rollout is complete. Do not describe the full live workflow or both hostnames as verified.

The live desktop tool directory was visually reviewed with the versioned stylesheet, and the EV article's descriptive link was followed to the working EVGuardian calculator with the expected referral parameters. The other changed destinations were checked for their stated purpose before publication. Working links and publication are not evidence of traffic or sales.

The manual `Publish pilot` workflow rebuilds and tests before deploying. Its guard accepts only `http://wattsthecatch.co.uk` or `https://wattsthecatch.co.uk`, allowing an initial deployment while GitHub provisions a certificate. This is not an HTTPS-readiness check: `Verify live site` requires the exact HTTPS production address and normal TLS validation. See [LAUNCH.md](LAUNCH.md) for the deployment procedure and DNS configuration.

The code uses root URLs for the custom domain, not a github.io project subdirectory. The earlier ChatGPT Site registration remains unpublished; do not send visitors to its expected address.

## Ongoing checks

- After a content or code change, run `Publish pilot`, then `Verify live site`; inspect failures and desktop/mobile screenshots.
- GitHub Pages does not apply the supplied `_headers` file. Do not assume those optional host rules are active.
- Recheck time-sensitive stories on their review dates. No unattended editorial publishing schedule is configured.
- The pilot has no conversion analytics; publication and working referral links are not evidence of traffic or sales.
