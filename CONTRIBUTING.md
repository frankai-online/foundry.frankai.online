# Contributing to Agent Foundry

Thank you for helping improve governed agent infrastructure.

## Before contributing

Read the repository README and the relevant architecture and acceptance documents. Contributions must preserve the core boundary:

> Models may analyse and propose; deterministic application code and authorised human decisions control authority-bearing outcomes.

Do not submit real credentials, private personal information, production evidence, or customer material. Use synthetic or sanitised fixtures.

## Changes we will accept

Useful contributions include:

- defect fixes with focused tests;
- security hardening;
- documentation corrections;
- reproducible qualification tests;
- accessibility and operability improvements;
- narrowly scoped architecture improvements with an explicit acceptance criterion.

Large changes should begin with an issue or design note explaining the problem, constraints, proposed change, risks, and verification method.

## Pull requests

Every pull request should:

- explain the user or operational problem;
- identify security, privacy, authority, and migration implications;
- include tests or explain why testing is not applicable;
- document skipped or environment-dependent checks;
- avoid unrelated refactoring;
- state whether the change is suitable for production.

Pull requests are subject to CI and human review. Passing CI does not by itself authorise deployment, certification, publication, or release.

## Review expectations

Reviewers should challenge assumptions, inspect authority boundaries, and require evidence proportionate to risk. A request for changes is not a rejection of the contributor; it is a control on the change.

## Licensing

No licence is granted by this document. Until a repository licence is published, contributors should not assume that the source may be redistributed, modified, or incorporated into another project. Please raise licensing questions before submitting substantial work.

## Code of conduct

Interact respectfully and professionally. Harassment, discrimination, threats, doxxing, credential exposure, and attempts to bypass security or governance controls are not acceptable.

Security vulnerabilities must be reported according to [SECURITY.md](SECURITY.md), not disclosed in a public pull request.
