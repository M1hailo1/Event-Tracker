import FollowLists from "../components/FollowLists";
import InterestSelection from "../components/InterestSelection";
import RatingDisplay from "../components/RatingDisplay";
import { useState, useEffect } from "react";
import { Sun, Moon, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import UserAvatar from "../components/UserAvatar";
import { useAuth } from "../context/useAuth";
import { getMyProfile, getMyStats } from "../api/userApi";
import type { UserProfile, UserStats } from "../types";
import { getTitleForCategory } from "../utils/categoryTitles";
import { useTheme } from "../context/useTheme";
import { PageSkeleton } from "../components/Skeleton";

export default function ProfilePage() {
  const { theme, toggleTheme } = useTheme();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getMyProfile(), getMyStats()])
      .then(([profileData, statsData]) => {
        setProfile(profileData);
        setStats(statsData);
      })
      .catch((err) => {
        setError("Mistake while loading profile");
        console.error(err);
      })
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) return <PageSkeleton kind="profile" />;
  if (error) return <p className="text-red-600 dark:text-red-400">{error}</p>;
  if (!profile) return null;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[22rem_minmax(0,1fr)] xl:gap-8">
      <aside className="space-y-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 text-center dark:border-gray-700 dark:bg-gray-800">
        <UserAvatar id={profile.id} name={profile.name} size="xl" />
        <h1 className="mt-4 break-words text-2xl font-bold text-gray-900 dark:text-gray-100">
          {profile.name}
        </h1>
        {profile.role !== "USER" && (
          <span className="mt-2 inline-block text-xs font-medium bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-300 px-2 py-1 rounded-full whitespace-nowrap">
            {profile.role === "ADMIN" ? "Admin" : "Moderator"}
          </span>
        )}
        <p className="mt-1 break-all text-sm text-gray-600 dark:text-gray-300">
          {profile.email}
        </p>
        <div className="mt-3 flex justify-center"><RatingDisplay rating={profile.organizerRating} label="Organizer rating" /></div>
        <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
          Member since {new Date(profile.createdAt).toLocaleDateString("en-GB")}
        </p>

        {stats && stats.topCategory && (
          <div className="mt-4 inline-block bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300 text-sm font-medium px-4 py-2 rounded-full">
            {getTitleForCategory(stats.topCategory.name)}
          </div>
        )}
      </section>

      <FollowLists userId={profile.id} />
      <section className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-4">
          Settings
        </h2>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {theme === "dark" ? (
              <Moon size={18} className="text-brand-400" />
            ) : (
              <Sun size={18} className="text-brand-600" />
            )}
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                Dark mode
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-300">
                Switch between light and dark theme
              </p>
            </div>
          </div>

          <button
            onClick={toggleTheme}
            role="switch"
            aria-checked={theme === "dark"}
            aria-label="Toggle dark mode"
            className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
              theme === "dark" ? "bg-brand-600" : "bg-gray-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                theme === "dark" ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
        <button type="button" onClick={() => { logout(); navigate("/"); }}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50 dark:border-red-900 dark:text-red-200 dark:hover:bg-red-950/60">
          <LogOut size={16} aria-hidden="true" />
          Sign out
        </button>
      </section>
      </aside>

      <div className="min-w-0 space-y-6">
        <InterestSelection key={profile.id} />
        {stats && (
          <section aria-labelledby="stats-heading" className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
            <h2 id="stats-heading" className="mb-4 text-lg font-semibold text-gray-900 dark:text-gray-100">Statistics</h2>
            <div className="grid gap-6 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <div className="rounded-xl bg-brand-50 p-4 dark:bg-brand-950/60">
                <p className="text-4xl font-bold text-brand-700 dark:text-brand-300">{stats.totalEvents}</p>
                <p className="text-sm text-gray-700 dark:text-gray-300">attended events</p>
              </div>
              {stats.categoryCounts.length > 0 ? (
                <ul className="space-y-3">
                  {stats.categoryCounts.map(c => (
                    <li key={c.categoryId} className="text-sm">
                      <div className="mb-1 flex items-center justify-between gap-3">
                        <span className="text-gray-700 dark:text-gray-200">{c.name}</span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">{c.count}</span>
                      </div>
                      <div aria-hidden="true" className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                        <div className="h-2 rounded-full bg-brand-500" style={{ width: `${Math.round(c.count / Math.max(...stats.categoryCounts.map(x => x.count)) * 100)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="self-center text-sm text-gray-600 dark:text-gray-300">Attend events to see your favourite categories here.</p>}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
