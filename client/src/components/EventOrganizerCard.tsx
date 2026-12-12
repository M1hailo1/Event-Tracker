import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getUserById } from "../api/userApi";
import { getEventPage } from "../api/eventsApi";
import { followUser, getFollowPage, unfollowUser } from "../api/followApi";
import { useAuth } from "../context/useAuth";
import type { RatingSummary } from "../types";
import UserAvatar from "./UserAvatar";

type Summary = { rating?: RatingSummary; upcoming: number | null; isFollowing: boolean };

export default function EventOrganizerCard({ organizer }: { organizer: { id: string; name: string } }) {
  const { user } = useAuth();
  const canFollow = !!user && user.id !== organizer.id;
  const [summary, setSummary] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      getUserById(organizer.id).then(profile => profile.organizerRating).catch(() => undefined),
      getEventPage({ organizerId: organizer.id }).then(page => page.total).catch(() => null),
      canFollow ? getFollowPage(organizer.id, "followers").then(page => page.isFollowing).catch(() => false) : Promise.resolve(false),
    ]).then(([rating, upcoming, isFollowing]) => { if (active) setSummary({ rating, upcoming, isFollowing }); });
    return () => { active = false; };
  }, [organizer.id, canFollow]);

  async function toggleFollow() {
    if (!summary || busy) return;
    setBusy(true); setError("");
    try {
      if (summary.isFollowing) await unfollowUser(organizer.id); else await followUser(organizer.id);
      setSummary({ ...summary, isFollowing: !summary.isFollowing });
    } catch {
      setError("Could not update follow. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const details = [
    summary?.upcoming != null && `${summary.upcoming} upcoming ${summary.upcoming === 1 ? "event" : "events"}`,
    summary?.rating?.count ? `rated ${summary.rating.average!.toFixed(1)} (${summary.rating.count})` : summary && "no ratings yet",
  ].filter(Boolean).join(" · ");

  return (
    <section aria-label="Organizer" className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
      <p className="mb-3 text-xs font-medium uppercase tracking-wide text-gray-600 dark:text-gray-300">Organizer</p>
      <div className="flex items-center gap-3">
        <UserAvatar id={organizer.id} name={organizer.name} size="lg" />
        <div className="min-w-0 flex-1">
          <Link to={`/users/${organizer.id}`} className="block break-words font-semibold text-gray-900 hover:text-brand-600 dark:text-gray-100 dark:hover:text-brand-300">{organizer.name}</Link>
          <p className="text-xs text-gray-600 dark:text-gray-300">{details || " "}</p>
        </div>
        {canFollow && summary && (
          <button type="button" onClick={toggleFollow} disabled={busy} aria-pressed={summary.isFollowing}
            className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium disabled:opacity-50 ${summary.isFollowing
              ? "border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
              : "border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950 dark:text-brand-200 dark:hover:bg-brand-900"}`}>
            {summary.isFollowing ? "Following" : "Follow"}
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </section>
  );
}
