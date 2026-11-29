import {
  Base,
  css,
  setAttr,
  setText,
  template,
  type ComponentProps,
  type PropDefs,
} from "../utils/base.js";
import { computed } from "../utils/signals.js";
import {
  clamp,
  endOfWeek,
  getDayNames,
  getFormatter,
  getToday,
  getViewOfMonth,
  startOfWeek,
  toDate,
} from "../utils/date.js";
import type { PlainDate } from "../utils/temporal.js";
import "../calendar-heading/calendar-heading.js";
import { CalendarContext } from "./CalendarMonthContext.js";
import reset from "../utils/reset.css?inline";
import styles from "./calendar-month.css?inline";

interface MonthProps {
  offset: number;
}

const inRange = (date: PlainDate, min?: PlainDate, max?: PlainDate) =>
  clamp(date, min, max) === date;

const day = (
  <td part="td">
    <button class="num" />
  </td>
);

const week = (
  <tr part="tr week">
    <th class="num" part="th weeknumber" scope="row" />
    {day.repeat(7)}
  </tr>
);

const weekday = (
  <th scope="col">
    <span class="vh" />
    <span aria-hidden="true" />
  </th>
);

// sunday is 7 in ISO numbering. 0 is still given until v1, for compatibility
const dayPart = (day: number) => (day ? `day-${day}` : "day-0 day-7");

/**
 * Connects or disconnects a node that was rendered up front
 */
function toggle(
  parent: Element,
  node: Element,
  show: unknown,
  first?: boolean,
) {
  if (!show) {
    node.remove();
  } else if (!node.parentNode) {
    first ? parent.prepend(node) : parent.append(node);
  }
}

export type CalendarMonthProps = ComponentProps<
  MonthProps & {
    onSelectDay: (event: CustomEvent<string>) => any;
    onFocusDay: (event: CustomEvent<string>) => any;
    onHoverDay: (event: CustomEvent<string>) => any;
  }
>;

export interface CalendarMonth extends MonthProps {}

export class CalendarMonth extends Base<MonthProps> {
  static props: PropDefs<MonthProps> = {
    offset: [Number, 0],
  };

  // everything that could be shown is rendered once, up front.
  // what is not needed (e.g. a sixth week) is taken out of the tree until it is.
  static template = template(
    <>
      <calendar-heading month="long" id="h" class="vh" />

      <slot name="heading" part="heading">
        <calendar-heading month="long" aria-hidden="true" />
      </slot>

      <table aria-labelledby="h" part="table">
        <colgroup>
          <col part="col-weeknumber" />
          <col part="col-1" />
          <col part="col-2" />
          <col part="col-3" />
          <col part="col-4" />
          <col part="col-5" />
          <col part="col-6" />
          <col part="col-7" />
        </colgroup>
        <thead>
          <tr part="tr head">
            <th part="th weeknumber">
              <slot name="weeknumber">
                <span class="vh">Week</span>
                <span aria-hidden="true">#</span>
              </slot>
            </th>
            {weekday.repeat(7)}
          </tr>
        </thead>
        <tbody>{week.repeat(6)}</tbody>
      </table>
    </>,
  );

  static styles = css(reset, styles);

  #table = this.query<HTMLTableElement>("table");

