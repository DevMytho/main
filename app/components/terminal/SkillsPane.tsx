import type { SkillGroup } from "@/site.config";

/** Skills pane rendered as its own section, separate from whoami. */
export default function SkillsPane({ skills }: { skills: SkillGroup[] }) {
  return (
    <section
      id="pane-skills"
      className="scroll-mt-14 border-b border-border p-4 md:border-b-0 md:border-r md:p-6 lg:min-h-0 lg:overflow-y-auto"
    >
      <div className="mb-4 flex items-baseline gap-2 text-xs text-muted-foreground">
        <span className="text-primary">02</span>
        <span>:</span>
        <span>skills</span>
      </div>

      <p className="mb-3 text-xs">
        <span className="text-primary">$</span> cat skills.txt
      </p>

      <ul className="space-y-3 text-sm">
        {skills.map((group) => (
          <li key={group.category} className="leading-relaxed">
            <span className="text-accent-amber">{group.category}</span>
            <span className="text-muted-foreground">: </span>
            <span>{group.skills.join(", ")}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
