import type { ComponentProps, PropDefs } from "../utils/base.js";
import { computed, signal } from "../utils/signals.js";
import { parseDate, toDate } from "../utils/date.js";
import { PlainDate } from "../utils/temporal.js";
import {
  CalendarBase,
  type CalendarElementProps,
  type CalendarProps,
} from "../calendar-base/calendar-base.js";

interface RangeProps extends CalendarProps {
  tentative: string;
}

const sort = (a: PlainDate, b: PlainDate): [PlainDate, PlainDate] =>
  PlainDate.compare(a, b) < 0 ? [a, b] : [b, a];

export type CalendarRangeProps = ComponentProps<
  CalendarElementProps &
    Pick<RangeProps, "tentative"> & {
      onRangeStart: (event: CustomEvent<Date>) => any;
      onRangeEnd: (event: CustomEvent<Date>) => any;
    }
>;

export interface CalendarRange extends RangeProps {}

export class CalendarRange extends CalendarBase<RangeProps> {
  static props: PropDefs<RangeProps> = {
    ...CalendarBase.props,
    tentative: [String, ""],
  };

  #tentative = computed(() => parseDate(this.tentative));

  // where the range being selected currently ends
  #end = signal<PlainDate | undefined>(undefined);

  protected parse(value: string) {
    const [start, end] = value.split("/").map(parseDate);
    return start && end ? [start, end] : [];
  }

  // only ever called lazily, by which time the fields above exist
  protected getSelected() {
    const tentative = this.#tentative.value;
    if (!tentative) return this.parsed.value;

    return sort(tentative, this.#end.value ?? tentative);
  }

  constructor() {
    super("range");

    // an end only applies to the tentative date it was chosen for
    this.effect(() => {
      this.tentative;
      this.#end.value = undefined;
    });
  }

  protected onMove(date: PlainDate) {
    this.#end.value = date;
  }

  protected onSelect(date: PlainDate) {
    const tentative = this.#tentative.value;

    if (!tentative) {
      this.tentative = date.toString();
      this.emit("rangestart", toDate(date));
    } else {
      this.value = sort(tentative, date).join("/");
      this.tentative = "";
      this.emit("rangeend", toDate(date));
      this.emit("change", undefined, true);
    }
  }
}

CalendarRange.define("calendar-range");

declare global {
  interface HTMLElementTagNameMap {
    "calendar-range": CalendarRange;
  }
}
