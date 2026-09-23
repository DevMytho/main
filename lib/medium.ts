import { XMLParser } from "fast-xml-parser";
import siteConfig from "@/site.config";

export interface MediumPost {
  title: string;
  url: string;
  publishedAt: string; // ISO 8601
}

interface RssFeed {
  rss?: {
    channel?: {
      item?: Array<{
        title?: string;
        link?: string;
        pubDate?: string;
      }>;
    };
  };
}

function parseFeed(xml: string): MediumPost[] {
  const parser = new XMLParser({ ignoreAttributes: false });
  const parsed = parser.parse(xml) as RssFeed;

  const raw = parsed.rss?.channel?.item;
  const items = Array.isArray(raw) ? raw : raw ? [raw] : [];

  return items
    .map((item): MediumPost | null => {
      const url = typeof item.link === "string" ? item.link : "";
      if (!url) return null;

      const parsedTime = Date.parse(item.pubDate ?? "");
      const publishedAt = Number.isNaN(parsedTime)
        ? ""
        : new Date(parsedTime).toISOString();

      return {
        title: item.title?.trim() || "Untitled",
        url,
        publishedAt,
      };
    })
    .filter((post): post is MediumPost => post !== null)
    .slice(0, siteConfig.medium.maxItems);
}

/**
 * Fetches the profile's public RSS feed (no API key) and returns the latest
 * posts. Cached with `next.revalidate` (~1 hour) so the feed is not
 * re-fetched on every request.
 *
 * Returns `null` when the feed is unreachable (the MediumPane renders its
 * "offline" fallback) and `[]` when the feed loads but the profile has no
 * stories yet (the "no posts yet" fallback).
 */
export async function getLatestPosts(): Promise<MediumPost[] | null> {
  try {
    const res = await fetch(siteConfig.medium.feedUrl, {
      headers: { Accept: "application/xml, text/xml, */*" },
      next: { revalidate: siteConfig.medium.revalidateMinutes * 60 },
    });

    if (!res.ok) throw new Error(`Medium feed responded ${res.status}`);

    return parseFeed(await res.text());
  } catch {
    return null;
  }
}
