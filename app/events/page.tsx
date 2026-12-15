"use client";

import { EditionPage, EditionTitle } from "../components/EditionPage";
import { useMemo, useState } from "react";
import { useQuery } from "@/app/lib/event-client";
import { api } from "@/convex/_generated/api";
import Link from "next/link";
import { eventDate, eventTime } from "../lib/events";

import { CalendarGrid } from "../components/CalendarGrid";

export default function EventsPage() {
  const [view, setView] = useState<"agenda" | "calendar">("calendar");
  const eventQuery = useQuery(api.handlers.event.listApproved);
  const events = useMemo(() => eventQuery ?? [], [eventQuery]);

  const focusDate = useMemo(() => {
    const sorted = [...events].sort((a, b) =>
      a.datetime.localeCompare(b.datetime),
    );
    const first = sorted[0];
    return first ? eventDate(first) : new Date().toISOString().slice(0, 10);
  }, [events]);

  return (
    <EditionPage>
      <EditionTitle description="Rhythm game nights, score attacks, and laid-back sessions with DMMC. Find a date and meet us at the cabinet.">
        Arcade meetups
      </EditionTitle>
      <div className="agenda-tools" role="group" aria-label="Schedule view">
        {(["calendar", "agenda"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={view === option}
            onClick={() => setView(option)}
          >
            {option === "calendar" ? "Calendar" : "Agenda"}
          </button>
        ))}
      </div>
      {events.length === 0 && (
        <p className="mb-5 text-pine/75">
          No meetups announced yet. Check back for the next session.
        </p>
      )}
      {view === "calendar" ? (
        <CalendarGrid events={events} focusDate={focusDate} />
      ) : (
        <ul>
          {[...events]
            .sort((a, b) => a.datetime.localeCompare(b.datetime))
            .map((event) => (
              <li key={event._id}>
                <Link className="agenda-line" href={`/events/${event._id}`}>
                  <time dateTime={event.datetime}>
                    {eventDate(event)}
                    <br />
                    {eventTime(event)}
                  </time>
                  <div>
                    <strong>{event.name}</strong>
                    <small>
                      {event.location.name} · {event.organizer.name}
                    </small>
                    <p>{event.description}</p>
                  </div>
                </Link>
              </li>
            ))}
        </ul>
      )}
    </EditionPage>
  );
}
