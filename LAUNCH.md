# Launch wattsthecatch.co.uk

## Current status — 30 December 2026

The pilot is published at [https://wattsthecatch.co.uk](https://wattsthecatch.co.uk). The repository is public, Pages uses GitHub Actions, the custom domain is saved, account-level domain ownership is verified, and Enforce HTTPS is enabled. The secure apex address works; the separate www certificate check remains unresolved below.

The current published application is commit `302a7c77030c08f90659e7881fe7638a6898e6e2`. It includes the contextual, descriptive links to PowerGuardian, EVGuardian, EnergySector and AI Energy Intelligence, the EV/AI search correction, and CSS/JavaScript filenames derived from their contents so updated pages request the correct asset versions. Article bodies, official sources, checked dates and review dates were preserved.

[Verification run 52649759154](https://github.com/PetrJF/watts-the-catch/actions/runs/52649759154) passed 14 content, interaction and asset checks plus 15 Chromium browser checks. [Publication run 52649856856](https://github.com/PetrJF/watts-the-catch/actions/runs/52649856856) passed its checks and deployed this exact commit successfully.

[Final live verification run 52650077667](https://github.com/PetrJF/watts-the-catch/actions/runs/52650077667) passed all 15 browser checks at 1440px, 390px and 320px, including the descriptive referrals, two-column desktop/one-column mobile tool directory, EV/AI search, all 12 articles, navigation without JavaScript and a genuine 404. The HTTPS job passed all 17 canonical pages, canonical metadata, sitemap, robots, RSS, the 404 response and the apex HTTP-to-HTTPS redirect.

**One check remains unresolved:** the final live workflow has an overall failure because `https://www.wattsthecatch.co.uk` presented GitHub's default wildcard certificate to the GitHub runner at 00:56 UTC on 30 December 2026 (`ERR_TLS_CERT_ALTNAME_INVALID`). A manual browser visit redirected successfully, but that does not establish that the www certificate works for every client. The canonical `https://wattsthecatch.co.uk` address passed normal TLS checks. Keep correct DNS records stable, retain normal TLS validation, and rerun the failed HTTPS/redirect job when certificate rollout is complete. Do not describe the full live workflow or both hostnames as verified.

The live desktop tool directory was visually reviewed with the versioned stylesheet, and the EV article's descriptive link was followed to the working EVGuardian calculator with the expected referral parameters. The other changed destinations were checked for their stated purpose before publication. Working links and publication are not evidence of traffic or sales.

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
