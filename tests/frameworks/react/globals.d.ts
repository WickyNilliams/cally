import type {
  CalendarRange,
  CalendarMonth,
  CalendarDate,
  CalendarMulti,
  ReactProps,
} from "cally";

type Props<T> = ReactProps<T> & React.HTMLAttributes<HTMLElement>;

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "calendar-month": Props<CalendarMonth>;
      "calendar-range": Props<CalendarRange>;
      "calendar-date": Props<CalendarDate>;
      "calendar-multi": Props<CalendarMulti>;
    }
  }
}
