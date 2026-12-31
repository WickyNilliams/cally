/** @jsxImportSource test-jsx */
import { describe, it, expect } from "vitest";
import { userEvent, page } from "vitest/browser";
import {
  clickDay,
  createSpy,
  getDayButton,
  getMonthHeading,
  getMonth,
  getMonths,
  getNextPageButton,
  getPrevPageButton,
  mount,
  getCalendarHeading,
  tab,
  type MonthInstance,
  sendShiftPress,
  getCalendarVisibleHeading,
} from "../utils/test.js";
import { CalendarMonth } from "../calendar-month/calendar-month.js";
import type { Pagination } from "../calendar-base/calendar-base.js";
import { CalendarDate } from "./calendar-date.js";
import { PlainDate, PlainYearMonth } from "../utils/temporal.js";
import {
  getToday,
  toDate,
  type DateLike,
  type DaysOfWeek,
} from "../utils/date.js";

async function nextFrame() {
  return new Promise((resolve) =>
    requestAnimationFrame(() => resolve(undefined)),
  );
}

type TestProps = {
  onchange: (e: Event) => void;
  onfocusday: (e: CustomEvent<DateLike>) => void;
  onpagechange: (e: CustomEvent<{ start: DateLike; end: DateLike }>) => void;
  value: string;
  min: string;
  max: string;
  today: string;
  children: Element | Element[];
  showOutsideDays: boolean;
  months: number;
  locale: string;
  focusedDate: string;
  pageBy: Pagination;
  firstDayOfWeek: DaysOfWeek;
};

function Fixture({ children, ...props }: Partial<TestProps>): Element {
  return (
    <CalendarDate locale="en-GB" {...props}>
      {children ?? <CalendarMonth />}
    </CalendarDate>
  );
}

