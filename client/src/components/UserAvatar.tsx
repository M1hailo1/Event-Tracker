const palette = [
  "bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-100",
  "bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-100",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-100",
  "bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-100",
  "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-100",
  "bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-100",
  "bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-100",
  "bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-100",
];

function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map(word => [...word][0]!.toUpperCase()).join("") || "?";
}

function toneOf(seed: string) {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return palette[Math.abs(hash) % palette.length];
}

const dimensionsBySize = { sm: "size-9 text-xs", md: "size-10 text-xs", lg: "size-12 text-base", xl: "mx-auto size-20 text-2xl" };

export default function UserAvatar({ id, name, size = "md" }: { id: string; name: string; size?: keyof typeof dimensionsBySize }) {
  const dimensions = dimensionsBySize[size];
  return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${dimensions} ${toneOf(id)}`}>{initialsOf(name)}</span>;
}
