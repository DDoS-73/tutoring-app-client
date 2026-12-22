# CLAUDE.md

Angular 20 SPA for scheduling tutoring lessons and tracking payments. The backend is a separate ASP.NET repo, [`DDoS-73/aspnet`](https://github.com/DDoS-73/aspnet).

## Deployment

A push to `develop` deploys to production: [main.yml](.github/workflows/main.yml) builds the app and commits it into the aspnet repo's `wwwroot/`. That host serves both the SPA and the API, which is why `backendApi` is empty in [environment.prod.ts](src/environments/environment.prod.ts).

## Checking your work

- `npm run build` is the main check. The project has no tests, so `npm test` proves nothing.
- `npx eslint <changed files>` for lint. The repo already has lint errors, so only fix the ones in code you changed.
- For UI changes, run the `tutoring-app` server from [launch.json](.claude/launch.json) and use the changed screen. Everything past login needs the backend running on `http://localhost:5137`.
- Check what you changed once, and build once at the end. Don't benchmark or re-run passing checks unless asked. For risky changes, such as auth or the token refresh flow, check as much as you need to.
- Do what was asked. If you notice other work worth doing, list it at the end and leave it alone.

## Conventions

- Put each file in the folder for its type (`components/`, `services/`, `models/`, `forms/`), inside its feature unless other features use it too.
- Follow SOLID, and split a template, stylesheet or class before it grows long, because small files are easier to review.
- Comment only to give a reason the code can't show, such as a workaround or a hidden constraint. Don't label sections or restate the code.
- Prefer signals and `inject()` over RxJS state and constructor DI, to match the existing code.
- UI components come from ng-zorro-antd. Look up unfamiliar ones in https://ng.ant.design/llms-full.txt, because their APIs change between major versions.
- Reuse the mixins in [\_mixins.scss](src/styles/_mixins.scss) instead of copying their styles, so shared controls stay consistent.
- Use `DEFAULT_PARTICIPANT_PRICE` instead of writing the fallback price inline, so it has one source.

## Server state

- TanStack Query is the only store. Most queries use `staleTime: Infinity`, so every mutation has to invalidate the queries it affects or the UI keeps showing old data.
- New queries use [QueryKeys](src/app/core/api/query-keys.ts) and [QueryOptions](src/app/core/api/query-options.ts). New URLs use `ApiUrl.of()` with a constant from [endpoints.ts](src/app/core/api/endpoints.ts).
- Keep `'month'` in the payments key `['events', 'month', from, to]`. Without it, the key has the same shape as the calendar's `['events', from, to]` and the two would share cache entries. Both start with `'events'` so that one invalidation refreshes both.

## Things that are easy to break

- `DateService`, `EventService` and `ParticipantDetailService` are provided by a component rather than in root. Each calendar or participant page needs its own instance, and its children share it.
- `DateService` sets the last day of the week to `23:59:59.999` because the events query uses it as the end of its range.
- To react to a child route, set a signal from the outlet's `(activate)` and `(deactivate)` events. Reading `outlet.isActivated` in an OnPush template can go stale, because deactivating doesn't mark the view for checking.
- Participant list rows use a stretched link under the action buttons instead of a click handler on the row, so they work with the keyboard and screen readers.
- When a component handles an HTTP error itself, pass `ErrorContext.silence(HttpStatusCode.X)` as the request `context`. Otherwise `ErrorInterceptor` also shows its global toast.
- Modals that save call `ModalUtils.blockCloseWhile(modalRef, isPending)`, so Esc or a click on the mask can't close them mid-request.
- Confirm dialogs go through `AppModalService.confirmDanger`, which escapes strings. ng-zorro renders `nzTitle` and `nzContent` strings as HTML, so passing user text to them directly allows XSS.
