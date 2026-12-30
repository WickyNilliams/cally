import type { PropDefs } from "../utils/base.js";
import { computed, signal } from "../utils/signals.js";
import { parseDate, toDate } from "../utils/date.js";
import { PlainDate } from "../utils/temporal.js";
import {
  CalendarBase,
  type CalendarProps,
} from "../calendar-base/calendar-base.js";

interface RangeProps extends CalendarProps {
  tentative: string;
}

const sort = (a: PlainDate, b: PlainDate): [PlainDate, PlainDate] =>
  PlainDate.compare(a, b) < 0 ? [a, b] : [b, a];

export interface CalendarRange extends RangeProps {}

export class CalendarRange extends CalendarBase<RangeProps> {
  static props: PropDefs<RangeProps> = {
    ...CalendarBase.props,
    tentative: [String, ""],
  };

  #tentative = computed(() => parseDate(this.tentative));

  // where the range being selected currently ends, along with the tentative date
  // it starts from. a new tentative date is a new object, so any earlier end is
  // ignored
  #end = signal<[tentative: PlainDate, end: PlainDate] | undefined>(
    undefined,
  );

  protected parse(value: string) {
    const [start, end] = value.split("/").map(parseDate);
    return start && end ? [start, end] : [];
  }

  // only ever called lazily, by which time the fields above exist
  protected getSelected() {
    const tentative = this.#tentative.value;
    if (!tentative) return this.parsed.value;

    const [start, end] = this.#end.value ?? [];
    return sort(tentative, start === tentative ? end! : tentative);
  }

  constructor() {
    super("range");
  }

  protected onMove(date: PlainDate) {
    const tentative = this.#tentative.value;

    // the range being selected now ends here
    if (tentative) {
      this.#end.value = [tentative, date];
    }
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
