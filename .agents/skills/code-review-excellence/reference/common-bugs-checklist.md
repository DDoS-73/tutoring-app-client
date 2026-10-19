# Common Bugs Checklist

Quick-reference bug patterns for Angular / TypeScript / SCSS code. For examples and explanations, see the deep guides: [TypeScript](typescript.md), [Angular](angular.md), [CSS / Less / Sass](css-less-sass.md).

## Universal

### Logic Errors
- [ ] Off-by-one errors in loops, ranges and array access
- [ ] Inverted or incorrect boolean logic (De Morgan's law violations)
- [ ] Missing null/undefined checks
- [ ] Race conditions between concurrent async operations
- [ ] Wrong comparison operator (`==` vs `===`, `<` vs `<=`)
- [ ] Floating point comparison or money stored as floats

### Resource Management
- [ ] Event listeners not removed
- [ ] Timers/intervals not cleared
- [ ] Subscriptions not unsubscribed
- [ ] `ResizeObserver` / `IntersectionObserver` / `MutationObserver` not disconnected
- [ ] WebSocket / EventSource connections not closed

### Error Handling
- [ ] Swallowed errors (empty `catch`, `catchError(() => EMPTY)` with no feedback)
- [ ] Generic handling hiding specific errors
- [ ] Missing error propagation to the caller or the UI
- [ ] Missing `finally` / `finalize` cleanup (loading flag stuck `true` after an error)

### Dates and Numbers
- [ ] `toISOString()` converts to UTC — a local date near midnight becomes the previous or next day
- [ ] DST transitions, week start (Monday vs Sunday), end-of-day boundaries (`23:59:59.999`)
- [ ] `setMonth`/`setDate` overflow (Jan 31 + 1 month = Mar 3)
- [ ] Comparing `Date` objects with `===` instead of `getTime()`
- [ ] `parseInt` without radix; `Number('')` is `0`; `NaN` not handled
- [ ] Locale-dependent formatting or parsing (decimal separators, date order)

## TypeScript / JavaScript

- [ ] `==` instead of `===`
- [ ] `any` — prefer proper types or `unknown` with type guards
- [ ] Non-null `!` or `as` casts on data that can actually be null or differently shaped (API responses)
- [ ] `||` used where `??` is meant (`0`, `''` and `false` are valid values)
- [ ] Optional chaining turning a real bug into a silent `undefined`
- [ ] Missing `await` on async calls
- [ ] Unhandled promise rejections
- [ ] `this` context lost in callbacks
- [ ] Closure capturing a stale variable
- [ ] `Array.prototype.sort()` mutating a shared array, or sorting numbers lexicographically without a comparator
- [ ] Modifying an array/object during iteration
- [ ] Mutating an object or array that other code (or a signal) still references

**Full guide:** [TypeScript Review Guide](typescript.md)

## Angular

- [ ] OnPush component state mutated in place (object/array) instead of replaced → no re-render
- [ ] Signal value mutated in place and `.set()` with the same reference → no notification (signals compare with `Object.is`)
- [ ] `effect()` used for derived state (use `computed`), or an effect writing a signal it reads → loop
- [ ] Signals read after `await` inside an effect are not tracked
- [ ] `.subscribe()` on long-lived streams (router events, `valueChanges`, `fromEvent`, `interval`) without `takeUntilDestroyed`
- [ ] Nested `subscribe` instead of a flattening operator; wrong operator (`mergeMap` for search → out-of-order results, `switchMap` for saves → cancelled writes)
- [ ] Cold HTTP observable subscribed twice → duplicate requests
- [ ] Reused route component (same route, new `:id`) reading `snapshot.paramMap` once → stale data after navigation
- [ ] `inject()`, `toSignal`, `injectQuery`, `takeUntilDestroyed()` called outside an injection context (methods, callbacks)
- [ ] `toSignal` called inside a method or getter → new subscription per call
- [ ] `viewChild` read before view init; `viewChild.required` on a conditionally rendered element
- [ ] `@for` without a stable `track`, or `track $index` on a list that reorders → DOM recreated, row state lost
- [ ] Component-level `providers` creating a new instance where shared state was expected, or a root singleton holding per-page state
- [ ] Inputs mutated inside the child; template-only members left public
- [ ] Forms: disabled controls missing from `.value` (use `getRawValue()`); `valueChanges` loops without `{ emitEvent: false }`; validators changed without `updateValueAndValidity()`
- [ ] `HttpParams` / `HttpHeaders` are immutable — the result of `.set()` discarded
- [ ] Router: relative `navigate` without `relativeTo`; guards returning `false` instead of a `UrlTree`; a lazy feature imported eagerly from shared code

**Full guide:** [Angular Review Guide](angular.md)

## TanStack Query (Angular adapter)

- [ ] `injectQuery` options read outside the options function, or a signal that affects the data missing from `queryKey` → stale data, no refetch
- [ ] Two features using identically shaped keys for different data → cache collision
- [ ] Mutation `onSuccess` not invalidating every query that displays the changed data (with `staleTime: Infinity` nothing refetches on its own)
- [ ] Invalidation too broad (refetch storms) or too narrow (prefix doesn't match all readers)
- [ ] Optimistic update without a rollback in `onError`
- [ ] Query whose key depends on a possibly missing id has no `enabled` guard → request with `undefined`
- [ ] `data()` read without handling pending and error states
- [ ] Mutation can fire twice: the trigger isn't disabled while `isPending()`

## CSS / SCSS

- [ ] `::ng-deep` without `:host` scoping → styles leak globally
- [ ] `!important` used to win a specificity fight
- [ ] Hardcoded colors/spacing where variables or shared mixins exist
- [ ] `transition: all`; animating `width`/`height`/`top`/`left` instead of `transform`/`opacity`
- [ ] Fixed heights or widths that break with long translated strings
- [ ] Escalating `z-index` values

**Full guide:** [CSS / Less / Sass Review Guide](css-less-sass.md)

## API Consumption

- [ ] Fields assumed present or non-null that the backend may omit
- [ ] Non-idempotent request retried automatically
- [ ] Specific statuses not handled where the UX depends on them (404 deleted entity, 409 conflict, 422 validation)
- [ ] Unbounded list endpoint consumed as if it were small
- [ ] Validation only on the client (the server must validate too)
- [ ] Endpoint URLs inlined instead of taken from the shared constants

## Testing

- [ ] Testing implementation details instead of behavior
- [ ] Missing edge case and error case tests
- [ ] Flaky, non-deterministic tests (time, order, network)
- [ ] Tests hitting real external services instead of mocks
- [ ] Overly complex test setup hiding what is being tested
