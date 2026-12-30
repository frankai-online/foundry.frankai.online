# Repository Governance

## Purpose

Agent Foundry is developed as a governed component of the FrankAI product family. This document describes the repository's current operating model; it is not a claim that the project has a staffed board, independent operator, or commercial service.

## Authority model

- Human owners retain final authority over production promotion, destructive operations, security-boundary changes, credential rotation, financial commitments, and external commitments.
- Automated systems may test, analyse, qualify, document, and prepare reversible changes within their granted scope.
- Model output is untrusted input unless accepted through the repository's deterministic validation and human review paths.
- No contribution, workflow, or passing test may silently grant execution, delegation, certification, release, or production authority.

## Change control

The default change path is:

1. create or update an issue or design note;
2. make the smallest reviewable change on a non-default branch;
3. run the applicable verification;
4. open a pull request;
5. obtain required review and CI evidence;
6. merge only after the repository controls permit it;
7. separately qualify any deployment or release.

Production deployment is a separate controlled action. Merging source code does not authorise production deployment.

## Evidence and review

High-impact changes require explicit evidence covering:

- security and privacy impact;
- authority and tenancy boundaries;
- migration and rollback behaviour;
- failure and recovery paths;
- reproducibility of tests;
- unresolved limitations and residual risk.

Independent review is preferred for security-sensitive, authority-bearing, release, and production changes. Where independent review is unavailable, the limitation must remain visible rather than being represented as completed assurance.

## Releases

A release should identify the exact source revision, verification evidence, known limitations, and any required operator action. Release, publication, registration, and deployment are distinct decisions.

## Current transparency statement

This repository currently provides source and engineering evidence. It does not, by itself, prove:

- production availability;
- customer adoption;
- independent security assurance;
- backup custody or successful disaster recovery;
- suitability for a regulated or high-consequence deployment.

Those claims require separate, current evidence.
