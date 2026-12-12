import { useState, useEffect } from "react";
import type { FormEvent, ReactNode } from "react";
import { Check, Globe, MapPin, Mail, Users, type LucideIcon } from "lucide-react";
import EventFormPreview from "./EventFormPreview";
import { isAxiosError } from "axios";
import { getAllCategories } from "../api/categoriesApi";
import CategoryPicker from "./CategoryPicker";
import type { Category, RecurrencePattern, EventVisibility } from "../types";
import LocationPicker from "./LocationPicker";
import EventCoverPicker from "./EventCoverPicker";

export interface EventFormValues {
  coverId: string | null;
  name: string;
  description?: string;
  categoryIds: string[];
  date: string;
  endDate?: string | null;
  location: string;
  latitude: number;
  longitude: number;
  maxCapacity?: number;
  isRecurring?: boolean;
  recurrencePattern?: RecurrencePattern;
  visibility?: EventVisibility;
}

interface EventFormProps {
  initialData?: {
    coverId: string | null;
    name: string;
    description: string | null;
    categoryIds: string[];
    date: string;
    endDate: string | null;
    location: string;
    latitude: number;
    longitude: number;
    maxCapacity: number | null;
    isRecurring: boolean;
    recurrencePattern: RecurrencePattern | null;
    visibility: EventVisibility;
  };
  onSubmit: (values: EventFormValues) => Promise<void>;
  onCancel: () => void;
  submitLabel: string;
}

function toDatetimeLocalValue(isoDate: string): string {
  const d = new Date(isoDate);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const inputClass =
  "w-full border border-gray-400 dark:border-gray-500 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500";
const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1";

const frequencyOptions: { value: RecurrencePattern | "NONE"; label: string }[] = [
  { value: "NONE", label: "Just once" },
  { value: "DAILY", label: "Every day" },
  { value: "WEEKLY", label: "Every week" },
  { value: "MONTHLY", label: "Every month" },
  { value: "YEARLY", label: "Every year" },
];

const visibilityOptions: { value: EventVisibility; title: string; text: string; icon: LucideIcon }[] = [
  { value: "PUBLIC", title: "Public", text: "Anyone can find and join it.", icon: Globe },
  { value: "FOLLOWERS_ONLY", title: "Followers only", text: "Only people who follow you.", icon: Users },
  { value: "INVITE_ONLY", title: "Invite only", text: "Only people you invite.", icon: Mail },
];

function extractErrorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const backendError = err.response?.data?.error;

    if (typeof backendError === "string") {
      return backendError;
    }

    if (backendError?.fieldErrors) {
      const firstFieldError = Object.values(
        backendError.fieldErrors as Record<string, string[]>,
      ).flat()[0];
      if (firstFieldError) return firstFieldError;
    }

    const firstFormError = backendError?.formErrors?.[0];
    if (typeof firstFormError === "string") return firstFormError;
  }

  return "Failed to create/edit event";
}

