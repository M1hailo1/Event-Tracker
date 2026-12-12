import FollowLists from "../components/FollowLists";
import { getFollowPage } from "../api/followApi";
import OrganizerEvents from "../components/OrganizerEvents";
import RatingDisplay from "../components/RatingDisplay";
import { useState, useEffect } from "react";
import { useParams, Navigate } from "react-router-dom";
import { getUserById } from "../api/userApi";
import {
  followUser,
  unfollowUser,
} from "../api/followApi";
import type { PublicUser } from "../types";
import { useAuth } from "../context/useAuth";
import { PageSkeleton } from "../components/Skeleton";
import UserAvatar from "../components/UserAvatar";

function isActivelyBanned(bannedUntil: string | null | undefined): boolean {
  if (!bannedUntil) return false;
  return new Date(bannedUntil).getTime() > Date.now();
}

function formatBanStatus(bannedUntil: string): string {
  const until = new Date(bannedUntil);
  if (until.getFullYear() >= 9999) return "Banned permanently";
  return `Banned until ${until.toLocaleString("en-GB")}`;
}

export default function UserProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  return <UserProfile key={`${id}:${user?.id ?? "anonymous"}`} id={id} />;
}

function UserProfile({ id }: { id: string | undefined }) {
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState<PublicUser | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFollowActionLoading, setIsFollowActionLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    Promise.all([getUserById(id), getFollowPage(id, "followers")])
      .then(([profileData, followersData]) => { if (active) { setProfile(profileData); setIsFollowing(followersData.isFollowing); } })
      .catch(() => { if (active) setError("Error loading profile"); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [id, currentUser?.id]);

  async function handleFollowToggle() {
    if (!id) return;
    setIsFollowActionLoading(true);
    try {
      if (isFollowing) {
        await unfollowUser(id);
      } else {
        await followUser(id);
      }
      setIsFollowing(value => !value);
    } catch (err) {
      console.error(err);
    } finally {
      setIsFollowActionLoading(false);
    }
  }

  if (isLoading) return <PageSkeleton kind="profile" />;
  if (error) return <p className="text-red-600 dark:text-red-400">{error}</p>;
  if (!profile)
    return <p className="text-gray-600 dark:text-gray-300">User not found</p>;

  if (currentUser && currentUser.id === profile.id) {
    return <Navigate to="/profile" replace />;
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[22rem_minmax(0,1fr)] xl:gap-8">
      <aside className="space-y-6">
        <section className="rounded-2xl border border-gray-200 bg-white p-6 text-center dark:border-gray-700 dark:bg-gray-800">
          <UserAvatar id={profile.id} name={profile.name} size="xl" />
          <h1 className="mt-4 break-words text-2xl font-bold text-gray-900 dark:text-gray-100">
            {profile.name}
          </h1>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {profile.role !== "USER" && (
              <span className="text-xs font-medium bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-300 px-2 py-1 rounded-full whitespace-nowrap">
                {profile.role === "ADMIN" ? "Admin" : "Moderator"}
              </span>
            )}
            {isActivelyBanned(profile.bannedUntil) && (
              <span className="text-xs font-medium bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400 px-2 py-1 rounded-full">
                {formatBanStatus(profile.bannedUntil!)}
              </span>
            )}
          </div>
          <div className="mt-3 flex justify-center"><RatingDisplay rating={profile.organizerRating} label="Organizer rating" /></div>
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
            Member since{" "}
            {new Date(profile.createdAt).toLocaleDateString("en-GB")}
          </p>
          {currentUser && (
            <button
              onClick={handleFollowToggle}
              disabled={isFollowActionLoading}
              className={`mt-5 w-full rounded-xl px-4 py-2.5 font-semibold disabled:opacity-50 ${
                isFollowing
                  ? "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600"
                  : "bg-brand-600 text-white hover:bg-brand-700"
              }`}
            >
              {isFollowing ? "Unfollow" : "Follow"}
            </button>
          )}
        </section>

        <FollowLists key={`follows:${profile.id}`} userId={profile.id} refreshKey={Number(isFollowing)} />
      </aside>

      <OrganizerEvents key={`events:${profile.id}`} userId={profile.id} name={profile.name} refreshKey={Number(isFollowing)} />
    </div>
  );
}
