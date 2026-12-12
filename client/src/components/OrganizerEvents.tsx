import { useEffect, useState } from "react";
import { getEventPage } from "../api/eventsApi";
import type { Event } from "../types";
import Pagination, { type PageResult } from "./Pagination";
import EventCardGrid from "./EventCardGrid";
import { EventCardsSkeleton } from "./Skeleton";
import { useEventClock } from "../utils/eventLifecycle";
import { useAuth } from "../context/useAuth";

export default function OrganizerEvents({ userId, name, refreshKey = 0 }: {
  userId: string;
  name: string;
  refreshKey?: number;
}) {
  const [past, setPast] = useState(false);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PageResult<Event> | null>(null);
  const [completedRequest, setCompletedRequest] = useState("");
  const [requestError, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const { user } = useAuth();
  const clock = useEventClock(data?.items ?? []);

  const requestKey = JSON.stringify([userId, past, page, user?.id, refreshKey, clock, retry]);
  const loading = completedRequest !== requestKey;
  const error = loading ? "" : requestError;
  useEffect(() => {
    let active = true;
    getEventPage({ organizerId: userId, includePast: past }, page)
      .then(result => {
        if (!active) return;
        setError("");
        if (page > Math.max(1, result.totalPages)) setPage(Math.max(1, result.totalPages));
        else setData(result);
      })
      .catch(() => { if (active) setError("Unable to load organized events."); })
      .finally(() => { if (active) setCompletedRequest(requestKey); });
    return () => { active = false; };
  }, [userId, past, page, user?.id, refreshKey, clock, retry, requestKey]);

  return (
    <section className="min-w-0 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-700 dark:bg-gray-800" aria-label="Organized events">
      <h2 className="mb-3 text-xl font-bold text-gray-900 dark:text-gray-100">Events organized by {name}</h2>
      <div className="mb-4 flex gap-3">
        {[false, true].map(value => (
          <button key={String(value)} aria-pressed={past === value}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${past === value ? "bg-brand-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"}`}
            onClick={() => { setPast(value); setPage(1); }}>
            {value ? "Past events" : "Upcoming & ongoing"}
          </button>
        ))}
      </div>
      {error ? (
        <p role="alert">{error} <button onClick={() => setRetry(n => n + 1)} className="text-brand-600">Try again</button></p>
      ) : loading ? <EventCardsSkeleton /> : data?.items.length ? <EventCardGrid events={data.items} /> : (
        <p className="text-sm text-gray-600 dark:text-gray-300">No {past ? "past" : "upcoming or ongoing"} events to show.</p>
      )}
      {!error && <Pagination page={page} totalPages={data?.totalPages ?? 0} onChange={setPage} disabled={loading} />}
    </section>
  );
}
