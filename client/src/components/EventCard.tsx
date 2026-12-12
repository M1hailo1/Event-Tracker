import RatingDisplay from "./RatingDisplay";
import EventCover from "./EventCover";
import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import type { Event } from "../types";
import { formatEventDateRange } from "../utils/formatDate";
import { getEventCover } from "../data/eventCovers";
import CategoryGlyph from "./CategoryGlyph";
import { getEventCategories } from "../utils/eventCategories";
import CategoryIcon from "./CategoryIcon";
import Availability from "./Availability";
import SaveEventButton from "./SaveEventButton";
import { useEventState } from "../utils/eventLifecycle";
import { formatCardLocation } from "../utils/formatCardLocation";

interface EventCardProps {
  event: Event;
}

export default function EventCard({ event }: EventCardProps) {
  const state = useEventState(event);
  const hasCover = !!getEventCover(event.coverId);
  const dateLabel = formatEventDateRange(event.date, event.endDate);
  const categories = getEventCategories(event);
  const start = new Date(event.date);
  const registered = event._count?.registrations ?? 0;
  const filledPercent = event.maxCapacity ? Math.min(100, Math.round(registered / event.maxCapacity * 100)) : null;
  const inactive = state === "ENDED" || state === "CANCELLED";

  return (
    <article className="group relative h-full">
      <Link
        to={`/events/${event.id}`}
        className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition hover:border-brand-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-brand-600"
      >
        <div className={`relative h-36 shrink-0 overflow-hidden ${state === "CANCELLED" ? "grayscale" : state === "ENDED" ? "grayscale-[60%]" : ""}`}>
          {hasCover
            ? <EventCover coverId={event.coverId} className="h-full transition-transform duration-300 group-hover:scale-[1.03]" />
            : <div className="flex h-full items-center justify-center bg-brand-50 dark:bg-brand-950/35">
                <CategoryGlyph name={categories[0]?.name ?? "Other"} size={64} strokeWidth={1.25} aria-hidden="true" className="text-brand-200 dark:text-brand-700/70" />
              </div>}
          <span aria-hidden="true" className="absolute bottom-3 left-3 min-w-12 rounded-xl bg-white/95 px-2 py-1 text-center leading-tight shadow-sm dark:bg-gray-900/95">
            <span className="block text-[11px] font-bold uppercase text-brand-700 dark:text-brand-300">{start.toLocaleString("en-GB", { month: "short" })}</span>
            <span className="block text-lg font-bold text-gray-900 dark:text-gray-100">{start.getDate()}</span>
          </span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-1.5 p-4">
          <h3 title={event.name} className="line-clamp-2 break-words text-base font-semibold leading-snug text-gray-900 dark:text-gray-100">
            {event.name}
          </h3>
          <p title={dateLabel} className="truncate text-sm text-gray-700 dark:text-gray-300">{dateLabel}</p>
          <p title={event.location} className="flex min-w-0 items-center gap-1 text-sm text-gray-700 dark:text-gray-300">
            <MapPin size={14} aria-hidden="true" className="shrink-0" />
            <span className="truncate">{formatCardLocation(event.location)}</span>
          </p>
          {state === "ENDED" && !!event.rating?.count && (
            <div className="min-w-0 [&_span]:truncate"><RatingDisplay rating={event.rating} label="Event rating" compact /></div>
          )}

          <div className="mt-auto space-y-1.5 pt-2">
            <p className="flex items-center justify-between gap-2 text-sm text-gray-700 dark:text-gray-200">
              <span>
                <span className="font-semibold">{registered}</span>
                {event.maxCapacity ? ` / ${event.maxCapacity}` : ""} going
              </span>
              <Availability event={event} />
            </p>
            {filledPercent !== null && <div aria-hidden="true" className="h-1.5 rounded-full bg-gray-200 dark:bg-gray-700">
              <div className={`h-1.5 rounded-full ${inactive ? "bg-gray-400 dark:bg-gray-500" : "bg-brand-500"}`} style={{ width: `${filledPercent}%` }} />
            </div>}
          </div>
        </div>
      </Link>
      <div className="absolute right-3 top-3 z-10">
        <SaveEventButton eventId={event.id} compact />
      </div>
      <div role="group" aria-label="Event categories" className="absolute right-3 top-[6.5rem] flex gap-1">
        {categories.map(category => <CategoryIcon key={category.id} name={category.name} />)}
      </div>
    </article>
  );
}
