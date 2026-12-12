import type { Event } from "../types";
import EventCard from "./EventCard";

export default function EventCardGrid({ events }: { events: Event[] }) {
  return <div className="@container"><div role="list" aria-label="Events" className="grid grid-cols-1 gap-6 @2xl:grid-cols-2 @4xl:grid-cols-3 @6xl:grid-cols-4">
    {events.map(event => <div key={event.id} role="listitem" className="min-w-0">
      <EventCard event={event} />
    </div>)}
  </div></div>;
}
