import type { DefineComponent } from "vue";
import type {
  CalendarRange,
  CalendarMonth,
  CalendarDate,
  VueProps,
} from "cally";

interface CallyComponents {
  "calendar-range": DefineComponent<VueProps<CalendarRange>>;
  "calendar-date": DefineComponent<VueProps<CalendarDate>>;
  "calendar-month": DefineComponent<VueProps<CalendarMonth>>;
}

declare module "vue" {
  interface GlobalComponents extends CallyComponents {}
}

declare global {
  namespace JSX {
    interface IntrinsicElements extends CallyComponents {}
  }
}
