# Phase 7 Acceptance Matrix

| Gate | Criterion | Status |
|---|---|---|
| P7-G0 | Phase 6 merged and Controlled Distribution enforced | PASS / VERIFIED / ENFORCED |
| P7-G1 | Production container and Compose topology | IMPLEMENTED |
| P7-G2 | File-mounted secret handling | IMPLEMENTED |
| P7-G3 | S3-compatible durable artifact storage | IMPLEMENTED |
| P7-G4 | Retry + dead-letter operational jobs | IMPLEMENTED |
| P7-G5 | Worker heartbeat and operational metrics | IMPLEMENTED |
| P7-G6 | Prometheus/Grafana operations dashboard | IMPLEMENTED |
| P7-G7 | Tenant isolation hardening and acceptance test | IMPLEMENTED |
| P7-G8 | Backup, checksum, restore verification | IMPLEMENTED |
| P7-G9 | Security review and HTTP security controls | IMPLEMENTED |
| P7-G10 | Disaster recovery runbook | IMPLEMENTED |
| P7-G11 | Production Operations CI | PASS at 5a3e7856 · [Production Operations](https://github.com/frankai-online/foundry.frankai.online/actions/runs/49572238211) · recheck every later revision |
| P7-G12 | Production deployment | BLOCKED — no candidate deployment authorised |
| P7-G13 | Acceptance and rollback | BLOCKED — candidate evidence required |

The baseline CI result does not demonstrate portable restore, live rollback or a worker restore receipt. Keep G12 and G13 blocked. Test the proposed portable restore in a disposable container from the repository root with `docker run --rm --network none --cap-drop ALL --security-opt no-new-privileges --user postgres -v "$PWD:/review:ro" -w /review --entrypoint sh postgres:17.12-bookworm review/iar005/portable-restore.sh`.

### Historical evidence only

Earlier G11 run 37137855431 and the following October observations do not qualify the current candidate.

| Gate | Criterion | Historical disposition |
|---|---|---|
| P7-G12 | Production deployment to foundry.frankai.online | PASS / DEPLOYED / OBSERVED — Hostinger shared-ingress deployment on 2026-10-04; see deployment evidence |
| P7-G13 | Production acceptance / rollback evidence | PASS / VERIFIED — HTTPS, login, monitoring, versioned storage, isolated restore and initial-deployment ingress rollback |

Phase 7 is not complete until both the repository operations gate and live deployment/acceptance gates pass.


## Phase 7 Repository Decision

**PRODUCTION HARDENING REPOSITORY BASELINE PASS / VERIFIED / LIVE DEPLOYMENT BLOCKED**

Repository evidence on head `ec8b4b90af5cb73d0429438bc53d1250de3fb14f`:

- Production Operations run `37137855431` passed;
- production image build passed;
- production Compose rendering passed;
- migrations passed;
- S3-compatible artifact durability passed after canonical JSON hashing was enforced end to end;
- retry/dead-letter behavior passed;
- worker heartbeat and operational metrics passed;
- tenant-isolation acceptance passed;
- backup archive creation, checksum verification and restore test passed;
- security assertions passed;
- all inherited governance checks are green on the same head.

Live deployment remains a separate unverified gate. No Production Deploy workflow run exists at this point, the authorized Remote Desktop Commander device is offline, and the public hostname could not be confirmed reachable from the current session.


## Production Review Remediations

The following P1 production-review findings are addressed in the Phase 7 branch and require exact-head CI confirmation:

- expired `RUNNING` operational jobs are reclaimed through a bounded lease and dead-lettered when attempts are exhausted;
- host-invoked backup loads `DATABASE_URL_FILE`, `OBJECT_STORAGE_ACCESS_KEY_FILE`, and `OBJECT_STORAGE_SECRET_KEY_FILE` before database/object export;
- release versions are restricted to safe object-key segments before S3-key construction;
- object-storage export independently rejects `.`, `..`, empty, backslash, and destination-escaping key segments;
- regression coverage exercises expired-lease reclamation, file-mounted backup credentials, and traversal-style release-version rejection.
## Live deployment evidence — 4 October 2026

The earlier relay-offline statements described a historical repository
checkpoint. Deployment was observed in October. See
[deployment acceptance](../operations/DEPLOYMENT-2026-10-04.md) for evidence,
release lineage and remaining OpenAI/registration/off-site scheduling limits.
