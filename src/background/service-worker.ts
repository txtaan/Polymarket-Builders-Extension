import type { BuilderEntry, CachedLeaderboard, LeaderboardData } from "../types";

const CACHE_KEY = "polymarket_leaderboard_cache";
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

// ---------------------------------------------------------------------------
// Fetch & parse
// ---------------------------------------------------------------------------

async function fetchLeaderboard(): Promise<LeaderboardData | null> {
  try {
    const res = await fetch("https://builders.polymarket.com/");
    const html = await res.text();

    const match = html.match(
      /<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/,
    );
    if (!match) {
      console.error("[Polymarket] __NEXT_DATA__ not found");
      return null;
    }

    const nextData = JSON.parse(match[1]);
    const raw = nextData?.props?.pageProps?.leaderboardByPeriod;
    if (!raw) {
      console.error("[Polymarket] leaderboardByPeriod not found");
      return null;
    }

    const parse = (entries: any[]): BuilderEntry[] =>
      entries.map((e, i) => ({
        rank: Number(e.rank) || i + 1,
        builder: e.builder ?? "",
        volume: Number(e.volume) ?? 0,
        activeUsers: Number(e.activeUsers) ?? 0,
        verified: Boolean(e.verified),
        builderLogo: e.builderLogo ?? "",
      }));

    return {
      ALL: parse(raw.ALL ?? []),
      DAY: parse(raw.DAY ?? []),
      WEEK: parse(raw.WEEK ?? []),
      MONTH: parse(raw.MONTH ?? []),
    };
  } catch (err) {
    console.error("[Polymarket] Fetch failed:", err);
    return null;
  }
}

async function getLeaderboard(): Promise<LeaderboardData | null> {
  const stored = await chrome.storage.local.get(CACHE_KEY);
  const cached = stored[CACHE_KEY] as CachedLeaderboard | undefined;

  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL) {
    return cached.data;
  }

  const fresh = await fetchLeaderboard();
  if (fresh) {
    await chrome.storage.local.set({
      [CACHE_KEY]: { data: fresh, fetchedAt: Date.now() } satisfies CachedLeaderboard,
    });
  }

  return fresh ?? cached?.data ?? null;
}

// ---------------------------------------------------------------------------
// Message handler
// ---------------------------------------------------------------------------

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "GET_BUILDER_STATS") {
    const name = (msg.builderName as string).toLowerCase();

    getLeaderboard().then((data) => {
      if (!data) return sendResponse({ data: null });

      const out: Record<string, BuilderEntry> = {};
      for (const period of ["ALL", "DAY", "WEEK", "MONTH"] as const) {
        const entry = data[period].find(
          (b) => b.builder.toLowerCase() === name,
        );
        if (entry) out[period] = entry;
      }
      sendResponse({ data: Object.keys(out).length ? out : null });
    });
    return true; // async
  }

  if (msg.type === "GET_ALL_BUILDERS") {
    getLeaderboard().then((data) => {
      sendResponse({ data: data ? data.ALL.map((b) => b.builder) : [] });
    });
    return true;
  }

  if (msg.type === "REFRESH_LEADERBOARD") {
    fetchLeaderboard().then(async (data) => {
      if (data) {
        await chrome.storage.local.set({
          [CACHE_KEY]: { data, fetchedAt: Date.now() },
        });
      }
      sendResponse({ success: !!data });
    });
    return true;
  }
});

console.log("[Polymarket] Background service worker loaded");
