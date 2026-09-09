/** Language → terminal color class for the little dot next to a repo language. */
const languageColors: Record<string, string> = {
  TypeScript: "text-blue-400",
  JavaScript: "text-yellow-400",
  Python: "text-emerald-400",
  Rust: "text-orange-400",
  Kotlin: "text-purple-400",
  Go: "text-cyan-400",
  Java: "text-red-400",
  Shell: "text-lime-400",
  HTML: "text-orange-300",
  CSS: "text-sky-400",
};

export function languageColor(language: string | null): string {
  return (language && languageColors[language]) || "text-zinc-400";
}

/** "3 days ago" style relative time, stable between server and client render. */
export function timeAgo(dateStr: string): string {
  const then = new Date(dateStr).getTime();
  if (Number.isNaN(then)) return "";

  const seconds = Math.floor((Date.now() - then) / 1000);

  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.floor(months / 12);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}
