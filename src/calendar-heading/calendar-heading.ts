import {
  Base,
  setText,
  type ComponentProps,
  type PropDefs,
} from "../utils/base.js";
import { getFormatter, toDate } from "../utils/date.js";
import { CalendarContext } from "../calendar-month/CalendarMonthContext.js";

interface HeadingProps {
  year: "numeric" | "2-digit" | undefined;
  month: "numeric" | "2-digit" | "long" | "short" | "narrow" | undefined;
}

export type CalendarHeadingProps = ComponentProps<HeadingProps>;

export interface CalendarHeading extends HeadingProps {}

export class CalendarHeading extends Base<HeadingProps> {
  static props: PropDefs<HeadingProps> = {
    year: [String],
    month: [String],
  };

  constructor() {
    super();
    const { page, locale } = this.consume(CalendarContext);

    this.effect(() => {
      const { start, end } = page.value;
      const options: Partial<HeadingProps> = {};
      if (this.year) options.year = this.year;
      if (this.month) options.month = this.month;

      // when start and end are the same month, this is the same as `format`
      setText(
        this.root,
        getFormatter(options, locale.value).formatRange(
          toDate(start),
          toDate(end),
        ),
      );
    });
  }
}

CalendarHeading.define("calendar-heading");

declare global {
  interface HTMLElementTagNameMap {
    "calendar-heading": CalendarHeading;
  }
}
