import type { DmmcEvent } from "../lib/events";
import { eventDate, eventTime } from "../lib/events";
import Link from "next/link";

import { useMemo, useState } from "react";

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

function toKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function monthTitle(d: Date) {
  return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

function addMonths(d: Date, delta: number) {
  return new Date(d.getFullYear(), d.getMonth() + delta, 1);
}

export function CalendarGrid({
  events,
  focusDate,
}: {
  events: DmmcEvent[];
  focusDate: string;
}) {
  const [monthFocus, setMonthFocus] = useState(() => new Date(focusDate + "T00:00:00"));

  const focus = monthFocus;
  const start = startOfMonth(focus);
  const end = endOfMonth(focus);

  const firstWeekday = (start.getDay() + 6) % 7;
  const daysInMonth = end.getDate();

  const byDate = useMemo(() => {
    const map = new Map<string, DmmcEvent[]>();
    for (const e of events) {
      const date = eventDate(e);
      const list = map.get(date) ?? [];
      list.push(e);
      map.set(date, list);
    }
    for (const [k, list] of map.entries()) {
      list.sort((a, b) => a.datetime.localeCompare(b.datetime));
      map.set(k, list);
    }
    return map;
  }, [events]);

  const cells: Array<{ date: Date | null }> = [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push({ date: null });
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({ date: new Date(focus.getFullYear(), focus.getMonth(), day) });
  }
  while (cells.length % 7 !== 0) cells.push({ date: null });

  const weekLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <div className="border-t-2 border-pine pt-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold tracking-widest text-pine/50">CALENDAR</div>
          <div className="mt-1 text-lg font-black tracking-tight text-pine">
            {monthTitle(focus)}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMonthFocus((d) => addMonths(d, -1))}
            className="rounded-full border border-pine/20 bg-pine/5 px-3 py-2 text-xs font-semibold text-pine/75 hover:bg-berry/10 hover:text-pine"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => setMonthFocus(new Date())}
            className="hidden rounded-full border border-pine/20 bg-pine/5 px-3 py-2 text-xs font-semibold text-pine/65 hover:bg-berry/10 hover:text-pine sm:block"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setMonthFocus((d) => addMonths(d, 1))}
            className="rounded-full border border-pine/20 bg-pine/5 px-3 py-2 text-xs font-semibold text-pine/75 hover:bg-berry/10 hover:text-pine"
          >
            Next
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-px text-xs font-bold tracking-widest text-pine/45">
        {weekLabels.map((w) => (
          <div key={w} className="px-1">
            {w}
          </div>
        ))}
      </div>

      <div className="mt-2 grid grid-cols-7 gap-px">
        {cells.map((c, idx) => {
          if (!c.date) {
            return (
              <div
                key={`empty-${idx}`}
                className="h-16 sm:h-[92px] border border-pine/8 bg-pine/3"
              />
            );
          }

          const key = toKey(c.date);
          const dayEvents = byDate.get(key) ?? [];

          return (
            <div
              key={key}
              className={
                "relative h-16 sm:h-[92px] overflow-hidden border p-1 sm:p-2 " +
                (dayEvents.length > 0
                  ? "border-berry/25 bg-berry/8 ring-berry/15 shadow-[0_0_16px_rgba(149,52,61,0.10)]"
                  : "border-pine/10 bg-white/60 ring-pine/5")
              }
            >
              <div className="flex items-start justify-between">
                <div className="text-xs font-black text-pine">{c.date.getDate()}</div>
                {dayEvents.length > 0 ? (
                  <div className="h-2 w-2 rounded-full bg-berry shadow-[0_0_8px_rgba(149,52,61,0.5)]" />
                ) : null}
              </div>

              <div className="mt-2 max-h-[56px] space-y-1 overflow-auto pr-1">
                {dayEvents.map((e) => (
                  <Link
                    key={e._id}
                    href={`/events/${e._id}`}
                    className="block w-full truncate rounded-md bg-berry/15 px-2 py-1 text-left text-[11px] font-semibold text-pine ring-1 ring-berry/20 transition hover:bg-berry/25"
                    title={`${eventTime(e)} — ${e.name}`}
                  >
                    {eventTime(e)} {e.name}
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