  constructor() {
    super();
    const ctx = this.consume(CalendarContext);
    const tbody = this.#table.tBodies[0]!;
    const weeks = [...tbody.rows];
    const weekNumbers = weeks.map((week) => week.cells[0]!);
    const buttons = [...tbody.querySelectorAll("button")];
    const cells = buttons.map((button) => button.parentElement!);
    const weekdays = this.#table.querySelectorAll("th[scope=col]");
    // every cell in the week number column, paired with its parent
    const weekNumberColumn = [
      ...this.#table.querySelectorAll("[part*=weeknumber]"),
    ].map((cell) => [cell.parentElement!, cell] as const);

    // the date each button currently represents

    const yearMonth = computed(() =>
      ctx.page.value.start.add({ months: this.offset }),
    );

    const view = computed(() =>
      getViewOfMonth(yearMonth.value, ctx.firstDayOfWeek.value),
    );

    const dayFormatter = computed(() =>
      getFormatter({ month: "long", day: "numeric" }, ctx.locale.value),
    );

    // headings within the month describe it, rather than the calendar
    this.provide(CalendarContext, {
      ...ctx,
      page: computed(() => ({ start: yearMonth.value, end: yearMonth.value })),
    });

    // week number column
    this.effect(() => {
      for (const [parent, cell] of weekNumberColumn) {
        toggle(parent, cell, ctx.showWeekNumbers.value, true);
      }
    });

    // days of the week
    this.effect(() => {
      const { firstDayOfWeek, formatWeekday, locale } = ctx;
      const first = firstDayOfWeek.value;
      const long = getDayNames("long", first, locale.value);
      const visible = getDayNames(formatWeekday.value, first, locale.value);

      weekdays.forEach((th, i) => {
        setAttr(th, "part", `th weekday day ${dayPart((i + first) % 7)}`);
        setText(th.children[0]!, long[i]!);
        setText(th.children[1]!, visible[i]!);
      });
    });

    // the dates of each button
    const dates = computed(() => view.value.flat());

    // weeks and days
    this.effect(() => {
      const min = ctx.min.value;
      const max = ctx.max.value;
      const today = ctx.today.value ?? getToday();
      const isDateDisallowed = ctx.isDateDisallowed.value;
      const getDayParts = ctx.getDayParts.value;
      const getWeekNumber = ctx.getWeekNumber.value;
      const showOutsideDays = ctx.showOutsideDays.value;
      const [start, end] = ctx.value.value;
      const isRange = ctx.type.value === "range";
      const days = dates.value;

      weeks.forEach((week, i) => {
        const date = days[i * 7];
        toggle(tbody, week, date);
        if (date) setText(weekNumbers[i]!, getWeekNumber(toDate(date)));
      });

      buttons.forEach((button, i) => {
        const date = days[i];
        const isInMonth = !!date && yearMonth.value.equals(date);

        // days outside of month are only shown if `showOutsideDays` is true
        const isShown = date && (isInMonth || showOutsideDays);
        toggle(cells[i]!, button, isShown);
        if (!isShown) return;

        const isToday = date.equals(today);
        const asDate = toDate(date);
        const isDisallowed = isDateDisallowed?.(asDate);

        const isRangeStart = isRange && start?.equals(date);
        const isRangeEnd = isRange && end?.equals(date);
        let isSelected: boolean | undefined;

        if (isRange) {
          isSelected = start && end && inRange(date, start, end);
        } else if (ctx.type.value === "multi" || start) {
          isSelected = ctx.value.value.some((d) => d.equals(date));
        }

        setAttr(
          button,
          "part",
          [
            "button day",
            dayPart(asDate.getUTCDay()),
            // we don't want outside days to ever be shown as selected
            isInMonth ? isSelected && "selected" : "outside",
            isDisallowed && "disallowed",
            isToday && "today",
            getDayParts?.(asDate),
            isRangeStart && "range-start",
            isRangeEnd && "range-end",
            isRange &&
              isSelected &&
              !isRangeStart &&
              !isRangeEnd &&
              "range-inner",
          ]
            .filter(Boolean)
            .join(" "),
        );
        setAttr(button, "aria-disabled", isDisallowed ? "true" : null);
        // note: this is intentionally absent for an in-month day when nothing is selected
        setAttr(button, "aria-pressed", isInMonth && isSelected);
        setAttr(button, "aria-current", isToday ? "date" : null);
        setAttr(button, "aria-label", dayFormatter.value.format(asDate));
        setText(button, date.day);
        button.disabled = !inRange(date, min, max);
      });
    });

    // the day which can be focused. this is kept apart from the days above,
    // as it changes with every arrow key, and they call the user's functions
    this.effect(() => {
      const focused = ctx.focusedDate.value;
      // only if it's in this month, rather than an outside day
      const index = yearMonth.value.equals(focused)
        ? dates.value.findIndex((date) => date.equals(focused))
        : -1;

      buttons.forEach((button, i) =>
        setAttr(button, "tabindex", i === index ? 0 : -1),
      );
    });

    //
    // events are delegated, since the buttons are static
    //

    const getDate = (e: Event) =>
      dates.value[buttons.indexOf((e.target as Element).closest("button")!)];

    const isDisallowed = (date: PlainDate) =>
      ctx.isDateDisallowed.value?.(toDate(date));

    // the calendar keeps it within min and max
    const focusDay = (date: PlainDate) => this.emit("focusday", date, true);

    tbody.addEventListener("click", (e) => {
      const date = getDate(e);

      if (date) {
        if (!isDisallowed(date)) {
          this.emit("selectday", date, true);
        }
        focusDay(date);
      }
    });

    tbody.addEventListener("mouseover", (e) => {
      const date = getDate(e);
      const { min, max } = ctx;

      if (date && !isDisallowed(date) && inRange(date, min.value, max.value)) {
        this.emit("hoverday", date, true);
      }
    });

    tbody.addEventListener("keydown", (e) => {
      const focusedDate = ctx.focusedDate.value;
      const firstDayOfWeek = ctx.firstDayOfWeek.value;
      const direction = (e.target as Element).matches(":dir(ltr)") ? 1 : -1;
      let date: PlainDate;

      switch (e.key) {
        case "ArrowRight":
          date = focusedDate.add({ days: direction });
          break;
        case "ArrowLeft":
          date = focusedDate.add({ days: -direction });
          break;
        case "ArrowDown":
          date = focusedDate.add({ days: 7 });
          break;
        case "ArrowUp":
          date = focusedDate.add({ days: -7 });
          break;
        case "PageUp":
          date = focusedDate.add(e.shiftKey ? { years: -1 } : { months: -1 });
          break;
        case "PageDown":
          date = focusedDate.add(e.shiftKey ? { years: 1 } : { months: 1 });
          break;
        case "Home":
          date = startOfWeek(focusedDate, firstDayOfWeek);
          break;
        case "End":
          date = endOfWeek(focusedDate, firstDayOfWeek);
          break;
        default:
          return;
      }

      focusDay(date);
      e.preventDefault();
    });
  }

  focus() {
    this.#table.querySelector<HTMLElement>("button[tabindex='0']")?.focus();
  }
}

CalendarMonth.define("calendar-month");

declare global {
  interface HTMLElementTagNameMap {
    "calendar-month": CalendarMonth;
  }
}
