import { useNavigate } from "react-router-dom";
import { createEvent } from "../api/eventsApi";
import type { CreateEventPayload } from "../api/eventsApi";
import EventForm from "../components/EventForm";
import { useAuth } from "../context/useAuth";

export default function CreateEventPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!user) {
    return (
      <p className="text-gray-600 dark:text-gray-300">
        You must be logged in to create events.
      </p>
    );
  }

  async function handleCreate(values: CreateEventPayload) {
    const event = await createEvent(values);
    navigate(`/events/${event.id}`);
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100">Create event</h1>
        <p className="mt-1 text-gray-600 dark:text-gray-300">Five short steps. The preview updates as you type.</p>
      </div>
      <EventForm
        onSubmit={handleCreate}
        onCancel={() => navigate("/")}
        submitLabel="Create event"
      />
    </div>
  );
}
