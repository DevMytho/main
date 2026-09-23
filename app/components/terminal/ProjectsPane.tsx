import siteConfig from "@/site.config";
import { getProjects } from "@/lib/github";
import type { RepoCardData } from "@/lib/github";
import ProjectCard from "./ProjectCard";

/**
 * MIDDLE PANE — projects, split into two numbered sections (02: appsec/,
 * 03: other/). Data comes from the GitHub REST API via getProjects() with
 * curated fallbacks baked into site.config.ts.
 */
export default async function ProjectsPane() {
  const projects: Record<string, RepoCardData> = await getProjects();

  return (
    <section
      id="pane-projects"
      className="scroll-mt-14 border-b border-border p-4 md:border-b-0 md:border-r md:p-6 lg:min-h-0 lg:overflow-y-auto"
    >
      {/* projects header */}
      <div className="mb-4 flex items-baseline gap-2 text-xs text-muted-foreground">
        <span className="text-primary">03</span>
        <span>:</span>
        <span>projects</span>
      </div>

      <div className="space-y-8">
        {siteConfig.projectSections.map((section) => (
          <div key={section.id}>
            {/* section header doubles as its own pane number */}
            <h3 className="mb-3 flex items-baseline gap-2 text-sm">
              <span className={`text-xs ${section.accent === "amber" ? "text-accent-amber" : "text-accent-cyan"}`}>
                {section.index}
              </span>
              <span className="text-muted-foreground">:</span>
              <span>{section.title}</span>
            </h3>
            <ul className="space-y-2.5">
              {section.repos.map((repo) => {
                const project = projects[repo.name];
                if (!project) return null;
                return (
                  <li key={repo.name}>
                    <ProjectCard project={project} accent={section.accent} />
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
