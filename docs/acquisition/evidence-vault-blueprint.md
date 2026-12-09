# VIRIFIXO Evidence Vault — Acquisition Blueprint

**Status:** Proposed design / not implemented  
**Purpose:** Acquisition-oriented product specification for an enterprise evidence-management layer.  
**Scope boundary:** This document is isolated on the `acquisition/evidence-vault-blueprint` branch. It does not change the published website, production API, or current demo.

## 1. Product thesis

VIRIFIXO Evidence Vault turns an individual media review into a traceable case file that an organization can assign, review, export, and audit.

The product does **not** promise to prove that media is true or false. It records:
- what material was submitted;
- who submitted and reviewed it;
- which checks actually ran;
- which source data was returned;
- what indicators were observed;
- what could not be established;
- when each action occurred; and
- whether the retained evidence file has changed since its recorded hash.

The commercial proposition is operational: reduce repeated manual work, standardize review, preserve an accountable record, and make verification results available inside existing enterprise workflows.

## 2. Target buyer problems

| Buyer type | Operational problem | Evidence Vault value |
|---|---|---|
| Newsrooms and media groups | Editors repeatedly check the same media and cannot easily preserve the review trail | Pre-publication case workflow, reviewer sign-off, exportable evidence record |
| Cybersecurity and brand-protection providers | Impersonation and fraud alerts contain media that must be examined and documented | Media-focused evidence analysis attached to an incident |
| Media-intelligence platforms | Monitoring identifies content or narratives, but analysts need a documented verification step | API-driven case creation and structured result return |

## 3. Proposed workflow

1. **Create case** — user enters a URL or selects a local file; records a case title, reason, and source context.
2. **Register evidence** — capture filename, MIME type, size, acquisition method, source URL (if any), and acquisition time.
3. **Fingerprint** — calculate SHA-256 for each retained original file and each generated derivative separately. Record the algorithm and exact byte scope.
4. **Run checks** — invoke only available and enabled VIRIFIXO checks. Record each check's name, version, input, result, timestamp, and limitations.
5. **Review** — analyst adds notes and a status such as New, In Review, Needs More Evidence, Reviewed, or Closed. Status is a workflow label, not a truth verdict.
6. **Second-person review** — optional reviewer checks the evidence and records approval or disagreement with a reason.
7. **Export** — generate a PDF report and machine-readable JSON manifest.
8. **Re-open and verify** — re-hash the retained file and compare it with the recorded fingerprint.

## 4. Core modules

### 4.1 Case management
- Case ID, organization/tenant ID, title, description, priority, status, tags.
- Assigned analyst and optional reviewer.
- Created, updated, closed, and retention-review dates.
- Links to related cases and duplicate-media fingerprints.

### 4.2 Evidence register
- Original file or URL reference, source description, acquisition method.
- Original filename, detected media type, byte size, and file timestamps as reported by the operating system.
- SHA-256 fingerprint, hash creation time, and hashing implementation version.
- Separate fingerprints for derived frames, thumbnails, and exported copies.
- Explicit distinction between source-provided timestamps, file-system timestamps, and VIRIFIXO server timestamps.

### 4.3 Check and observation register
Each check stores:
- check identifier and version;
- input evidence IDs;
- execution time;
- status: completed, partial, unavailable, or failed;
- raw provider response reference where retention is permitted;
- normalized observations;
- limitations and error details.

A check result must never be represented as a definitive authenticity judgment unless a validated method genuinely supports that conclusion.

### 4.4 Chain-of-custody event log
Append an event for every material action: evidence added, hash calculated, check started/completed, file exported, note added, assignment changed, reviewer decision, or evidence removed under policy.

Each event should contain:
- event ID and case ID;
- actor ID and role;
- server-recorded UTC timestamp;
- event type and structured details;
- affected evidence IDs;
- previous-event digest and current-event digest.

**Important limitation:** a hash-linked event sequence is tamper-evident, not automatically immutable. Stronger immutability requires protected append-only storage, restricted administrative access, backups, and ideally an independently controlled timestamp/signing service. Do not market the log as legally conclusive or immutable until those controls are implemented and independently tested.

### 4.5 Reporting
PDF and JSON exports should include:
- case metadata and report ID;
- evidence inventory and SHA-256 values;
- source and acquisition notes;
- checks actually executed and their outcomes;
- observations, reviewer notes, and event history;
- confidence/limitations statement;
- report generation time and software/version details;
- verification instructions for checking the exported file hash.

A report must clearly distinguish observed facts, provider-returned metadata, analyst interpretation, and unverified claims.

## 5. Proposed technical architecture

The current repository contains a static bilingual HTML frontend and a small Node.js/Express API that calls YouTube Data API v3. The Evidence Vault is a **proposed extension**, not a description of the current production architecture.

Recommended logical components:

- **Web client:** case workspace, evidence upload/registration, review, export.
- **API layer:** authenticated REST endpoints; tenant and role enforcement on every request.
- **Case service:** case lifecycle, assignment, review, and search.
- **Evidence service:** controlled object storage, SHA-256 calculation, metadata registration.
- **Check orchestrator:** adapters for existing and future verification checks.
- **Audit service:** append-only event interface and hash-linked event records.
- **Report service:** PDF and JSON manifest generation.
- **Storage:** relational database for case records; encrypted object storage for retained files; separate backup and retention controls.

No database, object store, enterprise authentication, or immutable audit service is claimed to exist in the current demo.

## 6. Initial API contract (proposed)

