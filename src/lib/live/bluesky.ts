import { TIMEOUT_MS } from "./cache.ts";

import { BLUESKY_HANDLE, PROFILES } from "#data/site.ts";

export interface Skeet {
  text: string;
  url: string;
  createdAt: Date;
  likes: number;
  reposts: number;
  replies: number;
  /** A shared link's preview card. */
  link: { url: string; title: string; domain: string; thumb: string | null } | null;
  /** The first attached image. */
  image: { src: string; alt: string } | null;
}

interface Facet {
  index: { byteStart: number; byteEnd: number };
  features: { $type: string; uri?: string }[];
}
interface External {
  uri: string;
  title: string;
  thumb?: string;
}
interface EmbedView {
  $type: string;
  external?: External;
  images?: { thumb: string; alt: string }[];
  media?: EmbedView;
}
interface FeedItem {
  reason?: unknown;
  post: {
    uri: string;
    likeCount?: number;
    repostCount?: number;
    replyCount?: number;
    record: { text: string; createdAt: string; facets?: Facet[] };
    embed?: EmbedView;
  };
}

/** Remove the text of any link facet pointing at `uri` (it's shown as a card instead). */
const withoutLink = (text: string, facets: Facet[] = [], uri: string) => {
  // Facet positions are UTF-8 byte offsets, so cut on bytes, last first.
  let bytes = new TextEncoder().encode(text);
  const cuts = facets
    .filter((facet) => facet.features.some((feature) => feature.uri === uri))
    .sort((a, b) => b.index.byteStart - a.index.byteStart);
  for (const { index } of cuts) {
    const kept = new Uint8Array(bytes.length - (index.byteEnd - index.byteStart));
    kept.set(bytes.subarray(0, index.byteStart));
    kept.set(bytes.subarray(index.byteEnd), index.byteStart);
    bytes = kept;
  }
  return new TextDecoder().decode(bytes).trim();
};

/** My latest post (not a repost or reply). Public API, so no keys needed. */
export const getLatestSkeet = async (): Promise<Skeet | null> => {
  try {
    const response = await fetch(
      `https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${BLUESKY_HANDLE}&filter=posts_no_replies&limit=10`,
      { signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    if (!response.ok) {
      return null;
    }
    const { feed } = (await response.json()) as { feed: FeedItem[] };
    const item = feed.find((entry) => !entry.reason);
    if (!item) {
      return null;
    }

    const { post } = item;
    const embed = post.embed?.media ?? post.embed;
    const external = embed?.external;
    const image = embed?.images?.[0];

    let text = post.record.text;
    if (external) text = withoutLink(text, post.record.facets, external.uri);

    return {
      text,
      url: `${PROFILES.bluesky}/post/${post.uri.split("/").pop()}`,
      createdAt: new Date(post.record.createdAt),
      likes: post.likeCount ?? 0,
      reposts: post.repostCount ?? 0,
      replies: post.replyCount ?? 0,
      link: external
        ? {
            url: external.uri,
            // Link titles often start with the site name ("site • Title"): drop it.
            title: external.title.replace(/^[^•|]{1,40}\s[•|]\s/, "") || external.uri,
            domain: new URL(external.uri).hostname.replace(/^www\./, ""),
            thumb: external.thumb ?? null,
          }
        : null,
      image: image ? { src: image.thumb, alt: image.alt } : null,
    };
  } catch {
    return null;
  }
};