export default function EventForm({
  initialData,
  onSubmit,
  onCancel,
  submitLabel,
}: EventFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [coverId, setCoverId] = useState<string | null>(initialData?.coverId ?? null);
  const [name, setName] = useState(initialData?.name ?? "");
  const [description, setDescription] = useState(
    initialData?.description ?? "",
  );
  const [categoryIds, setCategoryIds] = useState<string[]>(initialData?.categoryIds ?? []);
  const [date, setDate] = useState(
    initialData ? toDatetimeLocalValue(initialData.date) : "",
  );
  const [endDate, setEndDate] = useState(
    initialData?.endDate ? toDatetimeLocalValue(initialData.endDate) : "",
  );
  const [location, setLocation] = useState(initialData?.location ?? "");
  const [latitude, setLatitude] = useState<number | null>(
    initialData?.latitude ?? null,
  );
  const [longitude, setLongitude] = useState<number | null>(
    initialData?.longitude ?? null,
  );
  const [maxCapacity, setMaxCapacity] = useState(
    initialData?.maxCapacity?.toString() ?? "",
  );
  const [frequency, setFrequency] = useState<RecurrencePattern | "NONE">(
    initialData?.isRecurring && initialData.recurrencePattern
      ? initialData.recurrencePattern
      : "NONE",
  );
  const [visibility, setVisibility] = useState<EventVisibility>(
    initialData?.visibility ?? "PUBLIC",
  );
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    getAllCategories()
      .then(setCategories)
      .catch(() => setError("Unable to load categories. Please reload and try again."));
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Title must be at least 2 characters");
      return;
    }
    if (!categoryIds.length || categoryIds.length > 3) {
      setError("Choose 1 to 3 categories");
      return;
    }
    if (latitude === null || longitude === null) {
      setError("Choose location on map");
      return;
    }
    if (location.trim().length < 2) {
      setError("Enter an address or place name of at least 2 characters");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        coverId,
        name,
        description: description || undefined,
        categoryIds,
        date: new Date(date).toISOString(),
        endDate: endDate ? new Date(endDate).toISOString() : null,
        location,
        latitude,
        longitude,
        maxCapacity: maxCapacity ? parseInt(maxCapacity) : undefined,
        isRecurring: frequency !== "NONE",
        recurrencePattern: frequency !== "NONE" ? frequency : undefined,
        visibility,
      });
    } catch (err) {
      setError(extractErrorMessage(err));
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  }

  const categoryNames = categoryIds.map(id => categories.find(category => category.id === id)?.name).filter((value): value is string => !!value);
  const checklist = [
    { label: "Title (at least 2 characters)", done: name.trim().length >= 2 },
    { label: "At least one category", done: categoryIds.length > 0 },
    { label: "Start date and time", done: date.length > 0 },
    { label: "Place picked on the map", done: latitude !== null && longitude !== null },
  ];

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-8">
      <div className="min-w-0 space-y-6">
        <FormSection step={1} title="The basics" hint="What is it, and what should people expect?">
          <div>
            <label htmlFor="event-name" className={labelClass}>Title</label>
            <input
              id="event-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="e.g. Sunday morning run by the river"
              className={`${inputClass} py-3 text-base font-medium`}
            />
          </div>
          <div>
            <label htmlFor="event-description" className={labelClass}>Description <span className="font-normal text-gray-600 dark:text-gray-300">(optional)</span></label>
            <textarea
              id="event-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              placeholder="Share the plan, what to bring and who it's for."
              className={inputClass}
            />
          </div>
          <CategoryPicker categories={categories} value={categoryIds} onChange={setCategoryIds} disabled={isSubmitting} />
        </FormSection>

        <FormSection step={2} title="When" hint="Registration closes automatically when the event starts.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="event-start" className={labelClass}>Starts</label>
              <input
                id="event-start"
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="event-end" className={labelClass}>Ends <span className="font-normal text-gray-600 dark:text-gray-300">(optional)</span></label>
              <input
                id="event-end"
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={date || new Date().toISOString().slice(0, 16)}
                className={inputClass}
              />
            </div>
          </div>
          <fieldset>
            <legend className={labelClass}>Repeats</legend>
            <div className="flex flex-wrap gap-2">
              {frequencyOptions.map(option => (
                <label key={option.value} className={`relative cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-500 has-focus-visible:ring-offset-2 dark:has-focus-visible:ring-offset-gray-800 ${frequency === option.value ? "border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-950 dark:text-brand-200" : "border-gray-300 text-gray-700 hover:border-brand-300 dark:border-gray-600 dark:text-gray-200"}`}>
                  <input type="radio" name="frequency" value={option.value} checked={frequency === option.value}
                    onChange={() => setFrequency(option.value)} className="absolute inset-0 cursor-pointer opacity-0" />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
        </FormSection>

        <FormSection step={3} title="Where" hint="Click the map to drop a pin. We'll fill in the address, and you can edit it.">
          <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
            <LocationPicker
              latitude={latitude}
              longitude={longitude}
              onLocationSelect={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
              onAddressFound={(address) => setLocation(address)}
            />
          </div>
          <div>
            <label htmlFor="event-location" className={labelClass}>Address or place name</label>
            <div className="relative">
              <MapPin size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-300" />
              <input
                id="event-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
                placeholder="e.g. Riverside Park, east gate"
                className={`${inputClass} pl-9`}
              />
            </div>
            {latitude !== null && longitude !== null && (
              <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                Pin at {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </p>
            )}
          </div>
        </FormSection>

        <FormSection step={4} title="Who can join" hint="You can invite specific followers after creating an invite-only event.">
          <fieldset>
            <legend className={labelClass}>Visibility</legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {visibilityOptions.map(({ value, title, text, icon: Icon }) => (
                <label key={value} className={`relative flex cursor-pointer flex-col gap-1 rounded-xl border-2 p-4 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-500 has-focus-visible:ring-offset-2 dark:has-focus-visible:ring-offset-gray-800 ${visibility === value ? "border-brand-500 bg-brand-50 dark:border-brand-400 dark:bg-brand-950/60" : "border-gray-200 hover:border-brand-300 dark:border-gray-600"}`}>
                  <input type="radio" name="visibility" value={value} checked={visibility === value}
                    onChange={() => setVisibility(value)} className="absolute inset-0 cursor-pointer opacity-0" />
                  <Icon size={20} aria-hidden="true" className={visibility === value ? "text-brand-600 dark:text-brand-300" : "text-gray-600 dark:text-gray-300"} />
                  <span className="font-semibold text-gray-900 dark:text-gray-100">{title}</span>
                  <span className="text-xs text-gray-600 dark:text-gray-300">{text}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="max-w-xs">
            <label htmlFor="event-capacity" className={labelClass}>Capacity <span className="font-normal text-gray-600 dark:text-gray-300">(optional)</span></label>
            <input
              id="event-capacity"
              type="number"
              value={maxCapacity}
              onChange={(e) => setMaxCapacity(e.target.value)}
              min={1}
              placeholder="Unlimited"
              className={inputClass}
            />
          </div>
        </FormSection>

        <FormSection step={5} title="Cover" hint="Optional. Pick an illustration, or the card shows your main category icon.">
          <EventCoverPicker value={coverId} onChange={setCoverId} disabled={isSubmitting} showIntro={false} />
        </FormSection>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6">
        <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">Preview</p>
        <EventFormPreview name={name} coverId={coverId} categoryNames={categoryNames} date={date} endDate={endDate} location={location} maxCapacity={maxCapacity} />
        <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800">
          <ul className="space-y-2" aria-label="Required details">
            {checklist.map(item => (
              <li key={item.label} className={`flex items-center gap-2 text-sm ${item.done ? "text-gray-900 dark:text-gray-100" : "text-gray-600 dark:text-gray-300"}`}>
                <span className={`flex size-5 shrink-0 items-center justify-center rounded-full ${item.done ? "bg-brand-600 text-white" : "border border-gray-400 dark:border-gray-500"}`}>
                  {item.done && <Check size={12} strokeWidth={3} aria-hidden="true" />}
                </span>
                {item.label}<span className="sr-only">{item.done ? " (done)" : " (missing)"}</span>
              </li>
            ))}
          </ul>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : submitLabel}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="w-full rounded-xl px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
        </div>
      </aside>
    </form>
  );
}

function FormSection({ step, title, hint, children }: { step: number; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 dark:border-gray-700 dark:bg-gray-800">
      <div className="mb-5 flex items-start gap-3">
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">{step}</span>
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300">{hint}</p>
        </div>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}