describe("CalendarDate", () => {
  it("is defined", async () => {
    const calendar = await mount(<Fixture />);
    expect(calendar).toBeInstanceOf(CalendarDate);
  });

  describe("a11y", () => {
    describe("controls", () => {
      it("has a label for next page button", async () => {
        const calendar = await mount(<Fixture />);
        await expect
          .element(getNextPageButton(calendar))
          .toHaveTextContent("Next");
      });

      it("has a label for previous page button", async () => {
        const calendar = await mount(<Fixture />);
        await expect
          .element(getPrevPageButton(calendar))
          .toHaveTextContent("Previous");
      });
    });

    it("has a label for the group", async () => {
      const calendar = await mount(<Fixture value="2020-01-01" />);
      const group = calendar.shadowRoot!.querySelector("[role='group']");
      expect(group!.hasAttribute("aria-labelledby")).toBe(true);

      const yearMonth = toDate(new PlainYearMonth(2020, 1));
      const formatter = new Intl.DateTimeFormat("en-GB", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });

      const heading = getCalendarHeading(calendar);
      expect(heading).toEqual(formatter.format(yearMonth));
    });

    it("correctly labels a range of months", async () => {
      const calendar = await mount(
        <Fixture months={2} value="2023-12-01">
          <CalendarMonth />
          <CalendarMonth offset={1} />
        </Fixture>,
      );

      const start = new PlainYearMonth(2023, 12);
      const end = new PlainYearMonth(2024, 1);
      const formatter = new Intl.DateTimeFormat("en-GB", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });

      expect(getCalendarHeading(calendar)).toEqual(
        formatter.formatRange(toDate(start), toDate(end)),
      );
    });
  });

  describe("mouse interaction", () => {
    it("can select a date in the future", async () => {
      const spy = createSpy();
      const calendar = await mount(
        <Fixture value="2020-01-01" onchange={spy} />,
      );
      const month = getMonth(calendar);
      const nextMonth = getNextPageButton(calendar);

      await nextMonth.click();
      await nextMonth.click();
      await nextMonth.click();
      await clickDay(month, "19 April");

      expect(spy.count).toBe(1);
      expect(calendar.value).toBe("2020-04-19");
    });

    it("can select a date in the past", async () => {
      const spy = createSpy();
      const calendar = await mount(
        <Fixture value="2020-01-01" onchange={spy} />,
      );
      const month = getMonth(calendar);

      await getPrevPageButton(calendar).click();
      await getPrevPageButton(calendar).click();
      await clickDay(month, "19 November");

      expect(spy.count).toBe(1);
      expect(calendar.value).toBe("2019-11-19");
    });
  });

  // as it does for native inputs. svelte 5 relies on this, for example
  it("dispatches change events that bubble", async () => {
    const spy = createSpy<(e: Event) => void>();
    const calendar = await mount(<Fixture value="2020-01-01" />);
    calendar.parentElement!.addEventListener("change", spy);

    await clickDay(getMonth(calendar), "19 January");

    expect(spy.count).toBe(1);
    expect(spy.last[0].target).toBe(calendar);
  });

  describe("keyboard interaction", () => {
    it("can select a date in the future", async () => {
      const spy = createSpy();
      await mount(<Fixture value="2020-01-01" onchange={spy} />);

      // tab to next page
      await tab();
      await tab();

      // set month to april
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard("{Enter}");

      // tab to grid
      await tab();

      // tab to grid, select 19th of month
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{Enter}");

      expect(spy.count).toBe(1);
      expect(spy.last[0].target.value).toBe("2020-04-19");
    });

    it("can select a date in the past", async () => {
      const spy = createSpy();
      await mount(<Fixture value="2019-05-01" onchange={spy} />);

      await tab();

      // set month to April
      await userEvent.keyboard("{Enter}");

      // tab to grid
      await tab();
      await tab();

      // select date 19th of month
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{Enter}");

      expect(spy.count).toBe(1);
      expect(spy.last[0].target.value).toBe("2019-04-19");
    });

    it("supports navigating to disabled dates", async () => {
      const spy = createSpy();
      const calendar = await mount(
        <Fixture value="2020-01-01" onchange={spy} />,
      );

      // disable weekends
      calendar.isDateDisallowed = function isWeekend({ year, month, day }) {
        return new PlainDate(year, month, day).dayOfWeek >= 6;
      };

      // tab to next page button
      await tab();
      await tab();

      // set month to april
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard("{Enter}");

      // tab to grid
      await tab();

      // navigate to 2. april thursday
      await userEvent.keyboard("{ArrowRight}");
      // navigate to 3. april friday
      await userEvent.keyboard("{ArrowRight}");
      // navigate to 4. april saturday
      await userEvent.keyboard("{ArrowRight}");

      await userEvent.keyboard("{Enter}");
      expect(spy.called).toBe(false);

      // navigate to 5. april sunday
      await userEvent.keyboard("{ArrowRight}");

      await userEvent.keyboard("{Enter}");
      expect(spy.called).toBe(false);

      // navigate to 6. april monday
      await userEvent.keyboard("{ArrowRight}");

      await userEvent.keyboard("{Enter}");

      expect(spy.count).toBe(1);
      expect(calendar.value).toBe("2020-04-06");
    });

    // they're the user's own code, and may be slow
    it("doesn't call isDateDisallowed or getDayParts again as focus moves within a month", async () => {
      const calendar = await mount<InstanceType<typeof CalendarDate>>(
        <Fixture value="2020-01-15" />,
      );
      const isDateDisallowed = createSpy(() => false);
      const getDayParts = createSpy(() => "");
      calendar.isDateDisallowed = isDateDisallowed;
      calendar.getDayParts = getDayParts;
      await nextFrame();
      expect(isDateDisallowed.called).toBe(true);
      expect(getDayParts.called).toBe(true);

      const before = [isDateDisallowed.count, getDayParts.count];

      // tab to grid
      await tab();
      await tab();
      await tab();

      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowDown}");
      await nextFrame();

      expect(calendar.focusedDate).toBe("2020-01-23");
      expect([isDateDisallowed.count, getDayParts.count]).toEqual(before);
    });
  });

  describe("page by", () => {
    describe("months", () => {
      it("can page by months", async () => {
        const calendar = await mount(
          <Fixture value="2020-01-01" months={2}>
            <CalendarMonth />
            <CalendarMonth offset={1} />
          </Fixture>,
        );
        const [first, second] = getMonths(calendar) as [
          MonthInstance,
          MonthInstance,
        ];

        await getNextPageButton(calendar).click();
        expect(getMonthHeading(first!)).toEqual("March");
        expect(getMonthHeading(second!)).toEqual("April");
      });

      it("updates page as user navigates dates", async () => {
        const calendar = await mount(
          <Fixture value="2020-01-01" months={2}>
            <CalendarMonth />
            <CalendarMonth offset={1} />
          </Fixture>,
        );
        const [first, second] = getMonths(calendar) as [
          MonthInstance,
          MonthInstance,
        ];

        // tab to grid
        await tab();
        await tab();
        await tab();

        // move to feb, within page
        await userEvent.keyboard("{PageDown}");
        expect(getMonthHeading(first)).toEqual("January");
        expect(getMonthHeading(second)).toEqual("February");

        // move to march, out of page
        await userEvent.keyboard("{PageDown}");
        expect(getMonthHeading(first)).toEqual("March");
        expect(getMonthHeading(second)).toEqual("April");

        // move to april, should be on same page
        await userEvent.keyboard("{PageDown}");
        expect(getMonthHeading(first)).toEqual("March");
        expect(getMonthHeading(second)).toEqual("April");

        // move to march, within page
        await userEvent.keyboard("{PageUp}");
        expect(getMonthHeading(first)).toEqual("March");
        expect(getMonthHeading(second)).toEqual("April");

        // move to feb, out of page
        await userEvent.keyboard("{PageUp}");
        expect(getMonthHeading(first)).toEqual("January");
        expect(getMonthHeading(second)).toEqual("February");

        // move to jan, within page
        await userEvent.keyboard("{PageUp}");
        expect(getMonthHeading(first)).toEqual("January");
        expect(getMonthHeading(second)).toEqual("February");

        // move to dec, out of page
        await userEvent.keyboard("{PageUp}");
        expect(getMonthHeading(first)).toEqual("November");
        expect(getMonthHeading(second)).toEqual("December");

        // sanity check
        expect(calendar.focusedDate).toBe("2019-12-01");

        // move one year ahead
        await sendShiftPress("PageDown");
        expect(getCalendarVisibleHeading(calendar)).toEqual("2020");
        expect(getMonthHeading(first)).toEqual("November");
        expect(getMonthHeading(second)).toEqual("December");

        // move one year back
        await sendShiftPress("PageUp");
        expect(getCalendarVisibleHeading(calendar)).toEqual("2019");
        expect(getMonthHeading(first)).toEqual("November");
        expect(getMonthHeading(second)).toEqual("December");
      });

      it("pages by number of months", async () => {
        const calendar = await mount(
          <Fixture value="2020-01-01" months={2}>
            <CalendarMonth />
            <CalendarMonth offset={1} />
          </Fixture>,
        );

        const next = getNextPageButton(calendar);
        const prev = getPrevPageButton(calendar);
        const [first, second] = getMonths(calendar) as [
          MonthInstance,
          MonthInstance,
        ];

        await next.click();
        expect(getMonthHeading(first)).toEqual("March");
        expect(getMonthHeading(second)).toEqual("April");

        await next.click();
        expect(getMonthHeading(first)).toEqual("May");
        expect(getMonthHeading(second)).toEqual("June");

        await prev.click();
        expect(getMonthHeading(first)).toEqual("March");
        expect(getMonthHeading(second)).toEqual("April");

        await prev.click();
        expect(getMonthHeading(first)).toEqual("January");
        expect(getMonthHeading(second)).toEqual("February");

        await prev.click();
        expect(getMonthHeading(first)).toEqual("November");
        expect(getMonthHeading(second)).toEqual("December");
      });

      it("handles focused date prop changing", async () => {
        const calendar = await mount(
          <Fixture value="2020-01-01" months={2}>
            <CalendarMonth />
            <CalendarMonth offset={1} />
          </Fixture>,
        );
        const [first, second] = getMonths(calendar) as [
          MonthInstance,
          MonthInstance,
        ];

        // one year ahead
        calendar.focusedDate = "2021-01-01";
        await nextFrame();
        expect(getMonthHeading(first)).toEqual("January");
        expect(getMonthHeading(second)).toEqual("February");
        expect(getCalendarVisibleHeading(calendar)).toEqual("2021");

        // one month outside of page
        calendar.focusedDate = "2021-03-01";
        await nextFrame();
        expect(getMonthHeading(first)).toEqual("March");
        expect(getMonthHeading(second)).toEqual("April");
        expect(getCalendarVisibleHeading(calendar)).toEqual("2021");

        // a few months ahead
        calendar.focusedDate = "2021-05-01";
        await nextFrame();
        expect(getMonthHeading(first)).toEqual("May");
        expect(getMonthHeading(second)).toEqual("June");
        expect(getCalendarVisibleHeading(calendar)).toEqual("2021");

        // a few months back
        calendar.focusedDate = "2020-12-01";
        await nextFrame();
        expect(getMonthHeading(first)).toEqual("November");
        expect(getMonthHeading(second)).toEqual("December");
        expect(getCalendarVisibleHeading(calendar)).toEqual("2020");
      });
    });

    describe("single", () => {
      it("updates page as user navigates dates", async () => {
        const calendar = await mount(
          <Fixture value="2020-01-01" months={2} pageBy="single">
            <CalendarMonth />
            <CalendarMonth offset={1} />
          </Fixture>,
        );

        const [first, second] = getMonths(calendar) as [
          MonthInstance,
          MonthInstance,
        ];

        // tab to grid
        await tab();
        await tab();
        await tab();

        // move to feb, within page
        await userEvent.keyboard("{PageDown}");
        expect(getMonthHeading(first)).toEqual("January");
        expect(getMonthHeading(second)).toEqual("February");

        // move to march, out of page
        await userEvent.keyboard("{PageDown}");
        expect(getMonthHeading(first)).toEqual("February");
        expect(getMonthHeading(second)).toEqual("March");

        // move to april, should be on same page
        await userEvent.keyboard("{PageDown}");
        expect(getMonthHeading(first)).toEqual("March");
        expect(getMonthHeading(second)).toEqual("April");

        // move to march, within page
        await userEvent.keyboard("{PageUp}");
        expect(getMonthHeading(first)).toEqual("March");
        expect(getMonthHeading(second)).toEqual("April");

        // move to feb, out of page
        await userEvent.keyboard("{PageUp}");
        expect(getMonthHeading(first)).toEqual("February");
        expect(getMonthHeading(second)).toEqual("March");

        // move to jan, within page
        await userEvent.keyboard("{PageUp}");
        expect(getMonthHeading(first)).toEqual("January");
        expect(getMonthHeading(second)).toEqual("February");

        // move to dec, out of page
        await userEvent.keyboard("{PageUp}");
        expect(getMonthHeading(first)).toEqual("December");
        expect(getMonthHeading(second)).toEqual("January");

        // sanity check
        expect(calendar.focusedDate).toBe("2019-12-01");

        // move one year ahead
        await sendShiftPress("PageDown");
        expect(getCalendarVisibleHeading(calendar)).toMatch(/2020/);
        expect(getCalendarVisibleHeading(calendar)).toMatch(/2021/);
        expect(getMonthHeading(first)).toEqual("December");
        expect(getMonthHeading(second)).toEqual("January");

        // move one year back
        await sendShiftPress("PageUp");
        expect(getMonthHeading(first)).toEqual("December");
        expect(getCalendarVisibleHeading(calendar)).toMatch(/2019/);
        expect(getCalendarVisibleHeading(calendar)).toMatch(/2020/);
        expect(getMonthHeading(second)).toEqual("January");
      });

      it("pages by single month", async () => {
        const calendar = await mount(
          <Fixture value="2020-01-01" months={2} pageBy="single">
            <CalendarMonth />
            <CalendarMonth offset={1} />
          </Fixture>,
        );
        const [first, second] = getMonths(calendar) as [
          MonthInstance,
          MonthInstance,
        ];

        const next = getNextPageButton(calendar);
        const prev = getPrevPageButton(calendar);

        await next.click();
        expect(getMonthHeading(first)).toEqual("February");
        expect(getMonthHeading(second)).toEqual("March");

        await next.click();
        expect(getMonthHeading(first)).toEqual("March");
        expect(getMonthHeading(second)).toEqual("April");

        await prev.click();
        expect(getMonthHeading(first)).toEqual("February");
        expect(getMonthHeading(second)).toEqual("March");

        await prev.click();
        expect(getMonthHeading(first)).toEqual("January");
        expect(getMonthHeading(second)).toEqual("February");

        await prev.click();
        expect(getMonthHeading(first)).toEqual("December");
        expect(getMonthHeading(second)).toEqual("January");
      });

      it("pages by single month with 12 months", async () => {
        const calendar = await mount(
          <Fixture value="2020-06-01" months={12} pageBy="single">
            <CalendarMonth />
            <CalendarMonth offset={1} />
            <CalendarMonth offset={2} />
            <CalendarMonth offset={3} />
            <CalendarMonth offset={4} />
            <CalendarMonth offset={5} />
            <CalendarMonth offset={6} />
            <CalendarMonth offset={7} />
            <CalendarMonth offset={8} />
            <CalendarMonth offset={9} />
            <CalendarMonth offset={10} />
            <CalendarMonth offset={11} />
          </Fixture>,
        );
        const months = getMonths(calendar);
        const first = months[0] as MonthInstance;
        const last = months[11] as MonthInstance;

        // with page-by="single", 12 months starting from June
        // should show Jun-May, not snap to Jan-Dec
        expect(getMonthHeading(first)).toEqual("June");
        expect(getMonthHeading(last)).toEqual("May");

        const next = getNextPageButton(calendar);
        const prev = getPrevPageButton(calendar);

        await next.click();
        expect(getMonthHeading(first)).toEqual("July");
        expect(getMonthHeading(last)).toEqual("June");

        await prev.click();
        expect(getMonthHeading(first)).toEqual("June");
        expect(getMonthHeading(last)).toEqual("May");

        await prev.click();
        expect(getMonthHeading(first)).toEqual("May");
        expect(getMonthHeading(last)).toEqual("April");
      });

      it("handles focused date prop changing", async () => {
        const calendar = await mount(
          <Fixture value="2020-01-01" months={2} pageBy="single">
            <CalendarMonth />
            <CalendarMonth offset={1} />
          </Fixture>,
        );
        const [first, second] = getMonths(calendar) as [
          MonthInstance,
          MonthInstance,
        ];

        // one year ahead
        calendar.focusedDate = "2021-01-01";
        await nextFrame();
        expect(getMonthHeading(first)).toEqual("January");
        expect(getMonthHeading(second)).toEqual("February");
        expect(getCalendarVisibleHeading(calendar)).toEqual("2021");

        // one month outside of page
        calendar.focusedDate = "2021-03-01";
        await nextFrame();
        expect(getMonthHeading(first)).toEqual("February");
        expect(getMonthHeading(second)).toEqual("March");
        expect(getCalendarVisibleHeading(calendar)).toEqual("2021");

        // a few months ahead
        calendar.focusedDate = "2021-05-01";
        await nextFrame();
        expect(getMonthHeading(first)).toEqual("April");
        expect(getMonthHeading(second)).toEqual("May");
        expect(getCalendarVisibleHeading(calendar)).toEqual("2021");

        // a few months back
        calendar.focusedDate = "2020-12-01";
        await nextFrame();
        expect(getMonthHeading(first)).toEqual("December");
        expect(getMonthHeading(second)).toEqual("January");
        expect(getCalendarVisibleHeading(calendar)).toMatch(/2020/);
        expect(getCalendarVisibleHeading(calendar)).toMatch(/2021/);
      });
    });
  });

  describe("events", () => {
    it("raises a focusday event", async () => {
      const spy = createSpy<(e: CustomEvent<DateLike>) => void>();
      const calendar = await mount(
        <Fixture value="2022-01-01" onfocusday={spy} />,
      );

      // click next button
      await getNextPageButton(calendar).click();

      expect(spy.count).toBe(1);
      expect(spy.last[0].detail).toEqual({ year: 2022, month: 2, day: 1 });
    });

    it("raises a change event", async () => {
      const spy = createSpy<(e: Event) => void>();
      const calendar = await mount(
        <Fixture value="2022-01-01" onchange={spy} />,
      );
      const month = getMonth(calendar);

      await getPrevPageButton(calendar).click();
      await clickDay(month, "31 December");

      expect(spy.count).toBe(1);
      const target = spy.last[0].target as InstanceType<typeof CalendarDate>;
      expect(target.value).toBe("2021-12-31");
    });

    it("does not expose the events used by months", async () => {
      const spy = createSpy<(e: Event) => void>();
      const types = ["selectday", "hoverday", "focusday"];
      const calendar = await mount(<Fixture value="2022-01-01" />);
      const host = calendar.parentElement!;
      types.forEach((type) => host.addEventListener(type, spy));

      // this hovers the day too
      await clickDay(getMonth(calendar), "12 January");

      expect((calendar as InstanceType<typeof CalendarDate>).value).toBe(
        "2022-01-12",
      );
      expect(spy.count).toBe(0);
    });

    describe("pagechange", () => {
      type PageChangeSpy = (
        e: CustomEvent<{ start: DateLike; end: DateLike }>
      ) => void;

      it("fires when clicking the next button", async () => {
        const spy = createSpy<PageChangeSpy>();
        const calendar = await mount(
          <Fixture value="2022-01-01" onpagechange={spy} />
        );

        await getNextPageButton(calendar).click();

        expect(spy.count).toBe(1);
        expect(spy.last[0].detail).toEqual({
          start: { year: 2022, month: 2, day: 1 },
          end: { year: 2022, month: 2, day: 28 },
        });
      });

      it("fires when clicking the previous button", async () => {
        const spy = createSpy<PageChangeSpy>();
        const calendar = await mount(
          <Fixture value="2022-03-15" onpagechange={spy} />
        );

        await getPrevPageButton(calendar).click();

        expect(spy.count).toBe(1);
        expect(spy.last[0].detail).toEqual({
          start: { year: 2022, month: 2, day: 1 },
          end: { year: 2022, month: 2, day: 28 },
        });
      });

      it("fires when keyboard navigation crosses the page boundary", async () => {
        const spy = createSpy<PageChangeSpy>();
        await mount(<Fixture value="2022-01-31" onpagechange={spy} />);

        // tab into grid, then arrow right to advance from Jan 31 -> Feb 1
        await tab();
        await tab();
        await tab();
        await userEvent.keyboard("{ArrowRight}");

        expect(spy.count).toBe(1);
        expect(spy.last[0].detail).toEqual({
          start: { year: 2022, month: 2, day: 1 },
          end: { year: 2022, month: 2, day: 28 },
        });
      });

      it("does not fire when navigation stays within the visible page", async () => {
        const spy = createSpy<PageChangeSpy>();
        await mount(<Fixture value="2022-01-10" onpagechange={spy} />);

        // tab into grid, then arrow right within January
        await tab();
        await tab();
        await tab();
        await userEvent.keyboard("{ArrowRight}");

        expect(spy.called).toBe(false);
      });

      it("does not fire on initial render", async () => {
        const spy = createSpy<PageChangeSpy>();
        await mount(<Fixture value="2022-01-01" onpagechange={spy} />);

        expect(spy.called).toBe(false);
      });

      it("reports the full range across multiple visible months", async () => {
        const spy = createSpy<PageChangeSpy>();
        const calendar = await mount(
          <Fixture value="2022-01-01" months={2} onpagechange={spy}>
            <CalendarMonth />
            <CalendarMonth offset={1} />
          </Fixture>
        );

        await getNextPageButton(calendar).click();

        expect(spy.count).toBe(1);
        expect(spy.last[0].detail).toEqual({
          start: { year: 2022, month: 3, day: 1 },
          end: { year: 2022, month: 4, day: 30 },
        });
      });

      it("advances by a single month when pageBy is 'single'", async () => {
        const spy = createSpy<PageChangeSpy>();
        const calendar = await mount(
          <Fixture
            value="2022-01-01"
            months={2}
            pageBy="single"
            onpagechange={spy}
          >
            <CalendarMonth />
            <CalendarMonth offset={1} />
          </Fixture>
        );

        await getNextPageButton(calendar).click();

        expect(spy.count).toBe(1);
        expect(spy.last[0].detail).toEqual({
          start: { year: 2022, month: 2, day: 1 },
          end: { year: 2022, month: 3, day: 31 },
        });
      });
    });
  });

  describe("focus management", () => {
    it("doesn't shift focus when interacting with next/prev buttons", async () => {
      const calendar = await mount(
        <Fixture value="2020-01-01">
          <CalendarMonth />
        </Fixture>,
      );

      // tab to next page, click
      await tab();
      await tab();
      await userEvent.keyboard("{Enter}");

      const nextButton =
        calendar.shadowRoot!.querySelector<HTMLButtonElement>(
          `button[part~="next"]`,
        )!;
      expect(nextButton).toBeActiveElement();
    });

    it("moves focus to the selected date when clicking outside of the month", async () => {
      const spy = createSpy();
      const calendar = await mount(
        <Fixture value="2020-01-01" onchange={spy} showOutsideDays>
          <CalendarMonth />
        </Fixture>,
      );
      const month = getMonth(calendar);

      // try clicking a day outside the range
      await clickDay(month, "1 February");

      expect(spy.count).toBe(1);
      expect(calendar.value).toBe("2020-02-01");

      // get the clicked day
      const button = getDayButton(month, "1 February");
      expect(button).toBeActiveElement();
      expect(button.tabIndex).toBe(0);
    });
  });

  describe("min/max support", () => {
    it("disables prev month button if same month and year as min", async () => {
      const calendar = await mount(
        <Fixture value="2020-04-19" min="2020-04-01" />,
      );

      const prevMonthButton = getPrevPageButton(calendar);
      await expect
        .element(prevMonthButton)
        .toHaveAttribute("aria-disabled", "true");
    });

    it("disables next month button if same month and year as max", async () => {
      const calendar = await mount(
        <Fixture value="2020-04-19" max="2020-04-30" />,
      );

      const nextMonthButton = getNextPageButton(calendar);
      await expect
        .element(nextMonthButton)
        .toHaveAttribute("aria-disabled", "true");
    });

    it("cannot move focus outside of min/max range with the keyboard", async () => {
      const focused = "2020-01-03";
      const spy = createSpy<(e: CustomEvent<DateLike>) => void>();
      const calendar = await mount(
        <Fixture
          min={focused}
          max={focused}
          focusedDate={focused}
          onfocusday={spy}
        />,
      );
      const detail = () => spy.last[0].detail;
      const expected = { year: 2020, month: 1, day: 3 };

      getDayButton(getMonth(calendar), "3 January").focus();

      await userEvent.keyboard("{ArrowLeft}");
      expect(detail()).toEqual(expected);
      expect(calendar.focusedDate).toBe(focused);

      await userEvent.keyboard("{ArrowRight}");
      expect(detail()).toEqual(expected);
      expect(calendar.focusedDate).toBe(focused);
    });
  });

  describe("multiple months", () => {
    it("supports multiple months", async () => {
      const calendar = await mount(
        <Fixture value="2020-01-01" months={2}>
          <CalendarMonth />
          <CalendarMonth offset={1} />
        </Fixture>,
      );

      const [first, second] = getMonths(calendar);
      expect(getMonthHeading(first!)).toEqual("January");
      expect(getMonthHeading(second!)).toEqual("February");
    });

    it("respects `months` when paginating", async () => {
      const calendar = await mount(
        <Fixture value="2020-01-01" months={2}>
          <CalendarMonth />
          <CalendarMonth offset={1} />
        </Fixture>,
      );

      const [first, second] = getMonths(calendar);

      await getNextPageButton(calendar).click();
      expect(getMonthHeading(first!)).toEqual("March");
      expect(getMonthHeading(second!)).toEqual("April");

      await getPrevPageButton(calendar).click();
      expect(getMonthHeading(first!)).toEqual("January");
      expect(getMonthHeading(second!)).toEqual("February");
    });
  });

  describe("focused date", () => {
    it("defaults to `value` if not set", async () => {
      const calendar = await mount(<Fixture value="2020-01-01" />);
      const day = getDayButton(getMonth(calendar), "1 January");
      await expect
        .element(page.elementLocator(day))
        .toHaveAttribute("tabindex", "0");
    });

    it("defaults to today if no value set", async () => {
      const calendar = await mount(<Fixture />);
      const todaysDate = toDate(getToday());
      const month = getMonth(calendar);

      expect(getMonthHeading(month)).toEqual(
        todaysDate.toLocaleDateString("en-GB", {
          month: "long",
          timeZone: "UTC",
        }),
      );

      const button = getDayButton(
        month,
        todaysDate.toLocaleDateString("en-GB", {
          month: "long",
          day: "numeric",
          timeZone: "UTC",
        }),
      );
      await expect
        .element(page.elementLocator(button))
        .toHaveAttribute("tabindex", "0");
    });

    it("can be changed via props", async () => {
      const calendar = await mount(
        <Fixture value="2020-01-01" focusedDate="2020-02-15" />,
      );
      const month = getMonth(calendar);

      const day = getDayButton(month, "15 February");
      await expect
        .element(page.elementLocator(day))
        .toHaveAttribute("tabindex", "0");

      calendar.focusedDate = "2020-04-15";
      await nextFrame();

      const newDay = getDayButton(month, "15 April");
      await expect
        .element(page.elementLocator(newDay))
        .toHaveAttribute("tabindex", "0");
    });

    it("updates as user navigates", async () => {
      const calendar = await mount(
        <Fixture value="2020-01-01" focusedDate="2020-02-15" />,
      );
      const month = getMonth(calendar);

      await getPrevPageButton(calendar).click();

      const day = getDayButton(month, "15 January");
      await expect
        .element(page.elementLocator(day))
        .toHaveAttribute("tabindex", "0");
      expect(calendar.focusedDate).toBe("2020-01-15");
    });
    describe("changing in the same task as the page", () => {
      // counts focusday events. were the page and focused date to keep
      // correcting each other, there would be many
      function guardAgainstLoop(calendar: HTMLElement) {
        const spy = createSpy();
        calendar.addEventListener("focusday", spy);
        return spy;
      }

      async function expectFocused(
        calendar: HTMLElement,
        focusedDate: string,
        label: string,
      ) {
        expect(
          (calendar as InstanceType<typeof CalendarDate>).focusedDate,
        ).toBe(focusedDate);
        const day = getDayButton(getMonth(calendar), label);
        await expect
          .element(page.elementLocator(day))
          .toHaveAttribute("tabindex", "0");
      }

      it("settles when next is clicked and focused date is set", async () => {
        const calendar = await mount<InstanceType<typeof CalendarDate>>(
          <Fixture focusedDate="2026-10-15" />,
        );
        const spy = guardAgainstLoop(calendar);

        calendar
          .shadowRoot!.querySelector<HTMLButtonElement>(`button[part~="next"]`)!
          .click();
        calendar.focusedDate = "2027-03-10";
        await nextFrame();

        await expectFocused(calendar, "2027-03-10", "10 March");
        expect(spy.count).toBe(1);
      });

      it("settles when a pagechange listener sets focused date", async () => {
        const calendar = await mount<InstanceType<typeof CalendarDate>>(
          <Fixture focusedDate="2026-10-15" />,
        );
        const spy = guardAgainstLoop(calendar);
        calendar.addEventListener(
          "pagechange",
          () => {
            calendar.focusedDate = "2027-03-10";
          },
          { once: true },
        );

        await getNextPageButton(calendar).click();
        await nextFrame();

        await expectFocused(calendar, "2027-03-10", "10 March");
        expect(spy.count).toBeLessThanOrEqual(1);
      });

      it("settles when the calendar is moved and focused date is set", async () => {
        const calendar = await mount<InstanceType<typeof CalendarDate>>(
          <Fixture focusedDate="2026-10-15" />,
        );
        const spy = guardAgainstLoop(calendar);
        const elsewhere = document.createElement("div");
        document.body.append(elsewhere);

        try {
          await getNextPageButton(calendar).click();
          await getNextPageButton(calendar).click();
          const before = spy.count;

          elsewhere.append(calendar);
          calendar.focusedDate = "2026-10-15";
          await nextFrame();

          await expectFocused(calendar, "2026-10-15", "15 October");
          expect(spy.count - before).toBeLessThanOrEqual(1);
        } finally {
          elsewhere.remove();
        }
      });
    });

    // see https://github.com/WickyNilliams/cally/issues/137
    describe("when the calendar is moved within the document", () => {
      // somewhere else to put the calendar, cleaned up along with the fixture
      function moveElsewhere(calendar: Element) {
        const elsewhere = document.createElement("div");
        calendar.after(elsewhere);
        elsewhere.append(calendar);
      }

      it("can be changed to another page in the same task", async () => {
        const pagechange = createSpy();
        const focusday = createSpy();
        const calendar = await mount(
          <Fixture
            focusedDate="2026-10-15"
            onpagechange={pagechange}
            onfocusday={focusday}
          />,
        );

        moveElsewhere(calendar);
        calendar.focusedDate = "2027-03-10";
        await nextFrame();

        const month = getMonth(calendar);
        expect(getCalendarHeading(calendar)).toEqual("March 2027");
        expect(getMonthHeading(month)).toEqual("March");
        expect(calendar.focusedDate).toBe("2027-03-10");
        await expect
          .element(page.elementLocator(getDayButton(month, "10 March")))
          .toHaveAttribute("tabindex", "0");

        // the page follows the focused date, and nothing more
        expect(pagechange.count).toBe(1);
        expect(focusday.called).toBe(false);
      });

      it("can be changed back after the user has paged away", async () => {
        const pagechange = createSpy();
        const focusday = createSpy();
        const calendar = await mount(<Fixture focusedDate="2026-10-15" />);

        await getNextPageButton(calendar).click();
        await getNextPageButton(calendar).click();
        expect(getCalendarHeading(calendar)).toEqual("December 2026");

        calendar.addEventListener("pagechange", pagechange);
        calendar.addEventListener("focusday", focusday);

        moveElsewhere(calendar);
        calendar.focusedDate = "2026-10-15";
        await nextFrame();

        expect(getCalendarHeading(calendar)).toEqual("October 2026");
        expect(getMonthHeading(getMonth(calendar))).toEqual("October");
        expect(calendar.focusedDate).toBe("2026-10-15");
        expect(pagechange.count).toBe(1);
        expect(focusday.called).toBe(false);
      });

      it("stays on the same page if only moved", async () => {
        const pagechange = createSpy();
        const focusday = createSpy();
        const calendar = await mount(<Fixture focusedDate="2026-10-15" />);

        await getNextPageButton(calendar).click();
        calendar.addEventListener("pagechange", pagechange);
        calendar.addEventListener("focusday", focusday);

        moveElsewhere(calendar);
        await nextFrame();

        expect(getCalendarHeading(calendar)).toEqual("November 2026");
        expect(calendar.focusedDate).toBe("2026-11-15");
        expect(pagechange.called).toBe(false);
        expect(focusday.called).toBe(false);
      });
    });
  });

  describe("week numbers", () => {
    it("can be numbered by a function of your own", async () => {
      const calendar = await mount(
        <CalendarDate locale="en-GB" value="2020-01-15" showWeekNumbers>
          <CalendarMonth />
        </CalendarDate>,
      );
      const grid = getMonth(calendar).shadowRoot!.querySelector("tbody")!;
      const weekNumbers = () =>
        [...grid.querySelectorAll("th")].map((th) => th.textContent);

      expect(weekNumbers()).toEqual(["1", "2", "3", "4", "5"]);

      calendar.getWeekNumber = (date) => date.day;
      await nextFrame();
      expect(weekNumbers()).toEqual(["30", "6", "13", "20", "27"]);

      // removing it restores the default
      calendar.getWeekNumber = undefined!;
      await nextFrame();
      expect(weekNumbers()).toEqual(["1", "2", "3", "4", "5"]);
    });
  });

  describe("localization", () => {
    it("localizes heading", async () => {
      const calendar = await mount(
        <Fixture value="2020-01-01" locale="de-DE" />,
      );

      expect(getCalendarHeading(calendar)).toEqual("Januar 2020");

      await getNextPageButton(calendar).click();
      expect(getCalendarHeading(calendar)).toEqual("Februar 2020");

      await getNextPageButton(calendar).click();
      expect(getCalendarHeading(calendar)).toEqual("März 2020");

      await getNextPageButton(calendar).click();
      expect(getCalendarHeading(calendar)).toEqual("April 2020");

      await getNextPageButton(calendar).click();
      expect(getCalendarHeading(calendar)).toEqual("Mai 2020");

      await getNextPageButton(calendar).click();
      expect(getCalendarHeading(calendar)).toEqual("Juni 2020");

      await getNextPageButton(calendar).click();
      expect(getCalendarHeading(calendar)).toEqual("Juli 2020");

      await getNextPageButton(calendar).click();
      expect(getCalendarHeading(calendar)).toEqual("August 2020");

      await getNextPageButton(calendar).click();
      expect(getCalendarHeading(calendar)).toEqual("September 2020");

      await getNextPageButton(calendar).click();
      expect(getCalendarHeading(calendar)).toEqual("Oktober 2020");

      await getNextPageButton(calendar).click();
      expect(getCalendarHeading(calendar)).toEqual("November 2020");

      await getNextPageButton(calendar).click();
      expect(getCalendarHeading(calendar)).toEqual("Dezember 2020");
    });
  });

  it("numbers sunday as 7", async () => {
    const calendar = await mount(
      <Fixture value="2020-01-15" firstDayOfWeek={7} />,
    );
    const firstHeading = getMonth(calendar).shadowRoot!.querySelector("th")!;

    expect(firstHeading).toHavePart("day-7");
    expect(firstHeading).not.toHavePart("day-0");
  });

  describe("grid", () => {
    it("allows arbitrary DOM structure", async () => {
      const calendar = await mount(
        <Fixture value="2020-01-01">
          <div>
            <div>
              <div>
                <CalendarMonth />
              </div>
            </div>
          </div>
        </Fixture>,
      );

      const month = getMonth(calendar);
      const firstJan = getDayButton(month, "1 January");

      expect(getMonthHeading(month)).toEqual("January");
      await expect
        .element(page.elementLocator(firstJan))
        .toHaveAttribute("aria-pressed", "true");
    });
  });

  describe("focus()", () => {
    it("can focus a day without scrolling to it", async () => {
      const calendar = await mount(<Fixture value="2020-01-01" />);
      calendar.style.marginBlockStart = "5000px";

      calendar.focus({ preventScroll: true });
      expect(getDayButton(getMonth(calendar), "1 January")).toBeActiveElement();
      // not all browsers scroll straight away
      await nextFrame();
      await nextFrame();
      expect(window.scrollY).toBe(0);
    });

    it("allows targeting different elements", async () => {
      const calendar = await mount(<Fixture value="2020-01-01" />);
      const day = getDayButton(getMonth(calendar), "1 January");
      const prevButton = calendar.shadowRoot!.querySelector<HTMLButtonElement>(
        `button[part~="previous"]`,
      )!;
      const nextButton =
        calendar.shadowRoot!.querySelector<HTMLButtonElement>(
          `button[part~="next"]`,
        )!;

      calendar.focus({ target: "previous" });
      expect(prevButton).toBeActiveElement(calendar.shadowRoot!);

      calendar.focus();
      expect(day).toBeActiveElement();

      calendar.focus({ target: "next" });
      expect(nextButton).toBeActiveElement();

      calendar.focus({ target: "day" });
      expect(day).toBeActiveElement();
    });
  });

  it("allows customizing day parts", async () => {
    const available = new Set(["2020-01-10", "2020-01-11", "2020-01-12"]);
    const almostGone = new Set(["2020-01-13", "2020-01-14"]);

    const calendar = await mount(<Fixture value="2020-01-01" />);
    calendar.getDayParts = function getDayParts({ year, month, day }) {
      const d = new PlainDate(year, month, day).toString();

      if (available.has(d)) return "available";
      if (almostGone.has(d)) return "almost-gone";
      return "";
    };

    await nextFrame();
    const month = getMonth(calendar);

    [
      getDayButton(month, "10 January"),
      getDayButton(month, "11 January"),
      getDayButton(month, "12 January"),
    ].forEach((day) => {
      expect(day).toHavePart("available");
    });

    [
      getDayButton(month, "13 January"),
      getDayButton(month, "14 January"),
    ].forEach((day) => {
      expect(day).toHavePart("almost-gone");
    });
  });

  // they're the user's own code, and may be slow
  it("doesn't call isDateDisallowed or getDayParts again to move focus within a month", async () => {
    const isDateDisallowed = createSpy(() => false);
    const getDayParts = createSpy(() => "");
    const calendar = await mount(<Fixture value="2020-01-15" />);
    calendar.isDateDisallowed = isDateDisallowed;
    calendar.getDayParts = getDayParts;
    await nextFrame();

    const month = getMonth(calendar);
    getDayButton(month, "15 January").focus();
    const before = [isDateDisallowed.count, getDayParts.count];

    await userEvent.keyboard("{ArrowRight}");
    await nextFrame();

    await expect
      .element(page.elementLocator(getDayButton(month, "16 January")))
      .toHaveAttribute("tabindex", "0");
    expect([isDateDisallowed.count, getDayParts.count]).toEqual(before);
  });
});
