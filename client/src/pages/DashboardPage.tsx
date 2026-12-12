import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyDashboard } from "../api/userApi";
import type { DashboardData, DashboardStats } from "../types";
import EventCardGrid from "../components/EventCardGrid";
import { useAuth } from "../context/useAuth";
import { useSavedEvents } from "../context/useSavedEvents";
import { EventCardsSkeleton } from "../components/Skeleton";
import { useEventClock } from "../utils/eventLifecycle";
import { formatCardLocation } from "../utils/formatCardLocation";

const NEXT_UP_LIMIT = 5;

function NextUp({ events, hasMore }: { events: DashboardData["registeredUpcomingEvents"]; hasMore: boolean }) {
  const shown = events.slice(0, NEXT_UP_LIMIT);
  return (
    <section aria-labelledby="next-up-heading" className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
      <h2 id="next-up-heading" className="mb-3 text-base font-semibold text-gray-900 dark:text-gray-100">Next up for you</h2>
      {shown.length === 0 ? (
        <p className="text-sm text-gray-600 dark:text-gray-300">
          You're not attending anything yet. <Link to="/" className="font-medium text-brand-600 dark:text-brand-400 hover:underline">Find an event</Link>
        </p>
      ) : (
        <ol className="space-y-1">
          {shown.map(event => {
            const date = new Date(event.date);
            return (
              <li key={event.id}>
                <Link to={`/events/${event.id}`} className="flex items-center gap-3 rounded-xl p-2 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-brand-500 dark:hover:bg-gray-700/60">
                  <span aria-hidden="true" className="w-12 shrink-0 rounded-xl bg-brand-50 py-1.5 text-center leading-tight dark:bg-brand-950">
                    <span className="block text-[10px] font-bold uppercase text-brand-700 dark:text-brand-300">{date.toLocaleString("en-GB", { month: "short" })}</span>
                    <span className="block text-lg font-bold text-gray-900 dark:text-gray-100">{date.getDate()}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{event.name}</span>
                    <span className="block truncate text-xs text-gray-600 dark:text-gray-300">
                      {date.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {formatCardLocation(event.location)}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
      {(hasMore || events.length > NEXT_UP_LIMIT) && <Link to="/?scope=registered" className="mt-3 block rounded-xl border border-brand-200 py-2 text-center text-sm font-medium text-brand-600 hover:bg-brand-50 dark:border-brand-800 dark:text-brand-400 dark:hover:bg-brand-950">View all</Link>}
    </section>
  );
}

function nextLabel(value: string | null) {
  if (!value) return "Nothing planned yet";
  const date = new Date(value), today = new Date();
  const days = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86400000);
  if (days <= 0) return "Next today";
  if (days === 1) return "Next tomorrow";
  if (days < 7) return `Next on ${date.toLocaleDateString("en-GB", { weekday: "long" })}`;
  return `Next on ${date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function StatTiles({ stats, onSelect }: { stats: DashboardStats; onSelect: (tab: DashboardTab) => void }) {
  const tiles: { tab: DashboardTab; label: string; value: number; detail: string }[] = [
    { tab: "attending", label: "Attending", value: stats.attending, detail: nextLabel(stats.nextAttendingDate) },
    { tab: "saved", label: "Saved", value: stats.saved, detail: stats.savedThisWeek ? `${stats.savedThisWeek} this week` : "None this week" },
    { tab: "organized", label: "Your events", value: stats.organized, detail: stats.organized ? `${plural(stats.peopleGoing, "person", "people")} going` : "Nothing organized yet" },
    { tab: "following", label: "Following", value: stats.following, detail: stats.following ? `${plural(stats.followingEvents, "upcoming event", "upcoming events")}` : "Not following anyone" },
  ];
  return (
    <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {tiles.map(tile => (
        <button key={tile.tab} type="button" onClick={() => onSelect(tile.tab)} aria-controls={`dashboard-panel-${tile.tab}`}
          className="rounded-2xl border border-gray-200 bg-white p-4 text-left transition hover:border-brand-300 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-brand-500 sm:p-5 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-brand-700">
          <span className="block text-sm text-gray-600 dark:text-gray-300">{tile.label}</span>
          <span className="mt-1 block text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">{tile.value}</span>
          <span className="mt-1 block truncate text-xs font-medium text-brand-700 dark:text-brand-300">{tile.detail}</span>
        </button>
      ))}
    </div>
  );
}

const dashboardTabs = [
  { id: "recommendations", label: "Recommendations" },
  { id: "explore", label: "Explore" },
  { id: "saved", label: "Saved" },
  { id: "attending", label: "Attending" },
  { id: "organized", label: "Your events" },
  { id: "following", label: "Following" },
] as const;
type DashboardTab = typeof dashboardTabs[number]["id"];

interface SectionProps {
  title: string;
  subtitle: string;
  events: DashboardData["myUpcomingEvents"];
  emptyText: string;
  hasMore: boolean;
  viewAllTo: string;
  actionTo?: string;
  actionLabel?: string;
}

function DashboardSection({
  title,
  subtitle,
  events,
  emptyText,
  actionTo = "/",
  actionLabel = "Explore events",
  viewAllTo,
  hasMore,
}: SectionProps) {
  return (
    <section>
      <div className="mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">{title}</h2>
        <p className="text-sm text-gray-600 dark:text-gray-300">{subtitle}</p>
      </div>

      {events.length === 0 ? (
        <div className="text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-900/40 border border-dashed border-gray-200 dark:border-gray-700 rounded-xl px-5 py-6">
          <p className="mb-3">{emptyText}</p><Link to={actionTo} className="font-medium text-brand-600 dark:text-brand-400 hover:underline">{actionLabel}</Link>
        </div>
      ) : (
        <div><EventCardGrid events={events} />{hasMore && <Link to={viewAllTo} className="mt-4 inline-block text-sm font-medium text-brand-600 dark:text-brand-400 hover:underline">View all</Link>}</div>
      )}
    </section>
  );
}

export default function DashboardPage() {
  const [selectedTab, setSelectedTab] = useState<DashboardTab>("recommendations");
  const [data, setData] = useState<DashboardData | null>(null);
  const { revision } = useSavedEvents();
  const lifecycleClock = useEventClock(data ? [...data.myUpcomingEvents, ...data.registeredUpcomingEvents, ...data.followingUpcomingEvents, ...(data.savedUpcomingEvents ?? []), ...(data.recommendedEvents ?? []), ...(data.exploreEvents ?? [])] : []);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const { user, isLoading: authLoading } = useAuth();

  useEffect(() => {
    if (!user) return;
    let active = true;

    async function loadDashboard() {
      setIsLoading(true);
      setError("");
      try {
        const dashboardData = await getMyDashboard();
        if (active) setData(dashboardData);
      } catch (err) {
        if (active) setError("Failed to load dashboard");
        console.error(err);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadDashboard();
    return () => { active = false; };
  }, [user, lifecycleClock, revision]);

  if (authLoading && !user) return <EventCardsSkeleton />;
  if (!user) {
    return (
      <p className="text-gray-600 dark:text-gray-300">
        You must be logged in to view your dashboard.
      </p>
    );
  }

  if (isLoading && !data) return <EventCardsSkeleton />;
  if (error) return <p className="text-red-600 dark:text-red-400">{error}</p>;
  if (!data) return null;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-gray-600 dark:text-gray-300">{new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">Welcome back, {user.name.trim().split(/\s+/)[0]}</h1>
        </div>
        <Link to="/profile" className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300">Manage interests</Link>
      </div>
      {data.stats && <StatTiles stats={data.stats} onSelect={tab => { setSelectedTab(tab); document.getElementById(`dashboard-tab-${tab}`)?.scrollIntoView({ block: "nearest", inline: "nearest" }); }} />}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-8">
      <div className="min-w-0 rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
      <div role="tablist" aria-label="Dashboard sections" className="flex gap-1 overflow-x-auto border-b border-gray-200 px-3 dark:border-gray-700">
        {dashboardTabs.map((tab, index) => <button key={tab.id} type="button" role="tab" id={`dashboard-tab-${tab.id}`} aria-controls={`dashboard-panel-${tab.id}`} aria-selected={selectedTab === tab.id} tabIndex={selectedTab === tab.id ? 0 : -1}
          onClick={() => setSelectedTab(tab.id)}
          onKeyDown={event => {
            let next: number;
            if (event.key === "ArrowRight") next = (index + 1) % dashboardTabs.length;
            else if (event.key === "ArrowLeft") next = (index + dashboardTabs.length - 1) % dashboardTabs.length;
            else if (event.key === "Home") next = 0;
            else if (event.key === "End") next = dashboardTabs.length - 1;
            else return;
            event.preventDefault();
            setSelectedTab(dashboardTabs[next].id);
            document.getElementById(`dashboard-tab-${dashboardTabs[next].id}`)?.focus();
          }}
          className={`shrink-0 border-b-[3px] px-3 py-3.5 text-sm transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500 ${selectedTab === tab.id ? "border-brand-500 font-semibold text-brand-700 dark:border-brand-400 dark:text-brand-300" : "border-transparent font-medium text-gray-700 hover:text-gray-900 dark:text-gray-200 dark:hover:text-white"}`}>{tab.label}</button>)}
      </div>
      {dashboardTabs.map(tab => <div key={tab.id} role="tabpanel" id={`dashboard-panel-${tab.id}`} aria-labelledby={`dashboard-tab-${tab.id}`} hidden={selectedTab !== tab.id} tabIndex={0} className="rounded-b-2xl p-5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-500 sm:p-6">
      {selectedTab === tab.id && <>
      {tab.id === "recommendations" && <>
      <DashboardSection title="Recommended for you" subtitle="Based on your interests, saved events and past registrations" events={data.recommendedEvents ?? []} emptyText="No matching upcoming events yet. Update your interests on your profile or browse all events." hasMore={false} viewAllTo="/" />
      </>}
      {tab.id === "explore" && <DashboardSection title="Explore something new" subtitle="Upcoming events outside the categories in your interests and activity" events={data.exploreEvents ?? []} emptyText="No different categories to explore right now. Browse all events for more options." hasMore={false} viewAllTo="/" />}
      {tab.id === "saved" && <DashboardSection
        hasMore={data.hasMore?.savedUpcomingEvents ?? false}
        viewAllTo="/saved"
        title="Saved events"
        subtitle="Events you've bookmarked for later"
        events={data.savedUpcomingEvents ?? []}
        emptyText="You haven't saved any upcoming or ongoing events."
      />}

      {tab.id === "attending" && <DashboardSection
        hasMore={data.hasMore?.registeredUpcomingEvents ?? false}
        viewAllTo="/?scope=registered"
        title="Attending"
        subtitle="Upcoming and ongoing events you're registered for"
        events={data.registeredUpcomingEvents}
        emptyText="You're not registered for any upcoming or ongoing events."
      />}

      {tab.id === "organized" && <DashboardSection
        hasMore={data.hasMore?.myUpcomingEvents ?? false}
        viewAllTo="/?scope=organized"
        title="Your events"
        subtitle="Upcoming and ongoing events you're organizing"
        events={data.myUpcomingEvents}
        emptyText="You have no upcoming or ongoing events."
        actionTo="/events/new" actionLabel="Create an event"
      />}

      {tab.id === "following" && <DashboardSection
        hasMore={data.hasMore?.followingUpcomingEvents ?? false}
        viewAllTo="/?scope=following"
        title="From people you follow"
        subtitle="Upcoming and ongoing events you haven't registered for yet"
        events={data.followingUpcomingEvents}
        emptyText="No upcoming or ongoing events from people you follow right now."
      />}
      </>}
      </div>)}
      </div>
      <aside className="space-y-6">
        <NextUp events={data.registeredUpcomingEvents} hasMore={data.hasMore?.registeredUpcomingEvents ?? false} />
      </aside>
      </div>
    </div>
  );
}
