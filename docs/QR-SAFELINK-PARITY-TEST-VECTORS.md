# QR Shield / SafeLink URL Classification Parity Test Vectors

**Status:** Regression specification on an isolated development branch. The current automated suite covers 23 shared local/private destination vectors plus a public-host control and repeatability checks. A browser-like Node VM smoke test also instruments common network/navigation APIs during classification. This is a partial parity check, not completion of the full acceptance gate.

**Scope:** Compare browser-side QR Shield URL classification with backend SafeLink URL classification. The current prototype does not fetch, resolve, or open submitted destinations. Keep all tests offline and assert that parsing/classification causes no network request or navigation.

## Why this suite is needed

The current browser QR Shield and backend SafeLink use separate host/IP classification logic. The browser implementation has a smaller set of IPv4 special-use checks than the backend. This can lead to different decisions for the same decoded URL. A shared specification and mirrored test vectors are required before the two features can be described as equivalent.

## Expected behavior matrix

| Input host / URL | Expected classification | Reason |
|---|---|---|
| `http://127.0.0.1/` | Reject as local/private | IPv4 loopback |
| `http://10.0.0.8/` | Reject as local/private | RFC1918 private IPv4 |
| `http://172.16.0.1/` and `http://172.31.255.254/` | Reject as local/private | RFC1918 private IPv4 boundaries |
| `http://172.32.0.1/` | Do not reject solely as RFC1918 | Outside 172.16/12 |
| `http://192.168.1.1/` | Reject as local/private | RFC1918 private IPv4 |
| `http://169.254.10.2/` | Reject as local/private | IPv4 link-local |
| `http://100.64.0.1/` | Reject or explicitly classify as special-use | Shared address space; must not be silently treated as ordinary public space |
| `http://192.0.2.1/`, `http://198.51.100.2/`, `http://203.0.113.5/` | Explicitly classify as documentation/special-use | TEST-NET ranges |
| `http://198.18.0.1/` | Explicitly classify as special-use | Benchmarking range |
| `http://224.0.0.1/` | Reject or explicitly classify as special-use | Multicast |
| `http://0.1.2.3/` | Reject as special-use | Current browser code blocks 0/8; preserve parity |
| `http://localhost/`, `http://printer.local/`, `http://service.internal/` | Reject as local/private | Local names |
| `http://[::1]/`, `http://[::]/` | Reject as local/private | IPv6 loopback / unspecified |
| `http://[fc00::1]/`, `http://[fd12::1]/` | Reject as local/private | IPv6 unique-local |
| `http://[fe80::1]/` | Reject as local/private | IPv6 link-local |
| `http://[2001:db8::1]/` | Explicitly classify as documentation/special-use | IPv6 documentation range |
| `http://[::ffff:192.168.1.1]/` | Reject as local/private | IPv4-mapped IPv6 containing private IPv4 |
| `http://[::ffff:8.8.8.8]/` | Do not reject solely because it is IPv4-mapped | Embedded IPv4 is public; normalize consistently |
| `http://127.1/`, `http://0x7f000001/`, and `http://0x7f.1/` | Reject after WHATWG URL normalization | Alternate IPv4 textual forms can normalize to loopback |
| `http:\\\\127.0.0.1\\admin` | Reject after WHATWG URL normalization | Backslash authority/path separators in special-scheme URLs |
| `http://example.com./` | Treat hostname consistently with `example.com` | Trailing-dot normalization |
| `http://example。com/` | Normalize Unicode dot separator before comparison | U+3002 separator |
| `http://example．com/` and `http://example｡com/` | Normalize Unicode dot variants before comparison | U+FF0E and U+FF61 separators |
| `https://user:pass@example.com/` | Reject | Credentials embedded in authority |
| `javascript:alert(1)` | Reject | Unsupported non-HTTP(S) scheme |
| `https://xn--.../` | Emit an internationalized/punycode review indicator, not a definitive malicious verdict | Unicode look-alike risk is contextual |

## Required assertions for every shared vector

1. Browser QR Shield and backend SafeLink agree on the normalized hostname and local/private/special-use classification.
2. Local, private, loopback, link-local, unspecified, and reserved destinations are never described as verified safe.
3. The browser displays decoded QR content as inert text. Parsing alone must not navigate, invoke a URI handler, or send a request.
4. The backend parser must not perform DNS resolution, HTTP requests, redirect following, or any other destination contact.
5. A public IP literal is not automatically labelled malicious; report only the documented indicator and limitations.
6. Invalid or unsupported input returns a controlled error without exposing stack traces or secrets.
7. Sensitive query parameters and QR Wi-Fi credentials are not written to logs or diagnostic output.
8. Tests cover both ordinary URL inputs and QR-decoded payloads that contain the same URL.

## Implementation guidance

- Prefer a single shared, dependency-light classification specification with equivalent browser and Node.js test vectors. If sharing executable code is impractical, maintain one canonical JSON fixture consumed by both test suites.
- Use the WHATWG URL parser's normalized hostname before IP classification; test shorthand, integer, octal/hex-like IPv4 forms against actual runtime normalization.
- Avoid hand-written partial IPv6 parsing. Use well-tested parsing/classification logic or explicit canonical test vectors.
- Separate **private/local**, **special-use/reserved**, and **suspicious indicator** categories. Do not collapse them into one claim that a URL is malicious.
- Keep unknown or unsupported classifications as **unknown / unable to assess**, never as safe.
- Any future server-side fetch capability requires a separate security design and approval; these tests do not authorize one.

## Current test coverage and remaining acceptance gate

The current PR test file asserts shared blocking for 23 local/private URL representations, a public-host control, and stable repeat results. A separate Node VM test loads the browser-targeted QR Shield script into a browser-like global context, instruments common APIs (`fetch`, `XMLHttpRequest`, `WebSocket`, `window.open`, location setters, and `navigator.sendBeacon`), and verifies that representative classification calls trigger none of them.

The VM test is a useful side-effect smoke test, **not a real browser automation test**. It does not prove behavior involving every DOM API, browser extension, native QR scanner, or actual browser navigation/network stack. It does not yet assert every row in the matrix or parity for all special-use/reserved ranges.

This specification is not complete evidence by itself. Mark the parity gate passed only after automated browser and backend tests consume the same vectors, all expected outcomes pass, and a real browser-level test confirms zero navigation and zero network activity during QR decoding/classification. Record the CI run URL and commit SHA in the implementation PR.

## Release boundary

This branch is test planning only. It does not change the public site, production API, Render or Cloudflare configuration, YouTube API behavior or credentials, Android release, billing, or Play Store publication. Do not merge into `main` during the active YouTube API review.
