import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { usePagedList } from "./usePagedList";
import { ListMore } from "./ListMore";
import UserAvatar from "./UserAvatar";

type Attendee = { id: string; user: { id: string; name: string } };

const previewLimit = 9;

export default function EventAttendees({ eventId }: { eventId: string }) {
  const list = usePagedList<Attendee>(`/events/${eventId}/attendees`);
  const [showAll, setShowAll] = useState(false);
  const overflow = list.total > previewLimit;
  const preview = list.items.slice(0, overflow ? previewLimit - 1 : previewLimit);
  const hidden = list.total - preview.length;

  return (
    <section aria-labelledby={`attendees-${eventId}`} className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={`attendees-${eventId}`} className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          Attendees{list.total > 0 && <span className="ml-1.5 font-normal text-gray-600 dark:text-gray-300">{list.total}</span>}
        </h2>
        {list.total > 0 && <button type="button" onClick={() => setShowAll(true)} className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300">See all</button>}
      </div>
      {!list.busy && !list.error && list.total === 0 && <p className="text-sm text-gray-600 dark:text-gray-300">No one has joined yet.</p>}
      <ul className="flex flex-wrap gap-2">
        {preview.map(item => (
          <li key={item.id}>
            <Link to={`/users/${item.user.id}`} title={item.user.name} aria-label={item.user.name} className="block rounded-full transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
              <UserAvatar id={item.user.id} name={item.user.name} />
            </Link>
          </li>
        ))}
        {overflow && hidden > 0 && (
          <li>
            <button type="button" onClick={() => setShowAll(true)} aria-label={`Show all ${list.total} attendees`}
              className="flex size-10 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-700 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600">
              +{hidden}
            </button>
          </li>
        )}
      </ul>
      {list.busy && list.items.length === 0 && <p role="status" className="text-sm text-gray-600 dark:text-gray-300">Loading...</p>}
      {list.error && list.items.length === 0 && <ListMore busy={false} error={list.error} hasMore={false} onMore={list.loadMore} />}
      {showAll && <AttendeesDialog list={list} onClose={() => setShowAll(false)} />}
    </section>
  );
}

function AttendeesDialog({ list, onClose }: { list: ReturnType<typeof usePagedList<Attendee>>; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { dialog.current?.showModal(); const current = dialog.current; return () => current?.close(); }, []);
  return (
    <dialog ref={dialog} aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-transparent p-0 shadow-xl backdrop:bg-black/40"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="flex max-h-[80vh] flex-col rounded-2xl bg-white dark:bg-gray-800">
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <h2 id={titleId} className="text-lg font-semibold text-gray-900 dark:text-gray-100">Attendees <span className="font-normal text-gray-600 dark:text-gray-300">{list.total}</span></h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"><X size={18} aria-hidden="true" /></button>
        </div>
        <div className="overflow-y-auto px-5 py-3">
          <ul className="divide-y divide-gray-100 dark:divide-gray-700">
            {list.items.map(item => (
              <li key={item.id}>
                <Link to={`/users/${item.user.id}`} onClick={onClose} className="flex items-center gap-3 rounded-lg py-2.5 text-sm font-medium text-gray-900 hover:text-brand-600 dark:text-gray-100 dark:hover:text-brand-300">
                  <UserAvatar id={item.user.id} name={item.user.name} />
                  <span className="min-w-0 break-words">{item.user.name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <ListMore busy={list.busy} error={list.error} hasMore={list.hasMore} onMore={list.loadMore} />
        </div>
      </div>
    </dialog>
  );
}
