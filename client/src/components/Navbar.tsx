import { isStaff } from "../utils/roles";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { CalendarDays, Menu, Plus, X } from "lucide-react";
import { useAuth } from "../context/useAuth";
import NotificationBell from "./NotificationBell";
import UserAvatar from "./UserAvatar";

const pill = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive
    ? "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-200"
    : "text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-200 dark:hover:bg-gray-700/60 dark:hover:text-white"}`;

const menuItem = ({ isActive }: { isActive: boolean }) =>
  `block rounded-lg px-3 py-2.5 text-sm font-medium ${isActive
    ? "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-200"
    : "text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700/60"}`;

export default function Navbar() {
  const { user } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const close = () => setIsMenuOpen(false);

  const links = user
    ? [
        { to: "/", label: "Events", end: true },
        { to: "/dashboard", label: "Dashboard" },
        { to: "/saved", label: "Saved events" },
        ...(isStaff(user.role) ? [{ to: "/admin", label: user.role === "ADMIN" ? "Admin" : "Moderator" }] : []),
      ]
    : [{ to: "/", label: "Events", end: true }];

  return (
    <nav className="border-b border-gray-200 bg-white px-4 py-3 sm:px-6 dark:border-gray-700 dark:bg-gray-800">
      <div className="mx-auto flex max-w-[90rem] items-center gap-6">
        <Link to="/" onClick={close} className="flex shrink-0 items-center gap-2 text-xl font-bold text-brand-600 dark:text-brand-400">
          <CalendarDays size={28} aria-hidden="true" />
          <span>EventTracker</span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {links.map(link => <NavLink key={link.to} to={link.to} end={link.end} className={pill}>{link.label}</NavLink>)}
        </div>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <Link to="/events/new" onClick={close}
                className="hidden items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 sm:inline-flex">
                <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
                Create event
              </Link>
              <NotificationBell />
              <NavLink to="/profile" onClick={close} aria-label="My profile" title="My profile"
                className={({ isActive }) => `rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 ${isActive ? "ring-2 ring-brand-500 ring-offset-2 ring-offset-white dark:ring-offset-gray-800" : "hover:opacity-90"}`}>
                <UserAvatar id={user.id} name={user.name} />
              </NavLink>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <NavLink to="/login" className={pill}>Sign in</NavLink>
              <Link to="/register" className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Register</Link>
            </div>
          )}
          <button
            className="flex size-10 items-center justify-center rounded-xl text-gray-700 hover:bg-gray-100 lg:hidden dark:text-gray-200 dark:hover:bg-gray-700/60"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="mx-auto mt-3 max-w-[90rem] space-y-1 border-t border-gray-100 pt-3 pb-1 lg:hidden dark:border-gray-700">
          {links.map(link => <NavLink key={link.to} to={link.to} end={link.end} onClick={close} className={menuItem}>{link.label}</NavLink>)}
          {user && <>
            <NavLink to="/profile" onClick={close} className={menuItem}>My profile</NavLink>
            <Link to="/events/new" onClick={close}
              className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 sm:hidden">
              <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
              Create event
            </Link>
          </>}
          {!user && <div className="space-y-1 sm:hidden">
            <NavLink to="/login" onClick={close} className={menuItem}>Sign in</NavLink>
            <Link to="/register" onClick={close} className="mt-2 block rounded-xl bg-brand-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-700">Register</Link>
          </div>}
        </div>
      )}
    </nav>
  );
}
