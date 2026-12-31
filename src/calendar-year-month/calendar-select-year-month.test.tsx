/** @jsxImportSource test-jsx */
import { describe, it, expect } from "vitest";
import { userEvent, page } from "vitest/browser";
import { CalendarDate } from "../calendar-date/calendar-date";
import { CalendarMonth } from "../calendar-month/calendar-month";
import { CalendarSelectMonth } from "./calendar-select-month";
import { CalendarSelectYear } from "./calendar-select-year";
import {
  createSpy,
  getCalendarHeading,
  getNextPageButton,
  mount,
  nextFrame,
  type CalendarInstance,
} from "../utils/test";

type TestProps = {
  min: string;
  max: string;
  value: string;
  maxYears: number;
  formatMonth: "long" | "short";
  locale: string;
};

function Fixture({
  value,
  min,
  max,
  maxYears,
  formatMonth,
  locale = "en-GB",
}: Partial<TestProps>): Element {
  return (
    <CalendarDate value={value} min={min} max={max} locale={locale}>
      <CalendarSelectMonth formatMonth={formatMonth} />
      <CalendarSelectYear maxYears={maxYears} />
      <CalendarMonth />
    </CalendarDate>
  );
}

function getMonthSelect(calendar: CalendarInstance): HTMLSelectElement {
  return calendar
    .querySelector("calendar-select-month")!
    .shadowRoot!.querySelector("select")!;
}

function getYearSelect(calendar: CalendarInstance): HTMLSelectElement {
  return calendar
    .querySelector("calendar-select-year")!
    .shadowRoot!.querySelector("select")!;
}

