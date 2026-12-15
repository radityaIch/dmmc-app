import Link from "next/link";
import type { DmmcEvent } from "../lib/events";
import { eventDate, eventTime } from "../lib/events";

function formatDate(date: string) {
  const d = new Date(date + "T00:00:00");
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

type EventWithOrganizer = DmmcEvent & {
  organizer?: { name: string; image: string | null };
};

export function EventCard({ event }: { event: EventWithOrganizer }) {
  const date = eventDate(event);
  const time = eventTime(event);

  return (
    <Link
      href={`/events/${event._id}`}
      className="group relative block overflow-hidden rounded-2xl border border-berry/20 bg-white/90 backdrop-blur-sm p-5 shadow-[0_2px_12px_rgba(149,52,61,0.08)] transition-all hover:-translate-y-0.5 hover:border-berry/35 hover:shadow-[0_6px_24px_rgba(149,52,61,0.15)]"
    >
      <div className="pointer-events-none absolute -top-16 left-1/2 h-32 w-32 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(149,52,61,0.08),transparent_60%)]" />

      <div className="relative flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-base font-bold tracking-tight text-pine transition group-hover:text-berry">
            {event.name}
          </h3>
          <span className="shrink-0 text-pine/25 transition group-hover:text-berry/50">↗</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm text-pine/65">
          <span className="rounded-full bg-pine/5 px-3 py-1 ring-1 ring-pine/10">
            {formatDate(date)}
          </span>
          <span className="rounded-full bg-pine/5 px-3 py-1 ring-1 ring-pine/10">
            {time}
          </span>
          <span className="rounded-full bg-pine/5 px-3 py-1 ring-1 ring-pine/10">
            {event.location.name}
          </span>
        </div>

        <p className="line-clamp-2 text-sm leading-6 text-pine/65">{event.description}</p>

        {event.organizer && (
          <div className="flex items-center gap-2 border-t border-pine/10 pt-1">
            {event.organizer.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={event.organizer.image}
                alt=""
                className="h-5 w-5 rounded-full object-cover ring-1 ring-berry/20"
              />
            ) : (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-berry/10 text-[9px] font-bold text-berry ring-1 ring-berry/20">
                {event.organizer.name.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="text-xs font-semibold text-pine/50">
              {event.organizer.name}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
