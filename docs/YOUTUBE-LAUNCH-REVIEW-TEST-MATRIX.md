# VIRIFIXO — YouTube Launch Review Test Matrix

**Status:** Pre-implementation review checklist. No YouTube integration endpoint is implemented.
**Applies to:** The proposed first-party YouTube launch flow described in `YOUTUBE-IN-PAGE-LAUNCH-PROPOSAL.md` and `YOUTUBE-LAUNCH-HANDOFF-CONTRACT.md`.
**Execution rule:** These are required tests for a future implementation. They are not claimed as executed or passed.

## 1. Preconditions — do not begin implementation until confirmed

| ID | Required input | Evidence required | If missing |
|---|---|---|---|
| PRE-01 | Written YouTube approval for the exact integration surface | Written approval / approved integration specification | Keep proposal and local demo only |
| PRE-02 | Issuer, token format, signing algorithm, and key-discovery method | Published or partner-provided protocol | Do not accept launch assertions |
| PRE-03 | Exact audience, claims, expiry, clock-skew, and nonce rules | Agreed schema | Do not implement token validation |
| PRE-04 | Approved embedding, origin, and messaging model | Security-reviewed origin / iframe / side-panel specification | Keep current CSP and do not embed |
| PRE-05 | Data fields, retention, deletion, and display limits | Approved data-handling matrix | Do not add new YouTube data handling |
| PRE-06 | Durable shared replay and session storage | Selected service plus operational configuration | Launch endpoint remains disabled |
| PRE-07 | Confirmed staging environment isolated from production | Staging health and deployment evidence | Do not test against production |

## 2. Authentication and assertion validation

| ID | Scenario | Expected result | Evidence to retain |
|---|---|---|---|
| AUTH-01 | Valid assertion from the approved issuer | One short-lived launch session is created | Test output; session metadata with token redacted |
| AUTH-02 | Missing or malformed assertion | Reject; no session | HTTP status and sanitized response |
| AUTH-03 | Invalid signature | Reject; no session | Test output |
| AUTH-04 | `alg=none`, algorithm confusion, or disallowed algorithm | Reject; no session | Test output |
| AUTH-05 | Unknown or revoked key ID | Reject; no session | Test output and key-rotation state |
| AUTH-06 | Wrong issuer or audience | Reject; no session | Test output |
| AUTH-07 | Expired assertion or invalid future `iat` | Reject; no session | Boundary-time test output |
| AUTH-08 | Malformed or invalid video ID | Reject; no session | Input/output test cases |
| AUTH-09 | Unexpected claims or invalid claim types | Reject according to the agreed strict schema | Schema-validation test output |

## 3. Replay, session, and distributed deployment

| ID | Scenario | Expected result | Evidence to retain |
|---|---|---|---|
| REPLAY-01 | Same `jti` submitted twice | Only first exchange can succeed | Paired request results |
| REPLAY-02 | Same `jti` submitted concurrently to two instances | Exactly one exchange succeeds | Concurrent test report |
| REPLAY-03 | Application instance restarts | Previously consumed `jti` remains consumed | Before/after restart evidence |
| SESSION-01 | Valid launch session consumed once | First authorized use succeeds | Session-consumption test |
| SESSION-02 | Reuse, expiry, or revocation of session | Reject; require a fresh launch | Test output |
| SESSION-03 | Session used with a different video ID | Reject | Binding test |
| STORE-01 | Replay/session store unavailable | Fail closed; no unauthenticated fallback | Fault-injection test |

## 4. Browser, origin, and privacy controls

| ID | Scenario | Expected result | Evidence to retain |
|---|---|---|---|
| WEB-01 | Spoofed `Origin` or `Referer` without a valid assertion | Never authenticates the caller | Request test |
| WEB-02 | Unapproved parent origin or postMessage sender | Reject message; no launch | Browser security test |
| WEB-03 | Arbitrary return URL supplied | Reject; only exact allow-listed destinations accepted | Redirect test |
| WEB-04 | Inspect client bundle, HTML, network, and extension package | No API key, private key, or long-lived secret exposed | Secret scan and manual inspection |
| WEB-05 | Inspect logs, analytics, browser history, and error responses | No assertion, session token, or secret leakage | Redacted log review |
| WEB-06 | User has not selected **Run verification** | No verification request or media analysis begins | Browser/network trace |
| WEB-07 | CSP and CORS configuration | No relaxation before the approved integration design | Header/config review |

## 5. Verification behavior and honest reporting

| ID | Scenario | Expected result | Evidence to retain |
|---|---|---|---|
| REPORT-01 | Public video is available | Show only permitted, supported findings and their sources | Sanitized sample report |
| REPORT-02 | Private, deleted, restricted, or unavailable video | Clear unavailable state; no fabricated findings | State-specific tests |
| REPORT-03 | API quota exhaustion or upstream outage | Clear retryable error; no false report | Failure test |
| REPORT-04 | No manipulation indicators found | Do not state that the video is authentic solely for this reason | Report wording review |
| REPORT-05 | Metadata/platform indicators are present | Label as indicators, not proof of origin or authenticity | Report wording review |
| REPORT-06 | Some evidence sources are missing | Show coverage limits and uncertainty | Partial-evidence report |

## 6. Release gates

A future implementation is eligible for a production change review only when all of the following are evidenced:

- [ ] PRE-01 through PRE-07 are satisfied.
- [ ] All AUTH, REPLAY, SESSION, STORE, WEB, and REPORT cases pass in isolated staging.
- [ ] Automated tests cover positive, negative, boundary, concurrency, restart, and dependency-failure cases.
- [ ] Security review confirms issuer/key handling, replay prevention, session storage, logging, and browser trust boundaries.
- [ ] Privacy and YouTube policy review confirms permitted fields, display, caching, retention, deletion, and disclosures.
- [ ] The existing public URL workflow remains regression-tested and unchanged.
- [ ] A separate production change review and explicit approval are recorded.

## 7. Current implementation status

At the time this checklist was added:

- Existing `POST /api/verify` remains the public-URL workflow.
- `POST /api/integrations/youtube/launch` is **not implemented**.
- No YouTube-issued assertion validation or launch-session store exists.
- The HTML concept demo uses simulated results and does not analyze a real video.
- This checklist is a future test plan; no test in this document is represented as executed or passed.
- No production service, public page, YouTube API key, or API scope is changed by this document.
