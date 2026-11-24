/** @jsxImportSource test-jsx */
import { describe, it, expect } from "vitest";
import { userEvent, page } from "vitest/browser";
import {
  clickDay,
  createSpy,
  getDayButton,
  getMonth,
  getMonthHeading,
  getNextPageButton,
  getPrevPageButton,
  getSelectedDays,
  mount,
  nextFrame,
  tab,
} from "../utils/test.js";

import type { DateLike } from "../utils/date.js";
import { CalendarMonth } from "../calendar-month/calendar-month.js";
import { CalendarSelectMonth } from "../calendar-year-month/calendar-select-month.js";
import { CalendarRange } from "./calendar-range.js";

type TestProps = {
  onchange: (e: Event) => void;
  onfocusday: (e: CustomEvent<DateLike>) => any;
  onrangestart: (e: CustomEvent<DateLike>) => any;
  onrangeend: (e: CustomEvent<DateLike>) => any;
  value: string;
  min: string;
  max: string;
  today: string;
  tentative?: string;
  focusedDate?: string;
  months?: number;
  children?: Element;
};

function Fixture({ children, ...props }: Partial<TestProps>): Element {
  return (
    <CalendarRange {...props} locale="en-GB">
      {children ?? <CalendarMonth />}
    </CalendarRange>
  );
}

