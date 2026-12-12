import { MapPin } from "lucide-react";
import EventCover from "./EventCover";
import CategoryGlyph from "./CategoryGlyph";
import { getEventCover } from "../data/eventCovers";
import { formatEventDateRange } from "../utils/formatDate";
import { formatCardLocation } from "../utils/formatCardLocation";

export default function EventFormPreview({ name, coverId, categoryNames, date, endDate, location, maxCapacity }: {
  name: string;
  coverId: string | null;
  categoryNames: string[];
  date: string;
  endDate: string;
  location: string;
  maxCapacity: string;
}) {
  const start = date ? new Date(date) : null;
  const capacity = maxCapacity ? parseInt(maxCapacity) : null;
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
      <div className="relative h-36 overflow-hidden">
        {getEventCover(coverId)
          ? <EventCover coverId={coverId} className="h-full" eager />
          : <div className="flex h-full items-center justify-center bg-brand-50 dark:bg-brand-950/35">
              <CategoryGlyph name={categoryNames[0] ?? "Other"} size={64} strokeWidth={1.25} className="text-brand-200 dark:text-brand-700/70" />
            </div>}
        <span className="absolute bottom-3 left-3 min-w-12 rounded-xl bg-white/95 px-2 py-1 text-center leading-tight shadow-sm dark:bg-gray-900/95">
          <span className="block text-[11px] font-bold uppercase text-brand-700 dark:text-brand-300">{start ? start.toLocaleString("en-GB", { month: "short" }) : "—"}</span>
          <span className="block text-lg font-bold text-gray-900 dark:text-gray-100">{start ? start.getDate() : "?"}</span>
        </span>
        <span className="absolute bottom-3 right-3 flex gap-1">
          {categoryNames.map(category => <span key={category} className="flex size-7 items-center justify-center rounded-full border border-brand-200 bg-white/95 text-brand-600 dark:border-brand-800 dark:bg-gray-900/95 dark:text-brand-300">
            <CategoryGlyph name={category} size={16} strokeWidth={1.8} />
          </span>)}
        </span>
      </div>
      <div className="space-y-1.5 p-4">
        <p className={`line-clamp-2 break-words font-semibold leading-snug ${name ? "text-gray-900 dark:text-gray-100" : "text-gray-500 dark:text-gray-400"}`}>{name || "Your event title"}</p>
        <p className="truncate text-sm text-gray-600 dark:text-gray-300">{date ? formatEventDateRange(new Date(date).toISOString(), endDate ? new Date(endDate).toISOString() : null) : "Pick a date and time"}</p>
        <p className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300">
          <MapPin size={14} className="shrink-0" /><span className="truncate">{location ? formatCardLocation(location) : "Choose a place"}</span>
        </p>
        <p className="pt-2 text-sm text-gray-700 dark:text-gray-200"><span className="font-semibold">1</span>{capacity ? ` / ${capacity}` : ""} going</p>
      </div>
    </div>
  );
}
