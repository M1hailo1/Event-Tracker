import EventAttendees from "../components/EventAttendees";
import EventOrganizerCard from "../components/EventOrganizerCard";
import EventCover from "../components/EventCover";
import { isStaff } from "../utils/roles";
import CancelEventModal from "../components/CancelEventModal";
import { useEventState } from "../utils/eventLifecycle";
import { getEventCategories } from "../utils/eventCategories";
import EventComments from "../components/EventComments";
import { CalendarDays, CircleSlash, MapPin, Pencil, Repeat, Star, Trash2 } from "lucide-react";
import RatingDisplay from "../components/RatingDisplay";
import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import {
  getEventById,
  rateEvent,
  registerForEvent,
  unregisterFromEvent,
  deleteEvent,
  cancelEvent,
} from "../api/eventsApi";
import type { Event } from "../types";
import { useAuth } from "../context/useAuth";
import SaveEventButton from "../components/SaveEventButton";
import LocationPicker from "../components/LocationPicker";
import EventInviteManager from "../components/EventInviteManager";
import { formatEventDate } from "../utils/formatDate";
import { PageSkeleton } from "../components/Skeleton";
import Availability from "../components/Availability";
import { useConfirmAction } from "../components/useConfirmAction";
import { markEventAsRead } from "../api/notificationsApi";