describe("CalendarSelectMonth / CalendarSelectYear", () => {
  it("updates as the calendar changes", async () => {
    const calendar = await mount(<Fixture value="2025-12-15" />);
    const monthSelect = getMonthSelect(calendar);
    const yearSelect = getYearSelect(calendar);

    expect(monthSelect.value).toBe("12");
    expect(yearSelect.value).toBe("2025");

    const nextPage = getNextPageButton(calendar);
    await nextPage.click();

    expect(monthSelect.value).toBe("1");
    expect(yearSelect.value).toBe("2026");
  });

  it("can change the month", async () => {
    const calendar = await mount(<Fixture value="2025-12-15" />);
    const monthSelect = getMonthSelect(calendar);

    expect(monthSelect.value).toBe("12");
    expect(getCalendarHeading(calendar)).toEqual("December 2025");

    await userEvent.selectOptions(monthSelect, "11");

    expect(monthSelect.value).toBe("11");
    expect(getCalendarHeading(calendar)).toEqual("November 2025");
  });

  it("can change the year", async () => {
    const calendar = await mount(<Fixture value="2025-12-15" />);
    const yearSelect = getYearSelect(calendar);

    expect(yearSelect.value).toBe("2025");
    expect(getCalendarHeading(calendar)).toEqual("December 2025");

    await userEvent.selectOptions(yearSelect, "2026");

    expect(yearSelect.value).toBe("2026");
    expect(getCalendarHeading(calendar)).toEqual("December 2026");
  });

  it("keeps the focused date within min and max", async () => {
    const calendar = await mount(
      <Fixture value="2025-12-15" max="2026-03-01" />,
    );
    const focusday = createSpy<(e: Event) => void>();
    calendar.addEventListener("focusday", focusday);

    // 2026 can be chosen, but 15 December 2026 is after max
    await userEvent.selectOptions(getYearSelect(calendar), "2026");

    const detail = (focusday.last[0] as CustomEvent<Date>).detail;
    expect(calendar.focusedDate).toBe("2026-03-01");
    expect(detail.toISOString().slice(0, 10)).toBe("2026-03-01");
  });

  it("leaves its options alone when they stay the same", async () => {
    const calendar = await mount(<Fixture value="2025-12-15" />);
    const changes: MutationRecord[] = [];
    const observer = new MutationObserver((list) => changes.push(...list));
    [getMonthSelect(calendar), getYearSelect(calendar)].forEach((select) =>
      observer.observe(select, {
        attributes: true,
        childList: true,
        subtree: true,
      }),
    );

    calendar.focusedDate = "2025-12-16";
    await nextFrame();
    expect(changes.length).toBe(0);

    // the years are centered around the focused one
    calendar.focusedDate = "2026-12-16";
    await nextFrame();
    expect(changes.length).toBeGreaterThan(0);
    observer.disconnect();
  });

  it("handles min and max dates", async () => {
    const calendar = await mount(
      <Fixture value="2025-06-01" min="2024-06-01" max="2026-02-01" />,
    );

    const monthSelect = getMonthSelect(calendar);
    const yearSelect = getYearSelect(calendar);

    expect([...yearSelect.options].map((o) => o.label)).toEqual([
      "2024",
      "2025",
      "2026",
    ]);

    // all months will be enabled because this year is not min/max
    expect(
      [...monthSelect.options].map((o) => ({
        label: o.label,
        disabled: o.disabled,
      })),
    ).toEqual([
      { label: "January", disabled: false },
      { label: "February", disabled: false },
      { label: "March", disabled: false },
      { label: "April", disabled: false },
      { label: "May", disabled: false },
      { label: "June", disabled: false },
      { label: "July", disabled: false },
      { label: "August", disabled: false },
      { label: "September", disabled: false },
      { label: "October", disabled: false },
      { label: "November", disabled: false },
      { label: "December", disabled: false },
    ]);

    // go back to 2024, which is the min year
    await userEvent.selectOptions(yearSelect, "2024");

    // months before min will be disabled
    expect(
      [...monthSelect.options].map((o) => ({
        label: o.label,
        disabled: o.disabled,
      })),
    ).toEqual([
      { label: "January", disabled: true },
      { label: "February", disabled: true },
      { label: "March", disabled: true },
      { label: "April", disabled: true },
      { label: "May", disabled: true },
      { label: "June", disabled: false },
      { label: "July", disabled: false },
      { label: "August", disabled: false },
      { label: "September", disabled: false },
      { label: "October", disabled: false },
      { label: "November", disabled: false },
      { label: "December", disabled: false },
    ]);
  });

  it("does not disable months with valid days when min is not first of month", async () => {
    // Bug reported in #113: when min="2026-01-02", January should not be disabled
    // because days 2-31 are valid, but the old logic disabled it
    const calendar = await mount(
      <Fixture value="2026-01-15" min="2026-01-02" max="2026-03-15" />,
    );

    const monthSelect = getMonthSelect(calendar);

    // January should NOT be disabled even though min is Jan 2nd
    // because days 2-31 are still valid
    expect(
      [...monthSelect.options].map((o) => ({
        label: o.label,
        disabled: o.disabled,
      })),
    ).toEqual([
      { label: "January", disabled: false }, // Should be enabled (days 2-31 valid)
      { label: "February", disabled: false },
      { label: "March", disabled: false }, // Should be enabled (days 1-15 valid)
      { label: "April", disabled: true }, // Should be disabled (all days after max)
      { label: "May", disabled: true },
      { label: "June", disabled: true },
      { label: "July", disabled: true },
      { label: "August", disabled: true },
      { label: "September", disabled: true },
      { label: "October", disabled: true },
      { label: "November", disabled: true },
      { label: "December", disabled: true },
    ]);
  });

  it("can render month names in long format", async () => {
    const calendar = await mount(
      <Fixture value="2025-12-15" formatMonth="long" />,
    );

    const monthSelect = getMonthSelect(calendar);
    expect([...monthSelect.options].map((o) => o.label)).toEqual([
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ]);
  });

  it("can render month names in short format", async () => {
    // browsers differ on whether september is "Sep" or "Sept" in en-GB
    const calendar = await mount(
      <Fixture value="2025-12-15" formatMonth="short" locale="en-US" />,
    );

    const monthSelect = getMonthSelect(calendar);
    expect([...monthSelect.options].map((o) => o.label)).toEqual([
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ]);
  });

  it("respects maxYears prop", async () => {
    const calendar = await mount(<Fixture value="2025-12-15" maxYears={6} />);

    const yearSelect = getYearSelect(calendar);
    expect([...yearSelect.options].map((o) => o.label)).toEqual([
      "2022",
      "2023",
      "2024",
      "2025",
      "2026",
      "2027",
    ]);
  });

  it("centers years around current year when no min/max", async () => {
    const calendar = await mount(<Fixture value="2025-12-15" maxYears={10} />);

    const yearSelect = getYearSelect(calendar);
    expect([...yearSelect.options].map((o) => o.label)).toEqual([
      "2020",
      "2021",
      "2022",
      "2023",
      "2024",
      "2025",
      "2026",
      "2027",
      "2028",
      "2029",
    ]);
  });

  it("respects min/max range when smaller than maxYears", async () => {
    const calendar = await mount(
      <Fixture
        value="2025-06-01"
        min="2024-01-01"
        max="2026-12-31"
        maxYears={20}
      />,
    );

    const yearSelect = getYearSelect(calendar);
    expect([...yearSelect.options].map((o) => o.label)).toEqual([
      "2024",
      "2025",
      "2026",
    ]);
  });

  it("constrains centered range when min is set", async () => {
    const calendar = await mount(
      <Fixture value="2025-01-01" min="2023-01-01" maxYears={10} />,
    );

    const yearSelect = getYearSelect(calendar);
    // Would normally show 2020-2029, but min constrains to 2023-2029
    expect([...yearSelect.options].map((o) => o.label)).toEqual([
      "2023",
      "2024",
      "2025",
      "2026",
      "2027",
      "2028",
      "2029",
    ]);
  });

  it("constrains centered range when max is set", async () => {
    const calendar = await mount(
      <Fixture value="2025-12-31" max="2027-12-31" maxYears={10} />,
    );

    const yearSelect = getYearSelect(calendar);
    // Would normally show 2020-2029, but max constrains to 2020-2027
    expect([...yearSelect.options].map((o) => o.label)).toEqual([
      "2020",
      "2021",
      "2022",
      "2023",
      "2024",
      "2025",
      "2026",
      "2027",
    ]);
  });
});
