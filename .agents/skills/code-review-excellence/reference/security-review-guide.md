# Security Review Guide (Angular / browser client)

Everything shipped to the browser is public, and everything coming from the network, URL, storage or user is untrusted. The server enforces authorization; the client's job is not to inject, not to leak, and not to pretend to be a security boundary.

## XSS and HTML Injection

Angular escapes interpolation and sanitizes `[innerHTML]`, `[href]` and `[src]`. Review every place that steps around that.

```typescript
// ❌ Disables Angular's sanitizer for user-controlled content
this.html = this.sanitizer.bypassSecurityTrustHtml(comment);

// ❌ Direct DOM writes bypass sanitization entirely
this.el.nativeElement.innerHTML = comment;
host.insertAdjacentHTML('beforeend', comment);

// ✅ Bind user text as text
template: `<p>{{ comment }}</p>`;
```

- [ ] No `bypassSecurityTrust*` on values that contain user or API data
- [ ] No `nativeElement.innerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, string `setTimeout`
- [ ] `[innerHTML]` with user content is justified — even sanitized markup allows links and images (phishing, layout breakage)
- [ ] Component libraries that render string inputs as HTML (e.g. ng-zorro modal/confirm/notification `nzTitle`/`nzContent`) receive escaped text or a `TemplateRef`, never raw user text
- [ ] `bypassSecurityTrustUrl` / `ResourceUrl` never wraps user-controlled URLs

## Authentication and Tokens

- [ ] Tokens never appear in URLs or query strings (they leak through logs, history and `Referer`)
- [ ] The HTTP interceptor attaches tokens only to the app's own API — not to assets, CDNs or third-party APIs
- [ ] Refresh flow: concurrent 401s trigger a single refresh; a failed refresh clears tokens and logs out; the refresh token goes only to the refresh endpoint
- [ ] Logout clears tokens **and** cached user data (query caches, root-service state) so the next user on the browser sees nothing
- [ ] Tokens in `localStorage` are readable by any XSS — acceptable only with strict XSS hygiene above

```typescript
// ❌ Sends the bearer token to any URL the app calls
return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));

// ✅ Only the app's own API
const isApi = req.url.startsWith(environment.backendApi) || req.url.startsWith('/');
return isApi ? next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })) : next(req);
```

## Authorization (Client Side)

- [ ] Guards, hidden buttons and disabled fields are treated as UX, not protection. If an action is protected only by `@if (isAdmin)`, add an Open question asking whether the server enforces it
- [ ] IDs from the route are user-controlled; the server checks ownership (IDOR), and the client handles 403/404 gracefully

## Untrusted Input

```typescript
// ❌ Open redirect: ?returnUrl=https://evil.example
window.location.href = this.route.snapshot.queryParamMap.get('returnUrl')!;

// ✅ Only internal paths
const raw = this.route.snapshot.queryParamMap.get('returnUrl');
const target = raw?.startsWith('/') && !raw.startsWith('//') ? raw : '/';
this.router.navigateByUrl(target);
```

- [ ] Route and query params validated before use (numeric ids, enum values)
- [ ] `postMessage` listeners check `event.origin`
- [ ] File uploads validated for type and size on the client for UX; the server validates for security
- [ ] Data interpolated into URLs is encoded (`encodeURIComponent` or `HttpParams`)

## Secrets and Data Exposure

- [ ] No API secrets, private keys or service credentials in `src/` or `environment*.ts` — they ship in the bundle
- [ ] No tokens or PII in `console.*`, error toasts or analytics events
- [ ] Error UI doesn't echo server stack traces or internal messages
- [ ] Production source maps are a deliberate choice

## Randomness and Crypto

- [ ] `Math.random()` is not used for anything that must be unguessable — use `crypto.randomUUID()` or `crypto.getRandomValues()`
- [ ] No custom cryptography; client-side hashing never replaces server-side password hashing

## Links and Embeds

- [ ] External `target="_blank"` links use `rel="noopener noreferrer"`
- [ ] `<iframe>` only from trusted origins, with `sandbox` where possible

## Dependencies

- [ ] New packages come from trusted, maintained sources with a compatible license; the name is checked for typosquatting
- [ ] `npm audit` reviewed for new or upgraded packages
- [ ] Lockfile committed, its diff reviewed, never hand-edited

## Severity Mapping

| Situation                                                                                       | Severity      |
| ----------------------------------------------------------------------------------------------- | ------------- |
| Exploitable XSS, token sent to a third party, secret in the bundle                              | 🔴 Critical   |
| Open redirect, logout leaving user data behind, unescaped user text in an HTML-rendering input  | 🟠 Required   |
| Defense-in-depth gaps (`noopener`, `Math.random` for non-secret ids, permissive iframe)         | 🟡 Suggestion |
