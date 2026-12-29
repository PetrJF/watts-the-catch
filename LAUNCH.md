# Launch wattsthecatch.co.uk

The owner has approved making only this pilot repository public and launching it. The computer connection is currently unavailable; these changes are not yet applied.

1. In this repository's Settings > General, change visibility to Public.
2. In Settings > Pages, choose GitHub Actions as the publishing source.
3. Verify domain ownership in the account's Pages settings using its generated TXT record, then set this repository's custom domain to `wattsthecatch.co.uk`. Set the custom domain before pointing DNS at GitHub.
4. Inspect existing GoDaddy DNS. Replace only conflicting web/parking records; preserve email and unrelated records. Use these GitHub Pages records:

| Type | Name | Value |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | petrjf.github.io |

5. Allow DNS/certificate provisioning, then enable Enforce HTTPS.
6. In Actions > Publish pilot, run the workflow on main. It checks the build and browser behaviour before deployment and requires the configured custom domain.
7. Verify the live pages and mobile presentation. DNS changes alone do not deploy this site.

Official setup reference: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site

The purchased domain is the canonical address. The code uses root-relative links and is not configured for the bare github.io project subdirectory. The custom domain setting supplies GitHub's domain routing.

No GoDaddy hosting subscription or Lovable development credits are required for this plan. No passwords, API keys or payment details belong in this repository.
