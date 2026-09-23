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

/* ------------------------------------------------------------------ *
 * Fallback source — the channel page's embedded `ytInitialData` JSON.
 *
 * YouTube has been returning 404 for /feeds/videos.xml?channel_id=…
 * globally since ~Dec 2025 (see Google's own forum thread + r/rss), so
 * the RSS path above usually fails. The channel's /videos page still
 * server-renders the newest uploads, so we read them from there. Both
 * paths share the same ISR window.
 * ------------------------------------------------------------------ */

/** Grid rows show relative timestamps ("4 months ago"). Map them back to ISO. */
function relativeToIso(text: string): string {
  const match = text.match(
    /(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago/i,
  );
  if (!match) return "";

  const msPerUnit: Record<string, number> = {
    second: 1_000,
    minute: 60_000,
    hour: 3_600_000,
    day: 86_400_000,
    week: 604_800_000,
    month: 2_592_000_000, // 30 days
    year: 31_536_000_000, // 365 days
  };

  return new Date(
    Date.now() - Number(match[1]) * msPerUnit[match[2].toLowerCase()],
  ).toISOString();
}

/** Untyped node of YouTube's embedded `ytInitialData` JSON. */
type YtNode = Record<string, unknown>;

const asNode = (value: unknown): YtNode =>
  value && typeof value === "object" ? (value as YtNode) : {};

const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const asString = (value: unknown): string => (typeof value === "string" ? value : "");

/** Flatten YouTube's text nodes (string | {content} | {runs[]} | {simpleText}). */
function textOf(node: unknown): string {
  if (typeof node === "string") return node;
  if (!node || typeof node !== "object") return "";

  const n = node as YtNode;
  if (typeof n.content === "string") return n.content;
  if (typeof n.simpleText === "string") return n.simpleText;
  if (Array.isArray(n.runs)) {
    return n.runs.map((run) => asString(asNode(run).text)).join("");
  }
  return "";
}

/** Newest markup: `richItemRenderer.content.lockupViewModel`. */
function fromLockup(node: YtNode): VideoEntry | null {
  const id = asString(node.contentId);
  if (!id) return null;

  const meta = asNode(node.metadata).lockupMetadataViewModel;
  const rows = asNode(asNode(meta).metadata).contentMetadataViewModel;
  const parts: string[] = [];
  for (const row of asArray(asNode(rows).metadataRows)) {
    for (const part of asArray(asNode(row).metadataParts)) {
      parts.push(textOf(asNode(part).text));
    }
  }
  // Rows are "<views> • <relative time>" — keep the timestamp one.
  const stamp = parts.find((p) => /ago|streamed|premiered/i.test(p)) ?? "";

  const image = asNode(asNode(asNode(node.contentImage).thumbnailViewModel).image);
  const firstSource = asArray(image.sources)[0];
  const thumbnail =
    asString(asNode(firstSource).url) || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  const title = textOf(asNode(meta).title);
  if (!title) return null;

  return {
    id,
    title,
    url: `https://www.youtube.com/watch?v=${id}`,
    thumbnail,
    publishedAt: relativeToIso(stamp),
  };
}

/** Older markup: `gridVideoRenderer` / `videoRenderer`. */
function fromRenderer(node: YtNode): VideoEntry | null {
  const id = asString(node.videoId);
  if (!id) return null;

  const thumbs = asArray(asNode(node.thumbnail).thumbnails);
  const lastThumb = thumbs.length > 0 ? asNode(thumbs[thumbs.length - 1]) : null;
  const thumbnail =
    (lastThumb ? asString(lastThumb.url) : "") ||
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  return {
    id,
    title: textOf(node.title) || "Untitled",
    url: `https://www.youtube.com/watch?v=${id}`,
    thumbnail,
    publishedAt: relativeToIso(textOf(node.publishedTimeText)),
  };
}

/** Depth-first walk collecting every video row, newest first, deduped by id. */
function collectVideos(node: unknown, out: VideoEntry[], seen: Set<string>): void {
  if (!node || typeof node !== "object") return;

  if (Array.isArray(node)) {
    for (const item of node) collectVideos(item, out, seen);
    return;
  }

  const n = node as YtNode;
  const lockup = asNode(n.lockupViewModel);
  const entry =
    lockup.contentType === "LOCKUP_CONTENT_TYPE_VIDEO"
      ? fromLockup(lockup)
      : n.gridVideoRenderer
        ? fromRenderer(asNode(n.gridVideoRenderer))
        : n.videoRenderer
          ? fromRenderer(asNode(n.videoRenderer))
          : null;

  if (entry && !seen.has(entry.id)) {
    seen.add(entry.id);
    out.push(entry);
  }

  for (const key of Object.keys(n)) collectVideos(n[key], out, seen);
}

/** RSS attempt — returns null on any failure so the caller can fall back. */
async function fetchRssEntries(): Promise<VideoEntry[] | null> {
  try {
    const res = await fetch(siteConfig.videos.feedUrl, {
      headers: { Accept: "application/xml, text/xml, */*" },
      next: { revalidate: siteConfig.videos.revalidateMinutes * 60 },
    });

    if (!res.ok) return null;

    const entries = parseFeed(await res.text());
    return entries.length > 0 ? entries : null;
  } catch {
    return null;
  }
}

/** Channel-page attempt — keyless, parses the embedded `ytInitialData`. */
async function fetchChannelPageEntries(): Promise<VideoEntry[] | null> {
  try {
    const res = await fetch(`${siteConfig.videos.channelUrl}/videos`, {
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
        // YouTube serves the full server-rendered grid to real browsers.
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      },
      next: { revalidate: siteConfig.videos.revalidateMinutes * 60 },
    });

    if (!res.ok) return null;

    const html = await res.text();
    const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    if (!match) return null;

    const found: VideoEntry[] = [];
    collectVideos(JSON.parse(match[1]), found, new Set());

    return found.length > 0 ? found.slice(0, siteConfig.videos.maxItems) : null;
  } catch {
    return null;
  }
}

/**
 * Latest uploads for the configured channel. Tries the public RSS feed
 * first (no API key) and, while YouTube's feed endpoint is 404ing,
 * falls back to scraping the channel page's embedded JSON. Cached with
 * `next.revalidate` (~45 min) so neither source is hit per-request.
 *
 * Returns an empty array only when both sources fail — the VideosPane
 * then renders its static channel link instead of an empty pane.
 */
export async function getLatestVideos(): Promise<VideoEntry[]> {
  return (await fetchRssEntries()) ?? (await fetchChannelPageEntries()) ?? [];
}
