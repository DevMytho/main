import { languageColor } from "@/lib/format";
import type { RepoCardData } from "@/lib/github";

/**
 * Shared project card for both sections. `accent` picks the terminal color
 * (amber for appsec/, cyan for other/); `isWip` renders the placeholder
 * "coming soon" badge state instead of the live-repo metadata row.
 */
export default function ProjectCard({
  project,
  accent,
}: {
  project: RepoCardData;
  accent: "amber" | "cyan";
}) {
  const accentText = accent === "amber" ? "text-accent-amber" : "text-accent-cyan";

  const inner = (
    <>
      <div className="flex items-center justify-between gap-2">
        <h4 className={`truncate text-sm font-semibold ${accentText}`}>
          {project.name}
        </h4>
        {project.isWip ? (
          <span className="shrink-0 border border-accent-amber/50 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-accent-amber">
            wip · coming soon
          </span>
        ) : (
          <span className="shrink-0 text-xs text-muted-foreground">
            [{project.stars} ★]
          </span>
        )}
      </div>

      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
        {project.description || "—"}
      </p>

      {!project.isWip && (
        <div className="mt-3 flex items-center gap-1.5 text-xs">
          {project.language && (
            <>
              <span
                className={`inline-block h-2 w-2 rounded-full ${languageColor(project.language).split(" ")[0].replace("text-", "bg-")}`}
                aria-hidden="true"
              />
              <span>{project.language}</span>
            </>
          )}
          <span className="ml-auto text-[11px] text-muted-foreground">
            {project.isWip ? "" : "gh repo view ↗"}
          </span>
        </div>
      )}
    </>
  );

  if (project.isWip) {
    return (
      <div
        className="border border-border bg-card p-3 opacity-70"
        title="In progress — coming soon"
      >
        {inner}
      </div>
    );
  }

  return (
    <a
      href={project.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block border border-border bg-card p-3 transition-colors hover:border-primary/60 hover:bg-secondary"
    >
      {inner}
    </a>
  );
}