export default function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [event, setEvent] = useState<Event | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const { confirm, confirmationDialog } = useConfirmAction();
  const eventTiming = useEventState(event ? { ...event, cancelledAt: null } : { date: "9999-01-01T00:00:00.000Z", endDate: null });
  const eventState = event?.cancelledAt ? "CANCELLED" : eventTiming;
  const [hoveredRating, setHoveredRating] = useState(0);
  const [selectedRating, setSelectedRating] = useState(0);
  const [ratingMessage, setRatingMessage] = useState("");
  const [isRatingLoading, setIsRatingLoading] = useState(false);
  const [completedRequest, setCompletedRequest] = useState("");
  const [requestError, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [isActionLoading, setIsActionLoading] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const viewerId = user?.id;
  const requestKey = JSON.stringify([id, viewerId]);
  const isLoading = completedRequest !== requestKey;
  const error = isLoading ? "" : requestError;
  const generation = useRef(0);
  const cancelRequests = useCallback(() => { ++generation.current; }, []);

  function handleBack() {
    const canGoBack =
      typeof window.history.state?.idx === "number" &&
      window.history.state.idx > 0;

    if (canGoBack) {
      navigate(-1);
    } else {
      navigate("/");
    }
  }

  async function handleDelete() {
    if (!id) return;
    confirm({ title: "Delete event?", message: "This will permanently delete the event and its registrations.", confirmLabel: "Delete event", danger: true, action: async () => {
      await deleteEvent(id);
      navigate("/");
    } });
  }


  const loadEvent = useCallback((eventId: string) => {
    const request = ++generation.current;
    return getEventById(eventId).then(data => {
      if (request !== generation.current) return;
      setError("");
      setEvent(data);
      setSelectedRating(data.myRating ?? 0);
      setHoveredRating(0);
      if (viewerId) {
        markEventAsRead(eventId).catch(err => console.error("Failed to mark event notifications as read", err));
      }
    }).catch(err => {
      if (request !== generation.current) return;
      setError(isAxiosError(err) && err.response?.status === 403 ? "You don't have access to this event." : "Mistake while loading event");
      setEvent(null);
      console.error(err);
    }).finally(() => {
      if (request === generation.current) setCompletedRequest(requestKey);
    });
  }, [requestKey, viewerId]);

  useEffect(() => {
    if (id) void loadEvent(id);
    return cancelRequests;
  }, [id, loadEvent, cancelRequests]);

  const isRegistered = event?.registrations?.some((r) => r.userId === user?.id);

  async function handleRating() {
    if (!id || !selectedRating) return;
    setIsRatingLoading(true);
    setRatingMessage("");
    try {
      await rateEvent(id, selectedRating);
      const updated = await getEventById(id);
      setEvent(updated);
      setRatingMessage("Your rating has been saved.");
    } catch (err) {
      setRatingMessage(isAxiosError(err) ? err.response?.data?.error ?? "Failed to save rating" : "Failed to save rating");
    } finally {
      setIsRatingLoading(false);
    }
  }

  async function handleRegister() {
    if (!id) return;
    setActionError("");
    setIsActionLoading(true);
    try {
      await registerForEvent(id);
      await loadEvent(id);
    } catch (err) {
      setActionError("Signup failed. Maybe the event is full.");
      console.error(err);
    } finally {
      setIsActionLoading(false);
    }
  }

  async function handleUnregister() {
    if (!id) return;
    setActionError("");
    setIsActionLoading(true);
    try {
      await unregisterFromEvent(id);
      await loadEvent(id);
    } catch (err) {
      setActionError("Failed to sign off.");
      console.error(err);
    } finally {
      setIsActionLoading(false);
    }
  }

  if (isLoading) return <PageSkeleton />;
  if (error) return <p className="text-red-600 dark:text-red-400">{error}</p>;
  if (!event) return <p className="text-gray-600 dark:text-gray-300">Event not found</p>;

  const isFull =
    event.maxCapacity !== null &&
    (event._count?.registrations ?? 0) >= event.maxCapacity;
  const hasStarted = eventTiming !== "UPCOMING";
  const canManage = user?.id === event.createdByUserId;

  const registered = event._count?.registrations ?? 0;
  const filledPercent = event.maxCapacity ? Math.min(100, Math.round(registered / event.maxCapacity * 100)) : null;
  const card = "rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800";

  return (
    <div>
      {confirmationDialog}
      {cancelling && <CancelEventModal event={event} onCancel={() => setCancelling(false)} onConfirm={async scope => {
        const updated = await cancelEvent(event.id, scope); setEvent({ ...event, ...updated }); setCancelling(false);
      }} />}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={handleBack}
          className="text-sm font-medium text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300"
        >
          &larr; Back
        </button>
        {isStaff(user?.role) && <Link to={`/admin?tab=events&event=${encodeURIComponent(event.id)}`} className="rounded-lg border border-brand-200 px-3 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:border-brand-800 dark:text-brand-300 dark:hover:bg-brand-950">Manage in admin</Link>}
      </div>

      <EventCover coverId={event.coverId} className="mb-6 max-h-80 rounded-2xl" eager />
      {event.cancelledAt && <div role="status" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
        <strong>Event cancelled.</strong> Registration is closed and reminders have stopped. This page and discussion are kept for reference.
        {event.recurrenceStopped && <p className="mt-1">The recurring series has also been stopped.</p>}
      </div>}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-x-8">
          <div className="flex min-w-0 items-start justify-between gap-4 lg:col-start-1 lg:row-start-1">
            <div className="min-w-0 flex-1 space-y-3">
              <h1 className="min-w-0 break-words text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">{event.name}</h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-gray-700 dark:text-gray-300">
                <span
                  className={`inline-block text-xs font-medium px-3 py-1 rounded-full whitespace-nowrap ${
                    event.visibility === "PUBLIC"
                      ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400"
                      : "bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-400"
                  }`}
                >
                  {event.visibility === "PUBLIC"
                    ? "Public"
                    : event.visibility === "FOLLOWERS_ONLY"
                      ? "Followers only"
                      : "Invite only"}
                </span>
                {event.createdBy && <span>
                  Organized by{" "}
                  <Link
                    to={`/users/${event.createdBy.id}`}
                    className="font-medium text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300"
                  >
                    {event.createdBy.name}
                  </Link>
                </span>}
              </div>
            </div>
            <div className="flex max-w-[50%] shrink-0 flex-col items-stretch gap-1.5">
              {getEventCategories(event).map(category => (
                <span key={category.id} className="max-w-full break-words rounded-full bg-brand-50 px-3 py-1 text-center text-xs font-medium text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                  {category.name}
                </span>
              ))}
            </div>
          </div>

        <aside className="space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className={`${card} space-y-5`}>
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300"><CalendarDays size={20} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="text-xs text-gray-600 dark:text-gray-300">Date</p>
              <p className="font-medium text-gray-900 dark:text-gray-100">
                {formatEventDate(event.date)}
                {event.endDate && ` — ${formatEventDate(event.endDate)}`}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-brand-300"><MapPin size={20} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="text-xs text-gray-600 dark:text-gray-300">Location</p>
              <p className="break-words font-medium text-gray-900 dark:text-gray-100">{event.location}</p>
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-gray-900 dark:text-gray-100">
                <span className="sr-only">Attendees: </span>
                {registered}
                {event.maxCapacity
                  ? ` / ${event.maxCapacity} going`
                  : " going (unlimited places)"}
              </span>
              <Availability event={event} />
            </div>
            {filledPercent !== null && <div aria-hidden="true" className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
              <div className="h-2 rounded-full bg-brand-500" style={{ width: `${filledPercent}%` }} />
            </div>}
          </div>

          {actionError && (
            <p className="text-red-600 dark:text-red-400 text-sm">{actionError}</p>
          )}

          {event.cancelledAt ? null : hasStarted ? (
            <p className="text-sm text-gray-600 dark:text-gray-300 italic">
              {eventState === "ONGOING" ? "Happening now. Registration closed when this event started." : "This event has ended."}
            </p>
          ) : user ? (
            isRegistered ? (
              <button
                onClick={handleUnregister}
                disabled={isActionLoading}
                className="w-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-medium px-4 py-3 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50"
              >
                Leave event
              </button>
            ) : (
              <button
                onClick={handleRegister}
                disabled={isActionLoading || isFull}
                className="w-full bg-brand-600 text-white font-semibold px-4 py-3 rounded-xl hover:bg-brand-700 disabled:opacity-50"
              >
                {isFull ? "Full" : "Join event"}
              </button>
            )
          ) : (
            <p className="text-sm text-gray-700 dark:text-gray-300">
              <Link
                to="/login"
                className="text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 font-medium"
              >
                Sign in
              </Link>{" "}
              to join the event.
            </p>
          )}

          <SaveEventButton eventId={event.id} />

          {user && canManage && (
            <div className="space-y-2 border-t border-gray-100 pt-4 dark:border-gray-700">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-600 dark:text-gray-300">Manage your event</p>
              {!event.cancelledAt && !hasStarted &&
              <button
                onClick={() => navigate(`/events/${event.id}/edit`)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-brand-700 dark:hover:bg-brand-950 dark:hover:text-brand-200"
              >
                <Pencil size={16} aria-hidden="true" />
                Edit event
              </button>}
              {((!event.cancelledAt && eventState !== "ENDED") || (event.cancelledAt && event.isRecurring && !event.recurrenceStopped)) &&
              <button
                onClick={() => setCancelling(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 transition hover:border-red-300 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200 dark:hover:bg-red-950"
              >
                <CircleSlash size={16} aria-hidden="true" />
                {event.cancelledAt ? "Stop recurring series" : "Cancel event"}
              </button>}
              {!hasStarted &&
              <button
                onClick={handleDelete}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium text-gray-600 transition hover:bg-red-50 hover:text-red-700 dark:text-gray-300 dark:hover:bg-red-950/60 dark:hover:text-red-200"
              >
                <Trash2 size={14} aria-hidden="true" />
                Permanently delete
              </button>}
            </div>
          )}

          {user &&
            user.id === event.createdByUserId &&
            !event.cancelledAt &&
            event.visibility === "INVITE_ONLY" && (
              <EventInviteManager eventId={event.id} creatorId={user.id} />
            )}
          </div>

          <EventAttendees key={`${event.id}:${user?.id}:${event._count?.registrations}`} eventId={event.id} />
          {event.createdBy && <EventOrganizerCard key={`${event.createdBy.id}:${user?.id}`} organizer={event.createdBy} />}
        </aside>

        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-2">
          {(event.description || event.isRecurring) && (
            <section className={card}>
              <h2 className="mb-3 text-lg font-semibold text-gray-900 dark:text-gray-100">About this event</h2>
              {event.description && <p className="whitespace-pre-line leading-relaxed text-gray-700 dark:text-gray-200">{event.description}</p>}
              {event.isRecurring && (
                <p className="mt-3 flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <Repeat size={16} aria-hidden="true" /> Takes place: {event.recurrencePattern}
                </p>
              )}
            </section>
          )}

          {eventState === "ENDED" && (
          <section className={`${card} space-y-3`}>
            <RatingDisplay rating={event.rating} label="Event rating" />
            {user && user.id !== event.createdByUserId && isRegistered &&
              eventState === "ENDED" && (
              <div>
                <p className="text-sm text-gray-700 dark:text-gray-200 mb-2">{event.myRating ? "Update your rating" : "Rate this event"}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <div role="group" aria-label="Choose a rating from 1 to 5 stars" className="flex gap-1" onMouseLeave={() => setHoveredRating(0)}>
                    {[1, 2, 3, 4, 5].map(score => (
                      <button key={score} type="button" aria-label={`${score} ${score === 1 ? "star" : "stars"}`}
                        aria-pressed={selectedRating === score} disabled={isRatingLoading}
                        onClick={() => setSelectedRating(score)}
                        onMouseEnter={() => setHoveredRating(score)}
                        onFocus={() => setHoveredRating(score)}
                        onBlur={() => setHoveredRating(0)}
                        className="rounded p-1 text-brand-500 dark:text-brand-400 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-brand-500 disabled:opacity-50">
                        <Star size={28} strokeWidth={1.7} aria-hidden="true" className={`transition-colors ${score <= (hoveredRating || selectedRating) ? "fill-brand-500 dark:fill-brand-400" : "fill-transparent"}`} />
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={handleRating} disabled={!selectedRating || isRatingLoading}
                    className="bg-brand-600 text-white px-3 py-2 rounded-lg text-sm disabled:opacity-50">
                    {isRatingLoading ? "Saving..." : "Save rating"}
                  </button>
                </div>
              </div>
            )}
            {ratingMessage && <p role="status" className="text-sm text-gray-700 dark:text-gray-300">{ratingMessage}</p>}
            <p className="text-xs text-gray-600 dark:text-gray-300">Confirmed attendees can rate after the event ends. Organizers cannot rate their own events.</p>
          </section>
          )}

          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
            <LocationPicker
              latitude={event.latitude}
              longitude={event.longitude}
              readOnly
            />
            <p className="flex items-center gap-2 px-5 py-3 text-sm text-gray-700 dark:text-gray-300">
              <MapPin size={16} aria-hidden="true" className="shrink-0 text-brand-600 dark:text-brand-400" /> {event.location}
            </p>
          </section>

          <EventComments key={`${event.id}:${user?.id ?? "guest"}`} eventId={event.id} />
        </div>

      </div>
    </div>
  );
}
