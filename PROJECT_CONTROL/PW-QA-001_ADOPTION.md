# PW-QA-001 Adoption — Vallabhaa.com

**Website:** https://vallabhaa.com  
**Repository:** `drharikumar/vallabhaalabs-website`  
**Standard:** [PW-QA-001 v1.0](https://github.com/mrdecolab/project-portfolio-governance/blob/main/GOVERNANCE/PROJECT_WIDE_QA_STANDARD.md)  
**Status:** Adopted  
**Effective date:** 2026-12-18  
**Owner:** HK

## 1. QA classification

- **Level 1 — Basic:** Routine copy corrections, small content updates and low-risk visual fixes.
- **Level 2 — Enhanced:** New tools or pages, material user journeys, forms, client-side processing, SEO changes, monetization changes, analytics, and significant functionality updates.
- **Level 3 — Critical:** Security/privacy-sensitive functionality, sensitive data processing, authentication, payment handling, major architecture changes, or changes with substantial legal, financial or user consequences.

## 2. Minimum checks

For each change, record scope and acceptance criteria. Verify the affected pages and links, mobile and desktop layouts, accessibility basics, browser behavior, console/network errors, metadata and structured data where relevant. For tools, test representative inputs, boundary cases, invalid inputs, outputs and failure states. Verify privacy, terms, consent, advertising and analytics behavior against actual implementation.

## 3. Release and operational safeguards

- Preserve the existing custom domain configuration and root-level `CNAME`.
- Preserve `app-ads.txt` and other required site-root verification/configuration files unless a specifically authorized change requires otherwise.
- Do not publish a material change without its required QA checks and owner approval.
- Confirm deployment and inspect the live site after release.
- Keep user data processing local where that is an existing product promise; verify before making or retaining such claims.

## 4. Authority and boundaries

This adoption record establishes QA expectations only. It does not authorize redesign, new products, feature changes, monetization changes, external services, spending or release. Existing project instructions and explicit HK approvals remain controlling.
