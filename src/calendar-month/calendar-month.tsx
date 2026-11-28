import {
  Base,
  css,
  setAttr,
  setText,
  template,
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
import { CalendarContext, type DayEvents } from "../calendar-base/calendar-context.js";
import reset from "../utils/reset.css?inline";
import styles from "./calendar-month.css?inline";

interface MonthProps {
  /** In a multi-month view, controls which month is shown relative to the start of the view */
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

export interface CalendarMonth extends MonthProps {}

/**
 * A grid of the days in a month, for use within a calendar
 *
 * @slot heading - Replaces the default month heading. Accepts a `<calendar-heading>` or custom content
 * @slot weeknumber - If week numbers are shown, this slot holds the heading for the column. Defaults to "#"
 *
 * @csspart heading - The heading that labels the month
 * @csspart table - The `<table>` element
 * @csspart tr - Any row within the table
 * @csspart head - The table's header row
 * @csspart week - The table's body rows
 * @csspart th - The table's header cells
 * @csspart td - The table's body cells
 * @csspart col-weeknumber - The `<col>` for the week number
 * @csspart col-1 - The `<col>` for the first day of the week
 * @csspart col-2 - The `<col>` for the second day of the week
 * @csspart col-3 - The `<col>` for the third day of the week
 * @csspart col-4 - The `<col>` for the fourth day of the week
 * @csspart col-5 - The `<col>` for the fifth day of the week
 * @csspart col-6 - The `<col>` for the sixth day of the week
 * @csspart col-7 - The `<col>` for the seventh day of the week
 * @csspart weekday - The `<th>` for each day of the week
 * @csspart weeknumber - The `<th>` for the week number, and the heading of that column
 * @csspart button - Any button used in the component
 * @csspart day - The buttons and headings corresponding to each day in the grid
 * @csspart day-1 - The buttons and headings corresponding to Monday
 * @csspart day-2 - The buttons and headings corresponding to Tuesday
 * @csspart day-3 - The buttons and headings corresponding to Wednesday
 * @csspart day-4 - The buttons and headings corresponding to Thursday
 * @csspart day-5 - The buttons and headings corresponding to Friday
 * @csspart day-6 - The buttons and headings corresponding to Saturday
 * @csspart day-7 - The buttons and headings corresponding to Sunday
 * @csspart selected - Any days which are selected
 * @csspart today - Today's day
 * @csspart disallowed - Any day that has been disallowed via `isDateDisallowed`
 * @csspart outside - Any days which are outside the current month
 * @csspart range-start - The day at the start of a date range
 * @csspart range-end - The day at the end of a date range
 * @csspart range-inner - Any days between the start and end of a date range
 *
 * @cssprop --color-accent - The accent color used throughout
 * @cssprop --color-text-on-accent - The color used on `--color-accent`
 */
export class CalendarMonth extends Base<MonthProps, {}, DayEvents> {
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

    const yearMonth = computed(() =>
      ctx.page.value.start.add({ months: this.offset }),
    );

    // the dates of each button
    const dates = computed(() =>
      getViewOfMonth(yearMonth.value, ctx.firstDayOfWeek.value).flat(),
    );

    // what is known about each day, other than whether it's selected or focused.
    // those can change often, whereas this calls the user's functions, which may
    // be slow. days which are not shown are left undefined
    const days = computed(() => {
      const today = ctx.today.value ?? getToday();
      const isDateDisallowed = ctx.isDateDisallowed.value;
      const getDayParts = ctx.getDayParts.value;

      return dates.value.map((date) => {
        const isInMonth = yearMonth.value.equals(date);

        // days outside of month are only shown if `showOutsideDays` is true
        if (!isInMonth && !ctx.showOutsideDays.value) return;

        const asDate = toDate(date);
        const isToday = date.equals(today);
        const isDisallowed = isDateDisallowed?.(asDate);

        return {
          date,
          isInMonth,
          isToday,
          isDisallowed,
          parts: [
            "button day",
            dayPart(asDate.getUTCDay()),
            !isInMonth && "outside",
            isDisallowed && "disallowed",
            isToday && "today",
            getDayParts?.(asDate),
          ],
        };
      });
    });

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

    // weeks
    this.effect(() => {
      const getWeekNumber = ctx.getWeekNumber.value;

      weeks.forEach((week, i) => {
        const date = dates.value[i * 7];
        toggle(tbody, week, date);
        if (date) setText(weekNumbers[i]!, getWeekNumber(toDate(date)));
      });
    });

    // days
    this.effect(() => {
      buttons.forEach((button, i) => {
        const day = days.value[i];
        toggle(cells[i]!, button, day);
        if (!day) return;

        const { date, isDisallowed, isToday } = day;
        setAttr(button, "aria-disabled", isDisallowed ? "true" : null);
        setAttr(button, "aria-current", isToday ? "date" : null);
        setAttr(button, "aria-label", dayFormatter.value.format(toDate(date)));
        setText(button, date.day);
        button.disabled = !inRange(date, ctx.min.value, ctx.max.value);
      });
    });

    // selected days. each type of calendar could provide what is selected, so
    // that we needn't know about types, but for now it's simpler to keep it here
    this.effect(() => {
      const selected = ctx.value.value;
      const [start, end] = selected;
      const isRange = ctx.type.value === "range";

      buttons.forEach((button, i) => {
        const day = days.value[i];
        if (!day) return;

        const { date, isInMonth, parts } = day;
        const isRangeStart = isRange && start?.equals(date);
        const isRangeEnd = isRange && end?.equals(date);
        let isSelected: boolean | undefined;

        if (isRange) {
          isSelected = start && end && inRange(date, start, end);
        } else if (ctx.type.value === "multi" || start) {
          isSelected = selected.some((d) => d.equals(date));
        }

        setAttr(
          button,
          "part",
          [
            ...parts,
            // we don't want outside days to ever be shown as selected
            isInMonth && isSelected && "selected",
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
        // note: this is intentionally absent for an in-month day when nothing is selected
        setAttr(button, "aria-pressed", isInMonth && isSelected);
      });
    });

    // the day which can be focused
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

    const getDay = (e: Event) =>
      days.value[buttons.indexOf((e.target as Element).closest("button")!)];

    // the calendar keeps it within min and max
    const focusDay = (date: PlainDate) => this.emit("focusday", date, true);

    tbody.addEventListener("click", (e) => {
      const day = getDay(e);

      if (day) {
        if (!day.isDisallowed) {
          this.emit("selectday", day.date, true);
        }
        focusDay(day.date);
      }
    });

    tbody.addEventListener("mouseover", (e) => {
      const day = getDay(e);
      const { min, max } = ctx;

      if (
        day &&
        !day.isDisallowed &&
        inRange(day.date, min.value, max.value)
      ) {
        this.emit("hoverday", day.date, true);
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

  /** Focuses the currently focused day */
  focus(options?: FocusOptions) {
    this.#table
      .querySelector<HTMLElement>("button[tabindex='0']")
      ?.focus(options);
  }
}

CalendarMonth.define("calendar-month");

declare global {
  interface HTMLElementTagNameMap {
    "calendar-month": CalendarMonth;
  }
}