describe("CalendarRange", () => {
  it("is defined", async () => {
    const calendar = await mount(<Fixture />);
    expect(calendar).toBeInstanceOf(CalendarRange);
  });

  describe("mouse interaction", () => {
    it("can select a range: start -> end", async () => {
      const spy = createSpy();
      const calendar = await mount(
        <Fixture value="2020-01-01/2020-01-01" onchange={spy} />,
      );
      const month = getMonth(calendar);

      const nextMonth = getNextPageButton(calendar);

      // to april
      await nextMonth.click();
      await nextMonth.click();
      await nextMonth.click();

      await clickDay(month, "19 April");
      await clickDay(month, "22 April");

      expect(spy.count).toBe(1);
      expect(spy.last[0].target.value).toBe("2020-04-19/2020-04-22");
    });

    it("can select a range: end -> start", async () => {
      const spy = createSpy();
      const calendar = await mount(
        <Fixture value="2020-01-01/2020-01-01" onchange={spy} />,
      );
      const month = getMonth(calendar);
      const nextMonth = getNextPageButton(calendar);

      // to april
      await nextMonth.click();
      await nextMonth.click();
      await nextMonth.click();

      await clickDay(month, "22 April");
      await clickDay(month, "19 April");

      expect(spy.count).toBe(1);
      expect(spy.last[0].target.value).toBe("2020-04-19/2020-04-22");
    });
  });

  describe("keyboard interaction", () => {
    it("can select a range: start -> end", async () => {
      const spy = createSpy();
      await mount(<Fixture value="2020-01-01/2020-01-01" onchange={spy} />);

      // tab to next page
      await tab();
      await tab();

      // set month to april
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard("{Enter}");

      // tab to grid
      await tab();

      // select 19th of month
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{Enter}");

      // select 22nd of month
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{ArrowRight}");
      await userEvent.keyboard("{Enter}");

      expect(spy.count).toBe(1);
      expect(spy.last[0].target.value).toBe("2020-04-19/2020-04-22");
    });

    it("can select a range: end -> start", async () => {
      const spy = createSpy();
      await mount(<Fixture value="2020-01-01/2020-01-01" onchange={spy} />);

      // tab to next page
      await tab();
      await tab();

      // set month to april
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard("{Enter}");
      await userEvent.keyboard("{Enter}");

      // tab to grid
      await tab();

      // select 22nd of month
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{ArrowDown}");
      await userEvent.keyboard("{Enter}");

      // select 19th of month
      await userEvent.keyboard("{ArrowLeft}");
      await userEvent.keyboard("{ArrowLeft}");
      await userEvent.keyboard("{ArrowLeft}");
      await userEvent.keyboard("{Enter}");

      expect(spy.count).toBe(1);
      expect(spy.last[0].target.value).toBe("2020-04-19/2020-04-22");
    });
  });

  describe("events", () => {
    it("raises a focusday event", async () => {
      const spy = createSpy<(e: CustomEvent<DateLike>) => void>();
      const calendar = await mount(
        <Fixture value="2022-01-01/2022-01-01" onfocusday={spy} />,
      );

      // click next button
      await getNextPageButton(calendar).click();

      expect(spy.count).toBe(1);
      expect(spy.last[0].detail).toEqual({ year: 2022, month: 2, day: 1 });
    });

    it("raises a change event", async () => {
      const spy = createSpy<(e: Event) => void>();
      const calendar = await mount(
        <Fixture value="2022-01-01/2022-01-01" onchange={spy} />,
      );

      const month = getMonth(calendar);
      await getPrevPageButton(calendar).click();

      await clickDay(month, "31 December");
      await clickDay(month, "30 December");

      expect(spy.count).toBe(1);
      const target = spy.last[0].target as InstanceType<typeof CalendarRange>;
      expect(target.value).toBe("2021-12-30/2021-12-31");
    });

    it("raises rangestart and rangeend events", async () => {
      const startSpy = createSpy<(e: CustomEvent<DateLike>) => void>();
      const endSpy = createSpy<(e: CustomEvent<DateLike>) => void>();

      const calendar = await mount(
        <Fixture
          value="2022-01-01/2022-01-01"
          onrangestart={startSpy}
          onrangeend={endSpy}
        />,
      );

      const month = getMonth(calendar);
      await getPrevPageButton(calendar).click();

      await clickDay(month, "31 December");
      expect(startSpy.count).toBe(1);
      expect(startSpy.last[0].detail).toEqual({
        year: 2021,
        month: 12,
        day: 31,
      });
      expect(endSpy.called).toBe(false);

      await clickDay(month, "30 December");
      expect(startSpy.count).toBe(1);
      expect(endSpy.count).toBe(1);
      expect(endSpy.last[0].detail).toEqual({ year: 2021, month: 12, day: 30 });
    });
  });

  describe("focused date", () => {
    it("defaults to the first date in the range if not set", async () => {
      const calendar = await mount(<Fixture value="2020-01-05/2020-01-10" />);
      const month = getMonth(calendar);

      const day = getDayButton(month, "5 January");
      await expect
        .element(page.elementLocator(day))
        .toHaveAttribute("tabindex", "0");
    });
  });

  describe("tentative date", () => {
    it("can be set", async () => {
      const calendar = await mount(
        <Fixture focusedDate="2024-04-01" tentative="2024-04-19" />,
      );
      const month = getMonth(calendar);

      const day = getDayButton(month, "19 April");
      expect(day).toHavePart("selected");
      expect(day).toHavePart("range-start");
      expect(day).toHavePart("range-end");
    });

    it("can be cleared", async () => {
      const calendar = await mount<InstanceType<typeof CalendarRange>>(
        <Fixture focusedDate="2024-04-01" />,
      );
      const month = getMonth(calendar);

      await clickDay(month, "19 April");
      expect(calendar.tentative).toBe("2024-04-19");
      await userEvent.keyboard("{ArrowRight}");

      const before = getSelectedDays(month);

      expect(before[0]!).toHavePart("selected");
      expect(before[0]!).toHavePart("range-start");
      expect(before[1]!).toHavePart("selected");
      expect(before[1]!).toHavePart("range-end");

      calendar.tentative = "";
      await nextFrame();

      const after = getSelectedDays(month);
      expect(after.length).toBe(0);
    });

    it("ignores a day hovered for an earlier tentative date", async () => {
      const calendar = await mount<InstanceType<typeof CalendarRange>>(
        <Fixture focusedDate="2024-04-01" />,
      );
      const month = getMonth(calendar);

      await clickDay(month, "10 April");
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      expect(getSelectedDays(month).length).toBe(3);

      // changed from outside, while 12 April is hovered
      calendar.tentative = "2024-04-20";
      await nextFrame();

      expect(getSelectedDays(month).length).toBe(1);
      expect(getDayButton(month, "20 April")).toHavePart("range-start");
      expect(getDayButton(month, "20 April")).toHavePart("range-end");

      // and cleared, then set back to the date it was hovered for
      calendar.tentative = "";
      await nextFrame();
      calendar.tentative = "2024-04-10";
      await nextFrame();

      expect(getSelectedDays(month).length).toBe(1);
      expect(getDayButton(month, "10 April")).toHavePart("range-start");
      expect(getDayButton(month, "10 April")).toHavePart("range-end");
    });

    // they're the user's own code, and may be slow
    it("doesn't call isDateDisallowed or getDayParts again as days are hovered", async () => {
      const calendar = await mount<InstanceType<typeof CalendarRange>>(
        <Fixture focusedDate="2024-04-10" tentative="2024-04-05" />,
      );
      const isDateDisallowed = createSpy(() => false);
      const getDayParts = createSpy(() => "custom");
      calendar.isDateDisallowed = isDateDisallowed;
      calendar.getDayParts = getDayParts;
      await nextFrame();

      const month = getMonth(calendar);
      const before = [isDateDisallowed.count, getDayParts.count];

      for (const label of ["12 April", "13 April"]) {
        const day = getDayButton(month, label);
        await userEvent.hover(day);
        await nextFrame();
        expect(day).toHavePart("range-end");
        expect(day).toHavePart("custom");
      }

      expect([isDateDisallowed.count, getDayParts.count]).toEqual(before);
    });

    it("stays selected when something else about its days changes", async () => {
      const calendar = await mount<InstanceType<typeof CalendarRange>>(
        <Fixture value="2024-04-05/2024-04-07" />,
      );
      const month = getMonth(calendar);
      calendar.today = "2024-04-06";
      calendar.getDayParts = () => "custom";
      await nextFrame();

      const day = getDayButton(month, "6 April");
      expect(getSelectedDays(month).length).toBe(3);
      expect(day).toHavePart("range-inner");
      expect(day).toHavePart("today");
      expect(day).toHavePart("custom");
    });

    it("stays within max when navigating past it with the keyboard", async () => {
      const calendar = await mount(
        <Fixture
          focusedDate="2024-04-10"
          tentative="2024-04-05"
          max="2024-04-10"
        />,
      );
      const month = getMonth(calendar);

      getDayButton(month, "10 April").focus();
      await userEvent.keyboard("{ArrowRight}");
      await nextFrame();

      expect(getSelectedDays(month).length).toBe(6);
      expect(getDayButton(month, "10 April")).toHavePart("range-end");
      expect(getDayButton(month, "11 April")).not.toHavePart("range-end");
    });

    it("stays within max when choosing a month past it", async () => {
      const calendar = await mount(
        <Fixture
          focusedDate="2024-04-20"
          tentative="2024-05-05"
          max="2024-05-10"
        >
          <div>
            <CalendarSelectMonth />
            <CalendarMonth />
          </div>
        </Fixture>,
      );
      const select = calendar
        .querySelector("calendar-select-month")!
        .shadowRoot!.querySelector("select")!;

      // a different day will end up under the pointer, if it was left over one
      await userEvent.unhover(calendar);

      // 20 May is after max
      await userEvent.selectOptions(select, "5");
      await nextFrame();

      const month = getMonth(calendar);
      expect(getSelectedDays(month).length).toBe(6);
      expect(getDayButton(month, "10 May")).toHavePart("range-end");
    });
  });

  describe("grid", () => {
    it("allows arbitrary DOM structure", async () => {
      const calendar = await mount(
        <Fixture value="2020-01-05/2020-01-07">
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
      const fifth = getDayButton(month, "5 January");
      const sixth = getDayButton(month, "6 January");
      const seventh = getDayButton(month, "7 January");

      expect(getMonthHeading(month)).toEqual("January");
      await expect
        .element(page.elementLocator(fifth))
        .toHaveAttribute("aria-pressed", "true");
      await expect
        .element(page.elementLocator(sixth))
        .toHaveAttribute("aria-pressed", "true");
      await expect
        .element(page.elementLocator(seventh))
        .toHaveAttribute("aria-pressed", "true");
    });
  });
});
