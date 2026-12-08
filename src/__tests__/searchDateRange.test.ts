import { describe, it, expect, jest } from "@jest/globals"
import { dateRangeToWindow } from "@/utils/searchDateRange"

// The window is made in the time of the browser, so the expected values are made the same way (a date made from its parts is in the
// time of the machine), and the tests are the same in every time zone. In December 2026 the 7th is a Monday.
const at = (day: number, hour = 0, minute = 0, second = 0, ms = 0, month = 12, year = 2026) =>
  new Date(year, month - 1, day, hour, minute, second, ms)
const iso = (date: Date) => date.toISOString()
const endOf = (day: number, month = 12, year = 2026) => at(day, 23, 59, 59, 999, month, year)

describe("dateRangeToWindow: no window", () => {
  it.each(["any", "", "next-month", "TODAY"])("gives no dates for %j", (range) => {
    expect(dateRangeToWindow(range, at(9, 15, 30))).toEqual({})
  })
})

describe("dateRangeToWindow: today", () => {
  it("runs from now to the last moment of today", () => {
    const now = at(9, 15, 30)

    expect(dateRangeToWindow("today", now)).toEqual({ startDate: iso(now), endDate: iso(endOf(9)) })
  })

  it("keeps the last moment of today inside, and not the first moment of tomorrow", () => {
    const window = dateRangeToWindow("today", at(9, 15, 30))

    expect(new Date(window.endDate ?? "").getTime()).toBeLessThan(at(10).getTime())
    expect(new Date(window.endDate ?? "").getTime()).toBeGreaterThanOrEqual(at(9, 23, 59).getTime())
  })

  it("is a window that holds the whole of the rest of the day when asked at the very start of it", () => {
    const now = at(9)

    expect(dateRangeToWindow("today", now)).toEqual({ startDate: iso(now), endDate: iso(endOf(9)) })
  })
})

describe("dateRangeToWindow: this weekend", () => {
  it.each([
    ["Monday", at(7, 9)],
    ["Wednesday", at(9, 15, 30)],
    ["Friday at the end of the day", at(11, 23, 59)],
  ])("on a %s it is the coming Saturday and Sunday, in full", (_label, now) => {
    expect(dateRangeToWindow("weekend", now)).toEqual({ startDate: iso(at(12)), endDate: iso(endOf(13)) })
  })

  it("on a Saturday it runs from now to the end of Sunday", () => {
    const now = at(12, 10)

    expect(dateRangeToWindow("weekend", now)).toEqual({ startDate: iso(now), endDate: iso(endOf(13)) })
  })

  it("on a Sunday it runs from now to the end of that Sunday", () => {
    const now = at(13, 10)

    expect(dateRangeToWindow("weekend", now)).toEqual({ startDate: iso(now), endDate: iso(endOf(13)) })
  })

  it("on the Monday after it is the next weekend", () => {
    expect(dateRangeToWindow("weekend", at(14, 8))).toEqual({ startDate: iso(at(19)), endDate: iso(endOf(20)) })
  })

  it("goes over the end of a month", () => {
    // Wednesday 30 December 2026: the weekend is 2 and 3 January 2027
    expect(dateRangeToWindow("weekend", at(30, 12))).toEqual({
      startDate: iso(at(2, 0, 0, 0, 0, 1, 2027)),
      endDate: iso(endOf(3, 1, 2027)),
    })
  })
})

describe("dateRangeToWindow: this week", () => {
  it("runs from now to the end of the seventh day, today being the first", () => {
    const now = at(9, 15, 30)

    expect(dateRangeToWindow("week", now)).toEqual({ startDate: iso(now), endDate: iso(endOf(15)) })
  })

  it("goes over the end of a month and of a year", () => {
    const now = at(29, 9)

    expect(dateRangeToWindow("week", now)).toEqual({ startDate: iso(now), endDate: iso(endOf(4, 1, 2027)) })
  })
})

describe("dateRangeToWindow: what it gives", () => {
  it.each(["today", "weekend", "week"])("gives exact moments, in order, for %s", (range) => {
    const window = dateRangeToWindow(range, at(9, 15, 30))

    expect(new Date(window.startDate ?? "").toISOString()).toBe(window.startDate)
    expect(new Date(window.endDate ?? "").toISOString()).toBe(window.endDate)
    expect(new Date(window.startDate ?? "").getTime()).toBeLessThan(new Date(window.endDate ?? "").getTime())
  })

  it("takes the time of the clock when it is not given one", () => {
    jest.useFakeTimers({ now: at(9, 15, 30) })

    try {
      expect(dateRangeToWindow("today")).toEqual({ startDate: iso(at(9, 15, 30)), endDate: iso(endOf(9)) })
    } finally {
      jest.useRealTimers()
    }
  })
})
