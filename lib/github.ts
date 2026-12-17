import siteConfig from "@/site.config";
import type { FallbackRepo, ProjectEntry, ProjectSectionConfig } from "@/site.config";

export interface RepoCardData {
  name: string;
  description: string;
  language: string | null;
  stars: number;
  url: string;
  /** True when the card is a "coming soon" placeholder (skips GitHub fetch). */
  isWip?: boolean;
}

export interface ProjectSectionData {
  id: string;
  index: string;
  title: string;
  accent: "amber" | "cyan";
  repos: RepoCardData[];
}

interface GitHubRepoResponse {
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  html_url: string;
  fork: boolean;
  pushed_at: string | null;
  topics?: string[];
  default_branch?: string;
}

const githubHeaders = (): Record<string, string> => ({
  Accept: "application/vnd.github+json",
  // Optional: set GITHUB_TOKEN to raise the 60 req/h unauthenticated limit.
  ...(process.env.GITHUB_TOKEN
    ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
    : {}),
});

/**
 * Fetches every public repo of the configured user in one API call
 * (newest push first). Cached with `next.revalidate`.
 */
async function fetchPublicRepos(): Promise<GitHubRepoResponse[] | null> {
  try {
    const res = await fetch(
      `https://api.github.com/users/${siteConfig.github.user}/repos?per_page=100&sort=pushed&direction=desc`,
      {
        headers: githubHeaders(),
        next: { revalidate: siteConfig.github.revalidateMinutes * 60 },
      },
    );

    if (!res.ok) throw new Error(`GitHub API responded ${res.status}`);

    const data = (await res.json()) as GitHubRepoResponse[];
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

/** Fetches a repo's README as plain text (best-effort, never throws). */
async function fetchReadme(repo: GitHubRepoResponse): Promise<string> {
  const user = siteConfig.github.user;
  const branches = ["HEAD", repo.default_branch, "main", "master"].filter(
    (b): b is string => Boolean(b),
  );

  for (const branch of [...new Set(branches)]) {
    try {
      const res = await fetch(
        `https://raw.githubusercontent.com/${user}/${repo.name}/${branch}/README.md`,
        { next: { revalidate: siteConfig.github.revalidateMinutes * 60 } },
      );
      if (res.ok) {
        const text = await res.text();
        if (text && text.length > 0) return text;
      }
    } catch {
      // try next branch
    }
  }

  // Fallback to the GitHub API raw endpoint.
  try {
    const res = await fetch(
      `https://api.github.com/repos/${user}/${repo.name}/readme`,
      {
        headers: { ...githubHeaders(), Accept: "application/vnd.github.raw" },
        next: { revalidate: siteConfig.github.revalidateMinutes * 60 },
      },
    );
    if (res.ok) return await res.text();
  } catch {
    // ignore
  }

  return "";
}

/** Curated fallback card for a configured entry (used when the API fails). */
function fallbackCard(entry: ProjectEntry): RepoCardData {
  const fallbacks = siteConfig.fallbackRepos as Record<string, FallbackRepo | undefined>;
  const fallback = fallbacks[entry.name];

  return {
    name: entry.name,
    description: fallback?.description ?? entry.description ?? "",
    language: fallback?.language ?? null,
    stars: fallback?.stars ?? 0,
    url:
      entry.url ??
      `https://github.com/${siteConfig.github.user}/${entry.repo ?? entry.name}`,
  };
}

/** Live card for a configured entry, falling back when the repo is missing. */
function liveCard(entry: ProjectEntry, repo: GitHubRepoResponse | undefined): RepoCardData {
  const base = fallbackCard(entry);
  if (!repo) return base;

  return {
    name: entry.name,
    description: repo.description ?? entry.description ?? base.description,
    language: repo.language,
    stars: repo.stargazers_count,
    url: repo.html_url ?? base.url,
  };
}

/**
 * Scores how well a repo fits a section using its GitHub topics, README and
 * description. Returns 0 when nothing matches.
 */
function scoreSection(
  repo: GitHubRepoResponse,
  readme: string,
  section: ProjectSectionConfig,
): number {
  const topics = (repo.topics ?? []).map((t) => t.toLowerCase());
  const haystack = `${repo.name} ${repo.description ?? ""} ${readme}`.toLowerCase();

  let score = 0;

  for (const topic of section.topics ?? []) {
    if (topics.includes(topic.toLowerCase())) score += 6;
  }

  for (const keyword of section.keywords ?? []) {
    const kw = keyword.toLowerCase().trim();
    if (kw.length === 0) continue;
    // Use word boundaries so short tokens (e.g. "ml", "ai") do not match
    // inside unrelated words (e.g. "html", "again").
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b${escaped}\\b`, "gi");
    const matches = haystack.match(re);
    const count = Math.min(matches ? matches.length : 0, 5);
    score += count;
  }

  return score;
}

/**
 * Picks the best section for an auto-featured repo. Falls back to the last
 * section (the "other/" bucket) when nothing scores.
 */
function classifyRepo(
  repo: GitHubRepoResponse,
  readme: string,
  sections: ProjectSectionData[],
): number {
  const configSections = siteConfig.projectSections;
  let bestIndex = sections.length - 1;
  let bestScore = 0;

  configSections.forEach((section, i) => {
    // The last section is the catch-all "other/" bucket: never auto-pick it
    // via scoring; it is the default when nothing else scores well.
    if (i === configSections.length - 1) return;
    const score = scoreSection(repo, readme, section);
    if (score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  });

  // Require a minimum signal before moving a repo out of "other/".
  if (bestScore < 3) return sections.length - 1;

  return bestIndex;
}

/**
 * Builds the project sections for the pane:
 *
 * 1. Curated entries from `siteConfig.projectSections` keep their section,
 *    order, display name, description override and `wip` placeholder, but
 *    pull live stars/language/description from GitHub.
 * 2. Every other public repo is auto-featured: its README is fetched and it
 *    is sorted into the section that best matches its topics/keywords
 *    (research, appsec, data-ml, ...). Unmatched repos land in "other/".
 * 3. Forks, the profile-README repo and names in `github.exclude` are
 *    skipped. If the GitHub API is unreachable, curated entries degrade to
 *    `fallbackRepos` and no auto repos are added.
 */
export async function getProjectSections(): Promise<ProjectSectionData[]> {
  const repos = await fetchPublicRepos();

  const sections: ProjectSectionData[] = siteConfig.projectSections.map((section) => ({
    id: section.id,
    index: section.index,
    title: section.title,
    accent: section.accent,
    repos: section.repos.map((entry: ProjectEntry) => {
      if (entry.status === "wip") {
        const slug = entry.repo ?? entry.name;
        return {
          name: entry.name,
          description: entry.description ?? "Work in progress",
          language: null,
          stars: 0,
          url:
            entry.url ??
            `https://github.com/${siteConfig.github.user}/${slug}`,
          isWip: true,
        };
      }

      const slug = entry.repo ?? entry.name;
      const live = repos ? repos.find((r) => r.name.toLowerCase() === slug.toLowerCase()) : undefined;
      return liveCard(entry, live);
    }),
  }));

  if (repos && siteConfig.github.autoFeature) {
    const configured = new Set<string>();
    for (const section of siteConfig.projectSections) {
      for (const entry of section.repos as ProjectEntry[]) {
        configured.add((entry.repo ?? entry.name).toLowerCase());
        configured.add(entry.name.toLowerCase());
      }
    }

    const exclude = new Set<string>(
      [siteConfig.github.user, ...siteConfig.github.exclude].map((name) =>
        name.toLowerCase(),
      ),
    );

    const autoCandidates = repos.filter((repo) => {
      if (configured.has(repo.name.toLowerCase())) return false;
      if (exclude.has(repo.name.toLowerCase())) return false;
      if (siteConfig.github.excludeForks && repo.fork) return false;
      return true;
    });

    // Fetch READMEs in parallel to classify each repo.
    const readmes = await Promise.all(autoCandidates.map((repo) => fetchReadme(repo)));

    autoCandidates.forEach((repo, i) => {
      const card: RepoCardData = {
        name: repo.name,
        description: repo.description ?? "",
        language: repo.language,
        stars: repo.stargazers_count,
        url: repo.html_url,
      };

      const sectionIndex = classifyRepo(repo, readmes[i], sections);
      sections[sectionIndex].repos.push(card);
    });
  }

  return sections;
}
