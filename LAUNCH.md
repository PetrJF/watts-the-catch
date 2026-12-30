# Launch wattsthecatch.co.uk

## Current status — 30 December 2026

The pilot is published at [https://wattsthecatch.co.uk](https://wattsthecatch.co.uk). The repository is public, Pages uses GitHub Actions, the custom domain is saved, account-level domain ownership is verified, and Enforce HTTPS is enabled. Both the apex and www hostnames now pass normal TLS verification, and www redirects to the secure apex. GitHub Pages reports successful DNS.

The decision-tool release was merged in [PR #1](https://github.com/PetrJF/watts-the-catch/pull/1) as commit `6f769ac46e39c2b00d3a980d08bd6e706444ab30`. It adds:

- `/does-this-affect-me/`: five topics, 16 situations and scoped next steps, with all guidance available without JavaScript.
- `/ev-tariff-comparison/`: a local-only comparison of two whole-home electricity quotes, using separate eligible off-peak shares and including daily standing charges.
- Entry points from the homepage, navigation, useful-tools directory and EV article, plus an updated privacy explanation.

The site now builds 19 canonical sitemap routes and a separate noindex 404 page. It retains all 12 articles, original sources and checked/review dates, descriptive owned-site referrals, EV/AI search and content-fingerprinted assets. EVGuardian remains the sole external motoring destination.

[Verification run 52653273743](https://github.com/PetrJF/watts-the-catch/actions/runs/52653273743) passed 35 Node checks and all 36 Chromium checks at 1440px, 390px and 320px. Coverage includes the journey’s branches and keyboard flow, calculator arithmetic and validation, stale results, no-JavaScript guidance and input privacy.

[Publication run 52653526463](https://github.com/PetrJF/watts-the-catch/actions/runs/52653526463) passed all 35 Node checks and 36 browser checks, then successfully deployed commit `6f769ac46e39c2b00d3a980d08bd6e706444ab30`.

[Live verification run 52653814473](https://github.com/PetrJF/watts-the-catch/actions/runs/52653814473) tested that exact commit. Its browser job passed all 36 checks at 1440px, 390px and 320px. Its HTTPS job passed the 19 canonical apex pages, canonical metadata, sitemap, robots, RSS, genuine 404 and apex HTTP-to-HTTPS redirect. [Live verification artifact 18200872387](https://github.com/PetrJF/watts-the-catch/actions/runs/52653814473/artifacts/18200872387) contains the browser results and screenshots.

For that decision-tool release, the desktop home-charging journey and calculator were manually verified on the live site. The fictitious example showed £1,682.50 versus £1,409.00 and an approximately 20.46% crossover. Fresh 390px mobile captures of both tools were visually reviewed as readable, with no horizontal overflow observed.

**Resolved certificate-provisioning history:** checks at 01:21:44 and 01:40:53.707 UTC on 30 December 2026 received GitHub’s default wildcard certificate for www (`ERR_TLS_CERT_ALTNAME_INVALID`), including [HTTPS job 162954102574](https://github.com/PetrJF/watts-the-catch/actions/runs/52656494527/job/162954102574). The apex passed, DNS was correct and no CAA restriction blocking issuance was identified. GitHub provisioning subsequently completed; the successful checks below required no DNS or Pages mutation and no TLS bypass.

## Current specialist-links release

[PR #2](https://github.com/PetrJF/watts-the-catch/pull/2) makes the four related sites easier to identify. A shared section appears immediately after the homepage hero and outside the journey’s interactive state, remaining available through answer selection, back and reset. It pairs visible brands with their purpose: PowerGuardian for household bills, EVGuardian for home/public charging costs, EnergySector for business electricity, and AI Energy Intelligence for data-centre project evidence. Links go directly to relevant tools, with shared-publisher and free/paid-service disclosure.

The section uses a responsive four/two/one-column layout and normal underlined links. Owned-site answer calls to action retain their task wording and add the destination brand. Existing journey logic, calculator arithmetic, article content and privacy behaviour are unchanged.

PR #2 is merged. The current deployed application is `cdbf956a0dbc47683cbef9fed88a35992abc46b8`. [CI 52655931326](https://github.com/PetrJF/watts-the-catch/actions/runs/52655931326) passed 35 Node and 36 browser checks; [publication 52656189234](https://github.com/PetrJF/watts-the-catch/actions/runs/52656189234) successfully deployed that exact release.

[Live verification 52656494527, attempt 3](https://github.com/PetrJF/watts-the-catch/actions/runs/52656494527/attempts/3) completed successfully. [Browser job 162957811017](https://github.com/PetrJF/watts-the-catch/actions/runs/52656494527/job/162957811017) passed all 36 checks at 1440px, 390px and 320px. [HTTPS job 162957808550](https://github.com/PetrJF/watts-the-catch/actions/runs/52656494527/job/162957808550) passed at 01:49:05 UTC on 30 December 2026, covering all 19 canonical pages, metadata, sitemap, robots, RSS, genuine 404, and HTTP-apex/HTTP-www/HTTPS-www redirects with normal TLS validation.

Desktop and fresh 390px mobile visual reviews confirmed both four-site sections. All four links, descriptions and ownership disclosure were visible without clipping, in four columns on desktop and one on mobile. [Initial browser artifact 18200304866](https://github.com/PetrJF/watts-the-catch/actions/runs/52656494527/artifacts/18200304866) retains the release’s browser results and screenshots.

## Completed domain verification

[Diagnostic run 52657812108](https://github.com/PetrJF/watts-the-catch/actions/runs/52657812108), [job 162958424082](https://github.com/PetrJF/watts-the-catch/actions/runs/52657812108/job/162958424082), passed all 48 probes at 01:50:29.930 UTC on 30 December 2026. It ran diagnostic commit `f7f4e8bf1d75bec50f0c40df6c4ee39534d7285c`; the published application remains the release identified above.

- Eight certificate probes checked both hostnames on all four Pages IPv4 addresses. Each served the same valid Let’s Encrypt YR1 certificate, with both apex and www in its subject alternative names, valid from 30 December 2026 at 00:47:56 UTC to 30 March 2027 at 00:47:55 UTC.
- Forty route probes checked all four HTTP/HTTPS hostname variants at the root and a path with a query, using normal DNS and each fixed IPv4 address. The three normal-DNS redirect variants each returned one direct 301 to the HTTPS apex, followed by 200; the deep path and query were preserved. Every TLS hop was authorised.

GitHub certificate provisioning finished without a manual fix. Pages reports successful DNS and Enforce HTTPS is checked; no DNS/Pages changes or certificate-verification bypass were needed. Re-run the read-only `Verify domain certificates and redirects` workflow (`.github/workflows/domain-health.yml`) or `node scripts/diagnose-domain.mjs` when domain diagnostics are needed. These are point-in-time checks, not unattended monitoring.

## Decision-tool scope and privacy

Calculator figures stay in the browser: no network submission, cookies, local/session storage or figures in URLs. The blank form is enabled only after local handling is installed; inputs have no form names. Journey choices use known URL fragments, which may remain in browser history, and do not determine personal eligibility.

The comparison uses VAT-inclusive quote rates, one whole-home annual grid-import total including home EV charging, and each tariff’s own eligible off-peak share. It assumes 365 days and unchanged two-rate prices and usage. It excludes one-off and exit costs, rewards, export income and public charging; it does not add losses already included in meter usage. Negative, half-hourly, tiered and multiple off-peak prices are outside the model. Example rates are explicitly fictitious, and a crossover is not a switch recommendation or proof that the usage share is achievable.

## DNS configuration

These web records are saved at GoDaddy:

| Type | Name | Value |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | petrjf.github.io |

The GitHub domain-ownership TXT record is retained. Nameservers, domain-connect and unrelated records were preserved. Avoid replacing the whole DNS zone when changing a web record.

## Subsequent publication

1. Update the source and verify time-sensitive article sources and changed destinations. Run `node scripts/build.mjs` and `node --test tests/*.test.mjs`; confirm the browser verification workflow passes.
2. In Actions > Publish pilot, run the workflow on `main`. It rebuilds, tests and publishes the generated `dist` artifact.
3. Confirm the publication run succeeded, then run Actions > Verify live site on the same source revision.
4. Inspect the live verification result and screenshots. It checks all 19 public sitemap routes, sitemap, robots, RSS, a genuine 404, canonical URLs, HTTP/www redirects, normal TLS validation, and desktop/mobile behaviour. The browser and HTTPS jobs are independent; record each result and do not treat one job’s pass as a full workflow pass.
5. Visually check any changed pages and recheck changed outbound destinations. A successful deployment alone does not prove every live feature works.

The publication guard requires the exact configured origin `http://wattsthecatch.co.uk` or `https://wattsthecatch.co.uk`. GitHub can report HTTP before the first deployment and certificate provisioning; the bootstrap allowance must not be mistaken for a completed HTTPS check. The live workflow always targets `https://wattsthecatch.co.uk` and does not bypass certificate validation. Keep Enforce HTTPS enabled once the certificate is active.

If configuring a replacement host or repository, verify ownership and save the custom domain before pointing DNS at it; deploy the tested site, allow certificate provisioning, enable HTTPS enforcement and run the live checks. DNS records alone do not deploy the site.

Official setup reference: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site

The purchased domain is the canonical address. The code uses root-relative links and is not configured for the bare github.io project subdirectory. GitHub Pages does not apply the optional `_headers` file.

There is no unattended editorial publishing schedule or conversion reporting. Keep the article source-check and review-date rules in README.md; UTM links alone do not establish traffic, sales or conversions.

No GoDaddy hosting subscription or Lovable development credits were used. No passwords, API keys, verification codes or payment details belong in this repository.
