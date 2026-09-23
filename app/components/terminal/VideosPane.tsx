import Image from "next/image";
import siteConfig from "@/site.config";
import { getLatestVideos } from "@/lib/youtube";
import { timeAgo } from "@/lib/format";

/**
 * RIGHT PANE — latest uploads from YouTube via the channel's public RSS feed
 * (fetched server-side in getLatestVideos with ISR revalidation).
 * Feed failure degrades to a static channel link instead of an empty pane.
 */
export default async function VideosPane() {
  const videos = await getLatestVideos();

  return (
    <section
      id="pane-videos"
      className="scroll-mt-14 border-b border-border p-4 md:border-b-0 md:border-r md:p-6 lg:min-h-0 lg:overflow-y-auto"
    >
      <div className="mb-4 flex items-baseline gap-2 text-xs text-muted-foreground">
        <span className="text-primary">04</span>
        <span>:</span>
        <span>videos</span>
      </div>

      <p className="mb-3 text-xs">
        <span className="text-primary">$</span> latest --videos --from{" "}
        {siteConfig.videos.channelHandle}
      </p>

      {videos.length > 0 ? (
        <ul className="space-y-3">
          {videos.map((video) => (
            <li key={video.id}>
              <a
                href={video.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-3 border border-transparent p-1 transition-colors hover:border-border hover:bg-secondary"
              >
                <span className="relative block h-11 w-20 shrink-0 overflow-hidden border border-border">
                  <Image
                    src={video.thumbnail}
                    alt=""
                    width={80}
                    height={44}
                    className="h-full w-full object-cover"
                    unoptimized
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center bg-black/30 text-primary opacity-90 transition-opacity group-hover:opacity-100"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4 fill-current"
                      aria-hidden="true"
                    >
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 block text-sm leading-snug decoration-primary underline-offset-4 group-hover:underline">
                    <span aria-hidden="true" className="text-primary">▶ </span>
                    {video.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {siteConfig.videos.channelHandle} · {timeAgo(video.publishedAt)}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        /* Empty/error state — feed unreachable or empty. */
        <div className="border border-dashed border-border p-4 text-sm">
          <p className="text-muted-foreground">
            feed unavailable <span className="text-accent-amber">[offline]</span>
          </p>
          <a
            href={siteConfig.videos.channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-primary underline underline-offset-4 hover:text-accent-amber"
          >
            latest videos -&gt;
          </a>
        </div>
      )}
    </section>
  );
}
