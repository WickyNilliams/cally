# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

### Changed

- Rewritten with no dependencies, reducing the bundle size from 12.5KB to 6.6KB min/gzip.
- The single file build, for use from a CDN, is now `dist/cdn.js` rather than `dist/cally.js`. Short URLs, e.g. `https://unpkg.com/cally`, are unaffected.
- Week numbers follow the same rule whichever day weeks start on: week 1 is the first with at least 4 days in the year. If weeks start on Monday, these are still ISO week numbers.
- `firstDayOfWeek` uses ISO 8601 numbering, from `1` for Monday to `7` for Sunday. `0` is no longer supported.
- The CSS part for Sunday is `day-7`, rather than `day-0`.
- Events and functions are given dates as plain `{ year, month, day }` objects, rather than `Date` objects. These can be converted with e.g. `Temporal.PlainDate.from(date)`.

### Added

- `getWeekNumber` option to `<calendar-date>`, `<calendar-range>`, and `<calendar-multi>` components, for custom week numbering.
- Each component can be imported individually, e.g. `import "cally/calendar-date"`.
- Types for the events of each component, so listeners added with `addEventListener` know the type of an event's `detail`.
- `PropsOf`, `EventsOf`, `ReactProps`, `SvelteProps`, and `VueProps` types, for use with frameworks.
- A [custom elements manifest](https://github.com/webcomponents/custom-elements-manifest), at `cally/custom-elements.json`.
- Components can be imported on a server, e.g. during server-side rendering with Next.js, without throwing. They do nothing until they are loaded in a browser.

### Fixed

- Calendar heading not updating when `months` changes.
- `<calendar-heading>` within a `<calendar-month>` showing the current month, rather than its own month, when the components are defined after the page has loaded.
- Removing a numeric attribute, e.g. `months`, or giving it a blank value, setting its value to `0` rather than its default.
- Invalid numeric attributes throwing an error, rather than using the default value.
- `weekday` CSS part missing from `<calendar-month>`, despite being documented.
- Choosing a year or month with `<calendar-select-year>` or `<calendar-select-month>` moving the focused date, or the end of a range being selected, past `min` or `max`.
- `focus()` ignoring `preventScroll` when focusing a day.

### Removed

- `CalendarDateProps`, `CalendarRangeProps`, `CalendarMultiProps`, `CalendarMonthProps`, `CalendarHeadingProps`, `CalendarSelectMonthProps`, and `CalendarSelectYearProps` types. These are superseded by `ReactProps`, `SvelteProps`, `VueProps`, and `PropsOf`.

## `0.10.1`

_Released: 2026-11-28_

### Fixed

- `change` events now bubble, as they do for native inputs. Svelte 5's `onchange` relies on this, so it was never called.
- Infinite loop when the visible page and `focusedDate` change at the same time, e.g. when clicking next and setting `focusedDate`, or moving a calendar within the document and setting it.

## `0.10.0`

_Released: 2026-11-26_

### Added

- `<calendar-heading>` component for displaying the current month and/or year, configured via `month` and `year` attributes.
- `heading` slot to `<calendar-month>` for replacing the default month heading.
- `pagechange` event to `<calendar-date>`, `<calendar-range>`, and `<calendar-multi>` components.
- Support for ISO 8601 day numbering in `first-day-of-week` attribute/`firstDayOfWeek` property, where Monday is `1` and Sunday is `7`.
- `day-7` CSS part for Sunday on `<calendar-month>`, matching ISO numbering

### Deprecated

- Using `0` for Sunday in `first-day-of-week`/`firstDayOfWeek`. Use `7` instead. A warning is logged when `0` is used. This will be removed in v1.
- `day-0` CSS part on `<calendar-month>`. Use `day-7` instead. This will be removed in v1.

### Fixed

- `page-by="single"` not working with a 12-month calendar.
- Published type declarations.
- Missing `<calendar-select-month>`, `<calendar-select-year>`, and `<calendar-heading>` in global `HTMLElementTagNameMap` types.

## `0.9.2`

_Released: 2026-02-05_

### Fixed

- Week number calculations in non-GMT timezones.
- Numbering for CSS parts for days eg `day-1` in non-GMT timezones.

## `0.9.1`

_Released: 2026-01-29_

### Fixed

- Handling of min/max in `<calendar-select-month>`.
- February not appearing in `<calendar-select-month>` in some situations.
- Incorrect use of `aria-label` on week number table heading.

## `0.9.0`

_Released: 2025-12-15_

### Added

- `<calendar-select-year>` component for selecting year.
- `<calendar-select-month>` component for selecting month.
- `show-week-numbers` attribute/`showWeekNumbers` property to `<calendar-date>`, `<calendar-range>`, and `<calendar-multi>` components.
- `weeknumber` CSS part for `<calendar-month>` component.
- `col-weeknumber`, `col-1`, `col-2`, etc CSS parts corresponding to column number on `<calendar-month>`.
- `months` CSS part for `<calendar-date>`, `<calendar-range>`, and `<calendar-multi>` components.

## `0.8.0`

_Released: 2025-02-08_

### Added

- `getDayParts` option to `<calendar-date>`, `<calendar-range>`, and `<calendar-multi>` components.
- `target` option to `focus()` on `<calendar-date>`, `<calendar-range>`, `<calendar-multi>` components.
- `format-weekday` attribute/`formatWeekday` property to `<calendar-date>`, `<calendar-range>`, and `<calendar-multi>` components.
- `today` attribute/property on `<calendar-date>`, `<calendar-range>`, and `<calendar-multi>` components.
- `day-0`, `day-1`, etc CSS parts corresponding to day number on `<calendar-month>`.

## `0.7.2`

_Released: 2024-11-01_

### Fixed

- Use user's timezone for calculating today, not UTC.

## `0.7.1`

_Released: 2024-06-05_

### Fixed

- Edge cases in pagination logic.

## `0.7.0`

_Released: 2024-06-04_

### Added

- `page-by` attribute/`pageBy` property to `<calendar-date>`, `<calendar-range>`, and `<calendar-multi>` components.
- `tentative` attribute/property to `<calendar-range>` component.

## `0.6.1`

_Released: 2024-05-23_

### Fixed

- Use UTC-based methods on `Date` when getting day names.

## `0.6.0`

_Released: 2024-05-10_

### Added

- `<calendar-multi>` component.
- `heading` slot for `<calendar-date>`, `<calendar-range>`, and `<calendar-multi>` components.

### Removed

- Hover styles for disallowed dates

## `0.5.3`

_Released: 2024-04-25_

### Fixed

- Reinstate missing `disallowed` and `today` CSS parts.

## `0.5.2`

_Released: 2024-04-22_

### Fixed

- `<calendar-range>` handle empty `value` prop.

## `0.5.1`

_Released: 2024-04-20_

### Fixed

- Reinstate missing `outside` CSS part.

## `0.5.0`

_Released: 2024-04-18_

### Added

- `focused-date` attribute / `focusedDate` property to `<calendar-date>` and `<calendar-range>` components.

### Changed

- Bundle size improvements.

## `0.4.3`

_Released: 2024-04-05_

### Fixed

- Use UTC timezone for formatting day names.

## `0.4.2`

_Released: 2024-04-04_

### Fixed

- Use UTC timezone for formatting dates.

## `0.4.1`

_Released: 2024-04-04_

### Fixed

- Styles for iOS devices

## `0.4.0`

_Released: 2024-04-02_

### Added

- `container` and `header` CSS parts to date and range components.
- `rangestart` and `rangeend` events to `<calendar-range>` component.

### Changed

- Rename `button-next` and `button-previous` slots to `next` and `previous`.
- When and where `focusday` event gets fired.
- Finalized accessibility statement.
- Reuse common visually-hidden CSS styles.

### Fixed

- Table header accessible names.
- Range selection with screen reader virtual cursor.
- Font size in buttons.
- Screen reader announcement for range/date groups.

## `0.3.0`

_Released: 2024-03-26_

### Added

- Typescript types.
- Miscellaneous tweaks and polish.

## `0.2.0`

_Released: 2024-03-21_

Initial release

### Added

- `<calendar-date>`, `<calendar-range>`, and `<calendar-month>` components.
- Astro-based docs site.
