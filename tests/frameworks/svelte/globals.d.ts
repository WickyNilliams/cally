import type {
  CalendarRange,
  CalendarMonth,
  CalendarDate,
  SvelteProps,
} from "cally";

declare module "svelte/elements" {
  interface SvelteHTMLElements {
    "calendar-range": SvelteProps<CalendarRange>;
    "calendar-month": SvelteProps<CalendarMonth>;
    "calendar-date": SvelteProps<CalendarDate>;
  }
}
