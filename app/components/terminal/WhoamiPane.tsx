import siteConfig from "@/site.config";
import ContactForm from "./ContactForm";

/**
 * LEFT PANE — whoami.
 * ASCII banner rendered as a static <pre> (generated at build time via figlet,
 * pasted into site.config.ts). Screen readers get the real name via
 * aria-label + visually-hidden text instead of letter-by-letter art.
 *
 * A photo slot is stubbed in site.config.ts (identity.photo) and renders here
 * when enabled — drop-in without restructuring the pane.
 */export default function WhoamiPane() {
  const { identity, socials } = siteConfig;

  return (
    <section
      id="pane-whoami"
      className="scroll-mt-14 border-b border-border p-4 md:border-b-0 md:border-r md:p-6 lg:min-h-0 lg:overflow-y-auto"
    >
      {/* pane header */}
      <div className="mb-4 flex items-baseline gap-2 text-xs text-muted-foreground">
        <span className="text-primary">01</span>
        <span>:</span>
        <span>whoami</span>
      </div>

      {/* Photo slot: disabled for v1, flip identity.photo.enabled to activate. */}
      {identity.photo.enabled && identity.photo.src ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={identity.photo.src}
          alt={identity.photo.alt}
          className="mb-4 w-full max-w-32 border border-border"
        />
      ) : null}

      {/* ASCII banner — letters get the themed light→dark gradient via
          `.banner-ink` (ramp vars live in globals.css and flip per theme, so
          the letters stay visible on the light background too). */}
      <div aria-hidden="true" className="overflow-x-auto rounded-lg bg-card p-2 text-[7px] leading-[1.15] sm:text-[9px] md:text-[10px] lg:text-[11px]">
        <pre className="banner-ink select-none whitespace-pre font-bold">
          {identity.banner.join("\n")}
        </pre>
      </div>
      <h1 className="sr-only">{identity.name}</h1>

      <p className="mt-3 text-sm text-muted-foreground">{identity.tagline}</p>

      {/* professional summary */}
      <div className="mt-6">
        <p className="mb-2 text-xs">
          <span className="text-primary">$</span> whoami --verbose
        </p>
        <p className="text-sm leading-relaxed">{identity.summary}</p>
      </div>

      {/* social links */}
      <div className="mt-8">
        <p className="mb-3 text-xs">
          <span className="text-primary">$</span> links --all
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {socials.map((social) => (
            <li key={social.label}>
              <a
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
              >
                {social.label}
                <span className="text-muted-foreground"> ({social.handle})</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      {/* contact — wired to /api/contact (Resend) */}
      <div className="mt-8 border-t border-border pt-6">
        <div className="mb-2 flex items-baseline gap-2 text-xs text-muted-foreground">
          <span className="text-primary">02</span>
          <span>:</span>
          <span>contact</span>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
