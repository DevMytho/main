import siteConfig from "@/site.config";
import { getLatestPosts } from "@/lib/medium";
import { timeAgo } from "@/lib/format";

/**
 * 5th pane — latest posts from the Medium profile's public RSS feed
 * (fetched server-side in getLatestPosts with ISR revalidation).
 * `posts === null` means the feed is unreachable; an empty array means the
 * profile simply has no stories yet — each gets its own fallback state.
 */
export default async function MediumPane() {
  const posts = await getLatestPosts();

  return (
    <section
      id="pane-medium"
      className="scroll-mt-14 border-b border-border p-4 md:col-span-2 md:border-b-0 md:border-r md:p-6 lg:col-span-1 lg:min-h-0 lg:overflow-y-auto"
    >
      {/* pane header */}
      <div className="mb-4 flex items-baseline gap-2 text-xs text-muted-foreground">
        <span className="text-primary">05</span>
        <span>:</span>
        <span>medium</span>
      </div>

      <p className="mb-3 text-xs">
        <span className="text-primary">$</span> latest --posts --from{" "}
        {siteConfig.medium.handle}
      </p>

      {posts && posts.length > 0 ? (
        <ul className="space-y-3">
          {posts.map((post) => (
            <li key={post.url}>
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-3 border border-transparent p-1 transition-colors hover:border-border hover:bg-secondary"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center border border-border text-accent-cyan transition-colors group-hover:text-primary"
                >
                  ✎
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 block text-sm leading-snug decoration-primary underline-offset-4 group-hover:underline">
                    {post.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {siteConfig.medium.handle} · {timeAgo(post.publishedAt)}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : posts === null ? (
        /* Feed unreachable — degrade to a link, same as VideosPane. */
        <div className="border border-dashed border-border p-4 text-sm">
          <p className="text-muted-foreground">
            feed unavailable <span className="text-accent-amber">[offline]</span>
          </p>
          <a
            href={siteConfig.medium.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-primary underline underline-offset-4 hover:text-accent-amber"
          >
            all posts -&gt;
          </a>
        </div>
      ) : (
        /* Feed reachable but the profile has no stories yet. */
        <div className="border border-dashed border-border p-4 text-sm">
          <p className="text-muted-foreground">
            no posts yet <span className="text-accent-amber">[0 stories]</span>
          </p>
          <a
            href={siteConfig.medium.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-primary underline underline-offset-4 hover:text-accent-amber"
          >
            {siteConfig.medium.handle} on medium -&gt;
          </a>
        </div>
      )}
    </section>
  );
}
