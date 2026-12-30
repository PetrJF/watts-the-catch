# Launch wattsthecatch.co.uk

## Current status — 30 December 2026

The pilot is published at [https://wattsthecatch.co.uk](https://wattsthecatch.co.uk). The repository is public, Pages uses GitHub Actions, the custom domain is saved, account-level domain ownership is verified, and GitHub reports an active TLS certificate. Enforce HTTPS is enabled. The canonical apex address works securely; a later normal-browser check also verified the secure www redirect, as recorded below.

The first successful publication was [Publish pilot run 52644682179](https://github.com/PetrJF/watts-the-catch/actions/runs/52644682179) from commit `8a77a1b`. Build, content/interaction and desktop/mobile browser tests passed before deployment. The live homepage and article layout/menu were visually reviewed at desktop, 390px and 320px widths. All 10 unique related-site destinations were checked.

The current release is commit `4d0d423`, published successfully in [run 52645776499](https://github.com/PetrJF/watts-the-catch/actions/runs/52645776499). It fixes search so short queries such as EV and AI do not match unrelated word fragments.

[Live verification run 52646120962](https://github.com/PetrJF/watts-the-catch/actions/runs/52646120962) passed all 12 desktop/390px/320px browser tests, including the search checks. All 17 canonical HTTPS pages, metadata, sitemap, robots, RSS and genuine 404 checks passed; HTTP on the apex domain redirects to HTTPS.

The earlier live HTTPS/redirect job failed while the www certificate was still provisioning. A later normal-browser check on 30 December 2026 confirmed that `https://www.wattsthecatch.co.uk` opens securely and redirects to the canonical apex address. The final automated live suite must be repeated after publishing the referral-link update; do not describe that new run as passed before its result is available. Keep the correct DNS records stable and retain normal TLS validation.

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

1. Update the source and verify time-sensitive article sources. Build and run the tests.
2. In Actions > Publish pilot, run the workflow on `main`. It rebuilds, tests and publishes the generated `dist` artifact.
3. Confirm the publication run succeeded, then run Actions > Verify live site on the same source revision.
4. Inspect the live verification result and screenshots. It checks all 17 public sitemap routes, sitemap, robots, RSS, a genuine 404, canonical URLs, HTTP/www redirects, normal TLS validation, and desktop/mobile behaviour.
5. Visually check any changed pages and recheck changed outbound destinations. A successful deployment alone does not prove every live feature works.

The publication guard requires the exact configured origin `http://wattsthecatch.co.uk` or `https://wattsthecatch.co.uk`. GitHub can report HTTP before the first deployment and certificate provisioning; the bootstrap allowance must not be mistaken for a completed HTTPS check. The live workflow always targets `https://wattsthecatch.co.uk` and does not bypass certificate validation. Keep Enforce HTTPS enabled once the certificate is active.

If configuring a replacement host or repository, verify ownership and save the custom domain before pointing DNS at it; deploy the tested site, allow certificate provisioning, enable HTTPS enforcement and run the live checks. DNS records alone do not deploy the site.

Official setup reference: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site

The purchased domain is the canonical address. The code uses root-relative links and is not configured for the bare github.io project subdirectory. GitHub Pages does not apply the optional `_headers` file.

There is no unattended editorial publishing schedule or conversion reporting. Keep the article source-check and review-date rules in README.md; UTM links alone do not establish traffic, sales or conversions.

No GoDaddy hosting subscription or Lovable development credits were used. No passwords, API keys, verification codes or payment details belong in this repository.
