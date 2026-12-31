import { describe, it, expect } from "vitest";
import { PlainDate, PlainYearMonth } from "./temporal.js";

describe("PlainDate", () => {
  describe("PlainDate.from", () => {
    it("can parse strings", () => {
      const date = PlainDate.from("2020-01-01");
      expect(date.year).toBe(2020);
      expect(date.month).toBe(1);
      expect(date.day).toBe(1);
    });

    it("throws on invalid strings", () => {
      expect(() => PlainDate.from("invalid")).toThrow(RangeError);
    });
  });

  describe("PlainDate.toString", () => {
    it("uses ISO format", () => {
      const date = new PlainDate(2020, 1, 1);
      expect(date.toString()).toBe("2020-01-01");
    });
  });

  describe("add()", () => {
    it("adds days", () => {
      const date = new PlainDate(2020, 1, 1);
      const newDate = date.add({ days: 1 });
      expect(newDate.toString()).toBe("2020-01-02");
    });

    it("adds months", () => {
      const date = new PlainDate(2020, 1, 1);
      const newDate = date.add({ months: 1 });
      expect(newDate.toString()).toBe("2020-02-01");
    });

    it("adds years", () => {
      const date = new PlainDate(2020, 1, 1);
      const newDate = date.add({ years: 1 });
      expect(newDate.toString()).toBe("2021-01-01");
    });

    it("constrains month", () => {
      const date = new PlainDate(2020, 1, 31);
      const newDate = date.add({ months: 1 });
      expect(newDate.toString()).toBe("2020-02-29");
    });

    it("constrains month negative", () => {
      const date = new PlainDate(2020, 3, 31);
      const newDate = date.add({ months: -1 });
      expect(newDate.toString()).toBe("2020-02-29");
    });

    it("constrains month when adding years", () => {
      const date = new PlainDate(2020, 2, 29);
      const newDate = date.add({ years: 1 });
      expect(newDate.toString()).toBe("2021-02-28");
    });
  });

  describe("dayOfYear", () => {
    it("counts from the 1st of january", () => {
      expect(new PlainDate(2023, 1, 1).dayOfYear).toBe(1);
      expect(new PlainDate(2023, 12, 31).dayOfYear).toBe(365);
      expect(new PlainDate(2024, 12, 31).dayOfYear).toBe(366);
    });
  });

  describe("toPlainYearMonth()", () => {
    it("returns a PlainYearMonth", () => {
      const date = new PlainDate(2020, 1, 1);
      const yearMonth = date.toPlainYearMonth();

      expect(yearMonth).toBeInstanceOf(PlainYearMonth);
      expect(yearMonth.year).toBe(2020);
      expect(yearMonth.month).toBe(1);
    });
  });

  describe("equals()", () => {
    it("returns true when dates are equal", () => {
      const date = new PlainDate(2020, 1, 1);
      const date2 = new PlainDate(2020, 1, 1);
      expect(date.equals(date2)).toBe(true);
    });

    it("returns false when dates are not equal", () => {
      const date = new PlainDate(2020, 1, 1);
      const date2 = new PlainDate(2020, 1, 2);
      expect(date.equals(date2)).toBe(false);
    });
  });
});

describe("PlainYearMonth", () => {
  describe("add()", () => {
    it("adds months", () => {
      const yearMonth = new PlainYearMonth(2020, 1);
      const newYearMonth = yearMonth.add({ months: 1 });
      expect(newYearMonth.year).toBe(2020);
      expect(newYearMonth.month).toBe(2);
    });

    it("adds years", () => {
      const yearMonth = new PlainYearMonth(2020, 1);
      const newYearMonth = yearMonth.add({ years: 1 });
      expect(newYearMonth.year).toBe(2021);
      expect(newYearMonth.month).toBe(1);
    });
  });

  describe("daysInMonth", () => {
    it("accounts for leap years", () => {
      expect(new PlainYearMonth(2023, 2).daysInMonth).toBe(28);
      expect(new PlainYearMonth(2024, 2).daysInMonth).toBe(29);
      expect(new PlainYearMonth(2024, 12).daysInMonth).toBe(31);
    });
  });

  describe("toPlainDate()", () => {
    it("returns a PlainDate", () => {
      const yearMonth = new PlainYearMonth(2020, 1);
      const date = yearMonth.toPlainDate({ day: 1 });

      expect(date).toBeInstanceOf(PlainDate);
      expect(date.year).toBe(2020);
      expect(date.month).toBe(1);
      expect(date.day).toBe(1);
    });
  });

  describe("equals()", () => {
    it("returns true when dates are equal", () => {
      const yearMonth = new PlainYearMonth(2020, 1);
      const yearMonth2 = new PlainYearMonth(2020, 1);
      expect(yearMonth.equals(yearMonth2)).toBe(true);
    });

    it("returns false when dates are not equal", () => {
      const yearMonth = new PlainYearMonth(2020, 1);
      const yearMonth2 = new PlainYearMonth(2020, 2);
      expect(yearMonth.equals(yearMonth2)).toBe(false);
    });
  });
});
