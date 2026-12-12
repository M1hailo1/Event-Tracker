import Pagination from "../components/Pagination";
import { useSearchParams } from "react-router-dom";
import { useState, useEffect, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { Map, LayoutGrid, Calendar as CalendarIcon, Search, MapPin, History } from "lucide-react";
import { getAllEvents, getEventPage } from "../api/eventsApi";
import type { EventSortOption } from "../api/eventsApi";
import { getAllCategories } from "../api/categoriesApi";
import type { Event, Category } from "../types";
import { useAuth } from "../context/useAuth";
import EventCardGrid from "../components/EventCardGrid";


import { EventCardsSkeleton, PageSkeleton } from "../components/Skeleton";
import SearchableSelect from "../components/SearchableSelect";
import { useEventClock } from "../utils/eventLifecycle";

const EventsMap = lazy(() => import("../components/EventsMap"));
const EventsCalendar = lazy(() => import("../components/EventsCalendar"));

const inputClass =
  "w-full border border-gray-400 dark:border-gray-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500";

const sortOptions: { value: EventSortOption; label: string }[] = [
  { value: "date_asc", label: "Date: soonest first" },
  { value: "date_desc", label: "Date: latest first" },
  { value: "name_asc", label: "Name: A to Z" },
  { value: "name_desc", label: "Name: Z to A" },
];

export default function EventsListPage() {
  const [params] = useSearchParams();
  const scope = params.get("scope") || undefined;
  return <EventsList key={scope ?? "all"} scope={scope} />;
}

function EventsList({ scope }: { scope: string | undefined }) {
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [events, setEvents] = useState<Event[]>([]);
  const lifecycleClock = useEventClock(events);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [categoryError, setCategoryError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [showPast, setShowPast] = useState(false);

  const [categoryId, setCategoryId] = useState("");
  const [city, setCity] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<EventSortOption>("date_asc");
  const [view, setView] = useState<"list" | "map" | "calendar">("list");
  const [historyScope, setHistoryScope] = useState<"all" | "mine">("all");

  const { user } = useAuth();

  const [showSlowHint, setShowSlowHint] = useState(false);

  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => setShowSlowHint(true), 4000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  useEffect(() => {
    const controller = new AbortController();
    getAllCategories(controller.signal)
      .then(data => { if (!controller.signal.aborted) { setCategories(data); setCategoryError(false); } })
      .catch(() => { if (!controller.signal.aborted) setCategoryError(true); });
    return () => controller.abort();
  }, [retry]);


  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      async function fetchEvents() {
        setIsLoading(true);
        try {
          setError("");
          const filters = {
            includePast: showPast,
            categoryId: categoryId || undefined,
            city: city || undefined,
            search: search || undefined,
            sortBy,
            attendedOnly: showPast && historyScope === "mine",
            scope,
            ...(view === "calendar" ? { from: new Date(month.getFullYear(), month.getMonth(), 1 - ((month.getDay() + 6) % 7)).toISOString(), to: new Date(month.getFullYear(), month.getMonth(), 43 - ((month.getDay() + 6) % 7)).toISOString() } : {}),
          };
          if (view === "list") {
            const data = await getEventPage(filters, page, controller.signal);
            if (!active) return;
            if (page > Math.max(1, data.totalPages)) setPage(Math.max(1, data.totalPages));
            else { setEvents(data.items); setTotalPages(data.totalPages); setTotal(data.total); }
          } else { const data = await getAllEvents(filters, controller.signal); if (active) setEvents(data); }
        } catch {
          if (active && !controller.signal.aborted) setError("Unable to load events. The server may be unavailable or your connection may have been interrupted.");
        } finally {
          if (active) { setIsLoading(false); setShowSlowHint(false); }
        }
      }
      fetchEvents();
    }, 300);

    return () => { active = false; controller.abort(); clearTimeout(timeoutId); };
  }, [showPast, categoryId, city, search, sortBy, historyScope, user?.id, lifecycleClock, page, view, month, scope, retry]);

  function handleResetFilters() {
    setPage(1);
    setCategoryId("");
    setCity("");
    setSearch("");
    setSortBy("date_asc");
  }

  const hasActiveFilters = categoryId !== "" || city !== "" || search !== "";

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">
            {showPast ? "Event history" : scope === "organized" ? "Your events" : scope === "registered" ? "Events you're attending" : scope === "following" ? "Events from people you follow" : "Events"}
          </h1>
          {view === "list" && total !== null && <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{total} {total === 1 ? "event" : "events"}{hasActiveFilters ? " match your filters" : ""}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Event view" className="flex items-center rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-700 dark:bg-gray-800">
            {([["list", "List", LayoutGrid], ["map", "Map", Map], ["calendar", "Calendar", CalendarIcon]] as const).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                onClick={() => setView(value)}
                aria-label={`${label} view`}
                aria-pressed={view === value}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium ${
                  view === value
                    ? "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300"
                    : "text-gray-700 hover:text-gray-900 dark:text-gray-200 dark:hover:text-white"
                }`}
              >
                <Icon size={17} aria-hidden="true" /><span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => { setShowPast(!showPast); setPage(1); }}
            className="flex items-center gap-1.5 rounded-xl border border-brand-200 px-3 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:border-brand-800 dark:text-brand-400 dark:hover:bg-brand-950"
          >
            <History size={16} aria-hidden="true" />
            {showPast ? "Show active events" : "Show history"}
          </button>
        </div>
      </div>

      {showPast && (
        <div className="flex items-center rounded-xl border border-gray-200 bg-white p-1 w-fit mb-4 dark:border-gray-700 dark:bg-gray-800">
          <button
            onClick={() => { setHistoryScope("all"); setPage(1); }}
            className={`px-3 py-1.5 rounded-md text-sm font-medium ${
              historyScope === "all"
                ? "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300"
                : "text-gray-600 dark:text-gray-300"
            }`}
          >
            All history
          </button>
          <button
            onClick={() => { setHistoryScope("mine"); setPage(1); }}
            className={`px-3 py-1.5 rounded-md text-sm font-medium ${
              historyScope === "mine"
                ? "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300"
                : "text-gray-600 dark:text-gray-300"
            }`}
          >
            Events I attended
          </button>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="event-search" className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Name
            </label>
            <div className="relative">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-300" />
            <input
              type="text"
              id="event-search"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by name..."
              className={`${inputClass} pl-9`}
            />
            </div>
          </div>

          <div>
            <label htmlFor="event-city" className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              City
            </label>
            <div className="relative">
            <MapPin size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-300" />
            <input
              type="text"
              id="event-city"
              value={city}
              onChange={(e) => { setCity(e.target.value); setPage(1); }}
              placeholder="e.g. Belgrade"
              className={`${inputClass} pl-9`}
            />
            </div>
          </div>

          <SearchableSelect label="Category" value={categoryId} onChange={value => { setCategoryId(value); setPage(1); }}
            options={[{ value: "", label: "All categories" }, ...categories.map(category => ({ value: category.id, label: category.name }))]} />

          <div>
            <label htmlFor="event-sort" className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
              Sort by
            </label>
            <select
              id="event-sort"
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value as EventSortOption); setPage(1); }}
              className={inputClass}
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <button
            onClick={handleResetFilters}
            className="text-xs font-medium text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 mt-3"
          >
            Clear filters
          </button>
        )}
      </div>

      {categoryError && <div role="status" className="mb-4 rounded-lg border border-amber-200 p-4 text-sm text-amber-800 dark:border-amber-800 dark:text-amber-200">
        Categories are temporarily unavailable. You can still browse events. <button type="button" onClick={() => setRetry(value => value + 1)} className="font-semibold underline">Retry categories</button>
      </div>}
      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 p-4 text-sm text-red-700 dark:border-red-900 dark:text-red-300">
        <p>{error}</p>
        {events.length > 0 && <p className="mt-1">Showing the last loaded results.</p>}
        <button type="button" disabled={isLoading} onClick={() => setRetry(value => value + 1)} className="mt-3 rounded-lg bg-brand-600 px-4 py-2 font-medium text-white disabled:opacity-50">Try again</button>
      </div>}
      {isLoading && events.length > 0 && <p role="status" className={showSlowHint ? "mb-4 text-sm text-gray-600 dark:text-gray-300" : "sr-only"}>{showSlowHint ? "Refreshing events is taking longer than usual. Your current results are still shown." : "Updating events..."}</p>}

      {isLoading && events.length === 0 && (
        <div className="w-full space-y-4">
          <EventCardsSkeleton />
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Loading events...
          </p>
          {showSlowHint && (
            <p role="status" className="max-w-lg text-sm text-gray-600 dark:text-gray-300">
              Still loading. This demo uses free hosting, so the first request may take longer while the server wakes up. You can keep this page open.
            </p>
          )}
        </div>
      )}

      {!isLoading && !error && events.length === 0 && view !== "calendar" && (
        <div className="rounded-xl border border-dashed border-gray-400 p-8 text-center dark:border-gray-500">
        <p className="mb-4 text-gray-600 dark:text-gray-300">
          {hasActiveFilters
            ? "No events match your filters."
            : "There are no events currently."}
        </p>
        {hasActiveFilters ? <button onClick={handleResetFilters} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">Clear filters</button>
          : showPast ? <button onClick={() => { setShowPast(false); setPage(1); }} className="text-sm font-medium text-brand-600 dark:text-brand-400">Explore active events</button>
          : <Link to={user ? "/events/new" : "/login"} className="text-sm font-medium text-brand-600 dark:text-brand-400">{user ? "Create an event" : "Sign in to create an event"}</Link>}
        </div>
      )}

      <Suspense fallback={<PageSkeleton />}>
      {(events.length > 0 || view === "calendar") &&
        (view === "map" ? (
          <div>
            <p className="text-xs text-gray-600 dark:text-gray-300 mb-2">
              Hover a pin to see the event name, click it to open the event.
            </p>
            <EventsMap events={events} />
          </div>
        ) : view === "calendar" ? (
          <EventsCalendar events={events} month={month} onMonthChange={setMonth} />
        ) : (
          <EventCardGrid events={events} />
        ))}
      </Suspense>
      {view === "list" && !error && <Pagination page={page} totalPages={totalPages} onChange={setPage} disabled={isLoading} />}
    </div>
  );
}
