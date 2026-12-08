// The dropdown "Any date / Today / This weekend / This week" of the search, turned into the window of open houses the search asks
// for. The window is in the time of the browser and goes to the server as exact moments, so "today" ends at the last moment of
// today and not at midnight, which the server would read as the start of the day (and leave out the open houses of that day).
// A window that has today in it starts now, so open houses that are over already are not asked for.
export interface SearchDateWindow {
  startDate?: string
  endDate?: string
}

const TODAY = "today"
const WEEKEND = "weekend"
const WEEK = "week"

const SATURDAY = 6
const SUNDAY = 0
const DAYS_IN_THE_WEEK_WINDOW = 7

const dayAfter = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
const lastMomentOf = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999)

function windowBetween(start: Date, end: Date): SearchDateWindow {
  return { startDate: start.toISOString(), endDate: end.toISOString() }
}

// An answer that is not one of the three gives no window: the search then does not look at dates (that is "Any date")
export function dateRangeToWindow(range: string, now: Date = new Date()): SearchDateWindow {
  if (range === TODAY) {
    return windowBetween(now, lastMomentOf(now))
  }

  if (range === WEEKEND) {
    const day = now.getDay()

    if (day === SATURDAY) return windowBetween(now, lastMomentOf(dayAfter(now, 1)))
    if (day === SUNDAY) return windowBetween(now, lastMomentOf(now))

    const saturday = dayAfter(now, SATURDAY - day)
    return windowBetween(saturday, lastMomentOf(dayAfter(saturday, 1)))
  }

  if (range === WEEK) {
    return windowBetween(now, lastMomentOf(dayAfter(now, DAYS_IN_THE_WEEK_WINDOW - 1)))
  }

  return {}
}
