# Security Policy

## Scope

This policy applies to the Agent Foundry source code and repository-controlled configuration in this repository. It does not establish that any hosted deployment is available, secure, or production-ready.

Agent Foundry is governed software. Security reports are handled separately from feature requests and public discussion so that potentially sensitive details can be assessed responsibly.

## Reporting a vulnerability

Please report suspected vulnerabilities privately to **frank@frankai.online** with the subject line:

`[SECURITY] Agent Foundry vulnerability report`

Please include, where safe to do so:

- affected component, path, version, commit, or deployment;
- concise description and security impact;
- reproducible steps or a minimal proof of concept;
- evidence such as logs or screenshots with secrets and personal information removed;
- any proposed mitigation;
- whether the report is known to affect a live system.

Do not include passwords, API keys, private personal information, or unrelated third-party data.

If email is unavailable, open a GitHub issue containing only a high-level description and request a private reporting channel. Do not publish exploit details before coordinated assessment.

## Response process

We will acknowledge reports when practicable, validate scope and severity, preserve relevant evidence, coordinate remediation, and publish a correction or advisory when appropriate. We will not promise a fixed response time or imply that a report has been independently verified before investigation.

Security decisions remain subject to human review and production approval. A passing automated test is not, by itself, evidence of production security.

## Disclosure

Please allow reasonable time for assessment and remediation before public disclosure. Coordinated disclosure may be adjusted where legal, safety, or active-exploitation considerations require it.

## Out of scope

Reports about unsupported local configurations, ordinary bugs without a plausible security impact, or requests for access are not security vulnerabilities. They may still be useful as normal issues.

## Current limitations

This repository does not currently claim:

- independent penetration testing;
- a public uptime or availability commitment;
- a signed release or SBOM for every revision;
- a third-party security certification;
- that all deployment infrastructure is represented in this repository.

Those limitations are intentional disclosures, not waivers of responsible engineering.
