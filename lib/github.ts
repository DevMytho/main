import siteConfig from "@/site.config";
import type { FallbackRepo, ProjectEntry } from "@/site.config";

export interface RepoCardData {
  name: string;
  description: string;
  language: string | null;
  stars: number;
  url: string;
  /** True when the card is a "coming soon" placeholder (skips GitHub fetch). */
  isWip?: boolean;
}

interface GitHubRepoResponse {
  description: string | null;
  language: string | null;
  stargazers_count: number;
  html_url: string;
}

/**
 * Fetches repo metadata for every project in site.config.ts via the
 * unauthenticated GitHub REST API. Any failure (rate limit, network, 404)
 * degrades gracefully to the curated fallback in site.config.ts so the
 * pane never renders empty.
 *
 * Cached with `next.revalidate` so we hit GitHub at most once per
 * revalidateMinutes across all requests.
 */
export async function getProjects(): Promise<Record<string, RepoCardData>> {
  const entries: (ProjectEntry & { sectionId: string })[] = siteConfig.projectSections.flatMap(
    (section) =>
      section.repos.map((repo) => ({
        ...repo,
        sectionId: section.id,
      })),
  );

  const results = await Promise.all(
    entries.map(async (entry): Promise<RepoCardData> => {
      const url =
        entry.url ?? `https://github.com/${siteConfig.github.user}/${entry.repo ?? entry.name}`;

      if (entry.status === "wip") {
        return {
          name: entry.name,
          description: entry.description ?? "Work in progress",
          language: null,
          stars: 0,
          url,
          isWip: true,
        };
      }

      try {
        const res = await fetch(
          `https://api.github.com/repos/${siteConfig.github.user}/${entry.repo ?? entry.name}`,
          {
            headers: {
              Accept: "application/vnd.github+json",
              // Optional: set GITHUB_TOKEN to raise the 60 req/h unauthenticated limit.
              ...(process.env.GITHUB_TOKEN
                ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
                : {}),
            },
            next: { revalidate: siteConfig.github.revalidateMinutes * 60 },
          },
        );

        if (!res.ok) throw new Error(`GitHub API responded ${res.status}`);

        const data = (await res.json()) as GitHubRepoResponse;
        return {
          name: entry.name,
          description: data.description ?? entry.description ?? "",
          language: data.language,
          stars: data.stargazers_count,
          url: data.html_url ?? url,
        };
      } catch {
        const fallbacks = siteConfig.fallbackRepos as Record<string, FallbackRepo | undefined>;
        const fallback = fallbacks[entry.name];
        return {
          name: entry.name,
          description: fallback?.description ?? entry.description ?? "",
          language: fallback?.language ?? null,
          stars: fallback?.stars ?? 0,
          url,
        };
      }
    }),
  );

  return Object.fromEntries(results.map((r) => [r.name, r]));
}