All endpoints require authenticated organization context. These are design examples, not live endpoints.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/cases` | Create a case |
| GET | `/api/v1/cases` | List cases visible to the caller |
| GET | `/api/v1/cases/{caseId}` | Read case and status |
| POST | `/api/v1/cases/{caseId}/evidence` | Register evidence or initiate controlled upload |
| GET | `/api/v1/evidence/{evidenceId}` | Read evidence metadata and fingerprint |
| POST | `/api/v1/cases/{caseId}/checks` | Start an available check |
| POST | `/api/v1/cases/{caseId}/events` | Add an authorized case event/note |
| POST | `/api/v1/cases/{caseId}/review` | Record reviewer decision |
| POST | `/api/v1/cases/{caseId}/exports` | Generate PDF/JSON export |
| POST | `/api/v1/evidence/{evidenceId}/verify-hash` | Recalculate and compare file fingerprint |

API responses should include stable IDs, timestamps in UTC, explicit status values, and machine-readable error codes. Idempotency keys should be supported for evidence registration, check initiation, and export requests.

## 7. Minimum data model

- `Organization`: tenant identity, policy settings, retention policy.
- `User`: organization membership, role, authentication subject.
- `Case`: case metadata, owner, assignee, status.
- `EvidenceItem`: source, file metadata, storage reference, hash, acquisition method.
- `CheckRun`: check/version, input evidence, execution state, observations, limitations.
- `CaseEvent`: actor, UTC time, event type, details, previous/current digest.
- `ReviewDecision`: reviewer, decision, rationale, time.
- `ExportArtifact`: PDF/JSON location, hash, generation version, expiry/retention.

## 8. Security, privacy, and compliance requirements

- Tenant isolation enforced server-side; never rely on client-side filtering.
- Role-based access: Organization Admin, Case Manager, Analyst, Reviewer, Read-only Auditor.
- TLS in transit and encryption at rest for retained evidence and backups.
- Short-lived, scoped download links; no public evidence URLs.
- Malware scanning and file-type validation before processing uploads.
- Upload size limits, rate limits, abuse controls, and audit of administrative access.
- Data minimization: do not retain a file unless the organization has a clear purpose and authority to do so.
- Configurable retention and verified deletion workflow, including backup lifecycle disclosure.
- Consent/authority and source-rights notice before uploading third-party media.
- Secrets remain in server-side environment configuration; never in browser code or Git.
- YouTube checks continue to use approved YouTube API services and applicable policies. Do not scrape YouTube pages or imply YouTube/Google endorsement.
- Legal, privacy, and security review is required before handling customer evidence at scale.

## 9. MVP sequence

### Phase A — design validation
- Confirm buyer workflow with one newsroom, one cybersecurity provider, and one media-intelligence buyer.
- Validate required case fields, reviewer roles, export format, and retention expectations.
- Use synthetic/demo media only.

### Phase B — isolated demonstrator
- Build a non-production case workspace using synthetic data.
- Demonstrate evidence registration, SHA-256 fingerprinting, event history, reviewer sign-off, and PDF/JSON export.
- Keep uploads local or use a clearly marked test storage environment.
- Do not connect to production customer systems.

### Phase C — controlled pilot
- Add authenticated tenant separation, encrypted storage, access controls, retention, backups, and security testing.
- Pilot with explicit written scope and approved sample data.
- Measure time saved per case, review completion time, report completeness, and analyst adoption.

### Phase D — enterprise integration
- Publish versioned API documentation and SDK examples.
- Add webhook notifications, bulk case creation, and integrations with monitoring/SOC/newsroom tools.
- Complete independent security assessment before production-scale claims.

## 10. Acceptance criteria for a buyer demo

A buyer should be able to observe that:
1. A case can be created and assigned.
2. A sample image/video can be registered without implying that the file was uploaded if it was only processed locally.
3. SHA-256 is calculated reproducibly for the exact retained bytes.
4. A change to a test copy produces a different hash.
5. Each check records what ran, what it returned, and what it could not determine.
6. Events appear in chronological order with actor and UTC time.
7. A reviewer can record a decision and rationale.
8. PDF and JSON exports contain matching case/evidence identifiers.
9. A read-only user cannot alter case records.
10. The demo clearly labels all synthetic data and all capabilities not yet implemented.

## 11. Commercial packaging hypothesis

These are packaging concepts, not prices or confirmed buyer demand:
- **Newsroom Evidence Desk:** case workflow, editor/reviewer approvals, evidence reports.
- **Cyber Media Forensics Module:** media analysis attached to impersonation, fraud, and brand-protection incidents.
- **Media Intelligence Verification API:** programmatic case creation and structured verification results for monitoring platforms.
- **Enterprise License / Acquisition:** source code, IP and product assets subject to ownership verification, technical due diligence, and a negotiated transfer agreement.

Potential value drivers for acquisition diligence:
- demonstrable workflow and tested source code;
- clear separation of current and planned functionality;
- API integration readiness;
- documented security/privacy architecture;
- measurable pilot outcomes;
- clean IP ownership and dependency inventory.

## 12. Explicit non-claims

Until built and tested, VIRIFIXO must not claim:
- immutable or legally conclusive chain of custody;
- court-admissible evidence by default;
- universal deepfake detection;
- definitive identification of original creator or first publication;
- automated discovery of all copies across the internet;
- enterprise-grade multi-tenancy, SSO, or storage security;
- existing integration with SRMG, sirar, Sensika, YouTube, or Google.

**Buyer-facing positioning:**  
*VIRIFIXO Evidence Vault is a proposed enterprise evidence workflow that helps media, cybersecurity, and intelligence teams register digital media, document verification steps, preserve file fingerprints, review findings, and export traceable case records.*
