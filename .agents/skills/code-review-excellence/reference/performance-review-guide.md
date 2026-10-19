# Performance Review Guide (Angular / browser client)

Covers rendering and change detection, network and server state, bundle and loading, memory, and algorithm complexity. Quantify findings where possible: "50 rows → 50 requests" beats "this could be slow".

## Table of Contents

- [Core Web Vitals](#core-web-vitals)
- [Rendering and Change Detection](#rendering-and-change-detection)
- [Network and Server State](#network-and-server-state)
- [Bundle and Loading](#bundle-and-loading)
- [Memory](#memory)
- [Algorithm Complexity](#algorithm-complexity)
- [Low-Level Efficiency](#low-level-efficiency)
- [Performance Review Checklist](#performance-review-checklist)

---

## Core Web Vitals

| Metric  | Full Name                 | Good     | Needs Improvement | Poor     |
| ------- | ------------------------- | -------- | ----------------- | -------- |
| **LCP** | Largest Contentful Paint  | ≤ 2.5s   | 2.5–4s            | > 4s     |
| **INP** | Interaction to Next Paint | ≤ 200ms  | 200–500ms         | > 500ms  |
| **CLS** | Cumulative Layout Shift   | ≤ 0.1    | 0.1–0.25          | > 0.25   |
| **FCP** | First Contentful Paint    | ≤ 1.8s   | 1.8–3s            | > 3s     |

- [ ] LCP image is not lazy loaded; it uses `fetchpriority="high"` (or `NgOptimizedImage` with `priority`)
- [ ] Images and media reserve space (`width`/`height` or `aspect-ratio`) → no CLS
- [ ] Space is reserved for content that loads later (skeletons, `min-height`)
- [ ] Fonts use `font-display: swap`
- [ ] Long synchronous work in event handlers is split up or moved off the main thread → INP

---

## Rendering and Change Detection

### Template work runs on every check

```typescript
// ❌ filter() runs on every change detection pass
template: `@for (p of active(participants()); track p.id) { ... }`

// ✅ Memoized; recomputes only when participants() changes
protected readonly activeParticipants = computed(() => this.participants().filter((p) => !p.archived));
template: `@for (p of activeParticipants(); track p.id) { ... }`
```

- [ ] No method calls or heavy expressions in templates — use `computed` or pure pipes
- [ ] Components use OnPush and signals for template state
- [ ] `effect()` is not used to derive state (extra change detection cycles, possible loops)

### Lists

- [ ] `@for` tracks a stable id — not `$index` for lists that reorder, not object identity when a refetch recreates objects
- [ ] Lists that can exceed ~100 rendered rows use pagination or virtual scrolling (`cdk-virtual-scroll-viewport`, `nz-table` virtual mode)

### High-frequency events and layout

- [ ] `scroll`, `mousemove`, `touchmove`, `resize` handlers are throttled, use `requestAnimationFrame`, and don't trigger change detection per event
- [ ] No interleaved layout reads and writes (`offsetHeight` then `style.height` in a loop) — batch them, or use `afterRenderEffect` phases
- [ ] Animations use `transform`/`opacity`; no `transition: all`; no animated `width`/`height`/`top`/`left`
- [ ] Heavy, rarely opened or below-the-fold UI uses `@defer`

---

## Network and Server State

### Client-side N+1

```typescript
// ❌ One request per row: 50 participants → 50 requests
ids.forEach((id) => this.http.get(ApiEndpoints.Participants.byId(id)).subscribe(...));

// ✅ One list request (or a batch endpoint)
this.http.get<Participant[]>(ApiEndpoints.Participants.list, { params: { ids: ids.join(',') } });
```

### Sequential vs parallel

```typescript
// ❌ Independent requests in sequence
const user = await firstValueFrom(this.users.me());
const events = await firstValueFrom(this.events.week(from, to));

// ✅ In parallel
const [user, events] = await Promise.all([firstValueFrom(this.users.me()), firstValueFrom(this.events.week(from, to))]);
```

- [ ] The same data is fetched once and shared (TanStack Query key, or `shareReplay({ bufferSize: 1, refCount: true })`), not per component
- [ ] Cache invalidation uses the narrowest key prefix that covers every reader — over-broad invalidation causes refetch storms
- [ ] Search and filter inputs use `debounceTime` + `switchMap`
- [ ] Requests fetch what the view needs (a day, not a year); list endpoints are bounded

---

## Bundle and Loading

```typescript
// ❌ Pulls the whole library into the bundle
import _ from 'lodash';
import * as allIcons from '@ant-design/icons-angular/icons';

// ✅ Import only what is used
import debounce from 'lodash-es/debounce';
import { CalendarOutline } from '@ant-design/icons-angular/icons';
```

- [ ] Features are lazy loaded (`loadComponent` / `loadChildren`), and no shared or core file imports a lazy feature eagerly
- [ ] Libraries are imported per function or per module, not wholesale
- [ ] A new dependency justifies its size and isn't duplicating something already in the stack
- [ ] `angular.json` budgets are not raised just to make the build pass
- [ ] Images use modern formats and `NgOptimizedImage` where practical

---

## Memory

```typescript
// ❌ Lives forever: listener and subscription survive the component
ngOnInit() {
  window.addEventListener('resize', this.onResize);
  this.router.events.subscribe((e) => this.track(e));
}

// ✅ Tied to the component's lifetime
private readonly destroyRef = inject(DestroyRef);

constructor() {
  this.router.events.pipe(takeUntilDestroyed()).subscribe((e) => this.track(e));
  window.addEventListener('resize', this.onResize);
  this.destroyRef.onDestroy(() => window.removeEventListener('resize', this.onResize));
}
```

- [ ] Long-lived subscriptions use `takeUntilDestroyed`
- [ ] Listeners, timers and observers (`ResizeObserver`, `IntersectionObserver`, `MutationObserver`) are released in `DestroyRef.onDestroy`
- [ ] Root services don't accumulate per-page data in unbounded arrays, maps or caches
- [ ] Query caches with `gcTime: Infinity` don't grow without bound from ever-changing keys
- [ ] Closures don't keep large objects alive longer than needed

---

## Algorithm Complexity

| Complexity | Name         | 10 items | 1,000 items | 1,000,000 items |
| ---------- | ------------ | -------- | ----------- | --------------- |
| O(1)       | Constant     | 1        | 1           | 1               |
| O(log n)   | Logarithmic  | 3        | 10          | 20              |
| O(n)       | Linear       | 10       | 1,000       | 1,000,000       |
| O(n log n) | Linearithmic | 33       | 10,000      | 20,000,000      |
| O(n²)      | Quadratic    | 100      | 1,000,000   | 1 trillion      |

```typescript
// ❌ O(n·m): find() inside map()
const rows = events.map((e) => ({ ...e, participant: participants.find((p) => p.id === e.participantId) }));

// ✅ O(n + m): index once
const byId = new Map(participants.map((p) => [p.id, p]));
const rows = events.map((e) => ({ ...e, participant: byId.get(e.participantId) }));
```

- [ ] No `find`/`filter`/`includes`/`indexOf` inside loops over large collections — index with a `Map` or `Set`
- [ ] No sorting inside loops or on every change detection pass
- [ ] Recursion depth is bounded

---

## Low-Level Efficiency

- [ ] Loop-invariant work is lifted out of loops (parsing, date construction, regex compilation)
- [ ] The same expensive computation isn't repeated within one render or one handler
- [ ] Independent async operations run concurrently
- [ ] Accumulating structures (queues, logs, caches) have a maximum size or TTL

---

## Performance Review Checklist

### 🔴 Must check

- [ ] Requests in loops (client-side N+1)
- [ ] Unbounded lists rendered without pagination or virtualization
- [ ] Subscriptions, listeners or timers without cleanup
- [ ] O(n²) or worse on collections that can grow
- [ ] LCP image lazy loaded

### 🟡 Should check

- [ ] Template expressions doing real work
- [ ] `@for` without a stable `track`
- [ ] Duplicate or sequential requests that could be shared or parallel
- [ ] Over-broad cache invalidation
- [ ] New dependencies and whole-library imports

### 🟢 Nice to have

- [ ] `@defer` for heavy secondary UI
- [ ] Bundle analyzed (`ng build --stats-json` + esbuild bundle analyzer)
- [ ] Images in modern formats

---

## Recommended Tools

| Tool                                     | Purpose                                             |
| ---------------------------------------- | --------------------------------------------------- |
| Lighthouse                               | Core Web Vitals audit                               |
| Chrome DevTools Performance              | Runtime profiling, long tasks, layout thrashing     |
| Chrome DevTools Memory                   | Heap snapshots, detached DOM nodes                  |
| Angular DevTools profiler                | Change detection cycles per component               |
| `ng build --stats-json` + esbuild analyzer | Bundle composition                                |
| MemLab                                   | Automated memory leak detection                     |
