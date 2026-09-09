import { XMLParser } from "fast-xml-parser";
import siteConfig from "@/site.config";

export interface VideoEntry {
  id: string;
  title: string;
  url: string;
  thumbnail: string;
  publishedAt: string; // ISO 8601
}

interface AtomFeed {
  feed?: {
    entry?: Array<{
      id?: string;
      title?: string;
      link?: { "@_href"?: string } | Array<{ "@_href"?: string; "@_rel"?: string }>;
      published?: string;
      "media:group"?: {
        "media:thumbnail"?: { "@_url"?: string } | Array<{ "@_url"?: string }>;
      };
    }>;
  };
}

function parseFeed(xml: string): VideoEntry[] {
  const parser = new XMLParser({ ignoreAttributes: false });
  const parsed = parser.parse(xml) as AtomFeed;

  const entries = Array.isArray(parsed.feed?.entry)
    ? parsed.feed.entry
    : parsed.feed?.entry
      ? [parsed.feed.entry]
      : [];

  return entries
    .map((entry): VideoEntry | null => {
      const id = entry.id?.replace("yt:video:", "") ?? "";
      if (!id) return null;

      // The feed has one link (rel="alternate"); handle array form defensively.
      const links: Array<{ "@_href"?: string; "@_rel"?: string }> = Array.isArray(
        entry.link,
      )
        ? entry.link
        : entry.link
          ? [entry.link]
          : [];
      const href =
        links.find((l) => l["@_rel"] === "alternate")?.["@_href"] ?? links[0]?.["@_href"];
      const url = href ?? `https://www.youtube.com/watch?v=${id}`;

      const thumbs = entry["media:group"]?.["media:thumbnail"];
      const thumbList = Array.isArray(thumbs) ? thumbs : thumbs ? [thumbs] : [];
      // Prefer the high-quality thumbnail; YouTube also serves it by video id.
      const thumbnail =
        thumbList[0]?.["@_url"] ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

      return {
        id,
        title: entry.title ?? "Untitled",
        url,
        thumbnail,
        publishedAt: entry.published ?? "",
      };
    })
    .filter((v): v is VideoEntry => v !== null)
    .slice(0, siteConfig.videos.maxItems);
}

/**
 * Fetches the channel's public RSS/Atom feed (no API key) and returns the
 * latest videos. Cached with `next.revalidate` (~45 min) so the feed is not
 * re-fetched on every request. Returns an empty array on any failure — the
 * VideosPane renders its static fallback link in that case.
 */
export async function getLatestVideos(): Promise<VideoEntry[]> {
  try {
    const res = await fetch(siteConfig.videos.feedUrl, {
      headers: { Accept: "application/xml, text/xml, */*" },
      next: { revalidate: siteConfig.videos.revalidateMinutes * 60 },
    });

    if (!res.ok) throw new Error(`YouTube feed responded ${res.status}`);

    return parseFeed(await res.text());
  } catch {
    return [];
  }
}
