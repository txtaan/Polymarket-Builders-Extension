import type { BuilderEntry, HandleMapping } from "../types";

const MAPPINGS_KEY = "polymarket_handle_mappings";
const BUTTON_ID = "polymarket-builder-btn";
const CARD_ID = "polymarket-builder-card";
const BACKDROP_ID = "polymarket-backdrop";

const RESERVED_PATHS = new Set([
  "home",
  "explore",
  "notifications",
  "messages",
  "settings",
  "search",
  "compose",
  "i",
  "flow",
  "tos",
  "privacy",
  "login",
  "logout",
  "signup",
  "account",
  "lists",
  "bookmarks",
  "communities",
  "premium",
  "jobs",
  "live",
]);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getProfileHandle(): string | null {
  const match = window.location.pathname.match(/^\/([A-Za-z0-9_]{1,15})\/?$/);
  if (match && !RESERVED_PATHS.has(match[1].toLowerCase())) {
    return match[1].toLowerCase();
  }
  return null;
}

async function getMappings(): Promise<HandleMapping[]> {
  const result = await chrome.storage.local.get(MAPPINGS_KEY);
  return result[MAPPINGS_KEY] || [];
}

function formatVolume(v: number): string {
  if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

function formatUsers(n: number): string {
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toString();
}

function removeUI(): void {
  document.getElementById(BUTTON_ID)?.remove();
  document.getElementById(CARD_ID)?.remove();
  document.getElementById(BACKDROP_ID)?.remove();
}

// ---------------------------------------------------------------------------
// Button
// ---------------------------------------------------------------------------

function createButton(builderName: string): HTMLButtonElement {
  const btn = document.createElement("button");
  btn.id = BUTTON_ID;
  btn.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style="margin-right:5px">
      <circle cx="12" cy="12" r="10" fill="white"/>
      <path d="M8 12l3 3 5-6" stroke="#1652F0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    Polymarket
  `;
  Object.assign(btn.style, {
    display: "inline-flex",
    alignItems: "center",
    padding: "4px 12px",
    backgroundColor: "#1652F0",
    color: "white",
    border: "none",
    borderRadius: "9999px",
    fontSize: "13px",
    fontWeight: "700",
    fontFamily:
      '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif',
    cursor: "pointer",
    marginLeft: "8px",
    lineHeight: "20px",
    verticalAlign: "middle",
    transition: "background-color .15s",
  });

  btn.onmouseenter = () => (btn.style.backgroundColor = "#1241C4");
  btn.onmouseleave = () => (btn.style.backgroundColor = "#1652F0");

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    e.preventDefault();
    const existing = document.getElementById(CARD_ID);
    if (existing) {
      existing.remove();
      document.getElementById(BACKDROP_ID)?.remove();
    } else {
      showCard(builderName);
    }
  });

  return btn;
}

// ---------------------------------------------------------------------------
// Stats card
// ---------------------------------------------------------------------------

function closeCard(): void {
  document.getElementById(CARD_ID)?.remove();
  document.getElementById(BACKDROP_ID)?.remove();
}

async function showCard(builderName: string): Promise<void> {
  // Backdrop
  const backdrop = document.createElement("div");
  backdrop.id = BACKDROP_ID;
  Object.assign(backdrop.style, {
    position: "fixed",
    inset: "0",
    zIndex: "999998",
    backgroundColor: "rgba(0,0,0,.3)",
  });
  backdrop.addEventListener("click", closeCard);
  document.body.appendChild(backdrop);

  // Card
  const card = document.createElement("div");
  card.id = CARD_ID;
  Object.assign(card.style, {
    position: "fixed",
    top: "50%",
    left: "50%",
    transform: "translate(-50%,-50%)",
    zIndex: "999999",
    backgroundColor: "#fff",
    borderRadius: "16px",
    boxShadow: "0 25px 60px rgba(0,0,0,.3)",
    width: "360px",
    fontFamily:
      '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif',
    overflow: "hidden",
  });
  card.innerHTML = cardHeader(builderName, null) + loadingBody();
  document.body.appendChild(card);

  wireClose(card);

  // Escape to close
  const esc = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      closeCard();
      document.removeEventListener("keydown", esc);
    }
  };
  document.addEventListener("keydown", esc);

  // Fetch data
  try {
    const res = await chrome.runtime.sendMessage({
      type: "GET_BUILDER_STATS",
      builderName,
    });
    renderCard(card, builderName, res?.data ?? null, "ALL");
  } catch {
    renderCard(card, builderName, null, "ALL");
  }
}

function cardHeader(name: string, logo: string | null): string {
  return `
    <div style="background:linear-gradient(135deg,#1652F0,#7B3FE4);padding:20px;color:#fff">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div style="display:flex;align-items:center;gap:10px">
          ${logo ? `<img src="${logo}" style="width:28px;height:28px;border-radius:50%;border:2px solid rgba(255,255,255,.3)"/>` : ""}
          <span style="font-size:16px;font-weight:700">${name}</span>
        </div>
        <button class="pm-close" style="background:none;border:none;color:#fff;cursor:pointer;font-size:18px;padding:4px 8px;line-height:1">✕</button>
      </div>
      <div style="font-size:12px;opacity:.8;margin-top:4px">Polymarket Builders Program</div>
    </div>`;
}

function loadingBody(): string {
  return `<div style="padding:24px;text-align:center;color:#6B7280">Loading stats…</div>`;
}

type PeriodKey = "ALL" | "MONTH" | "WEEK" | "DAY";
const PERIODS: PeriodKey[] = ["ALL", "MONTH", "WEEK", "DAY"];
const PERIOD_LABELS: Record<PeriodKey, string> = {
  ALL: "All Time",
  MONTH: "Month",
  WEEK: "Week",
  DAY: "Day",
};

function renderCard(
  card: HTMLElement,
  builderName: string,
  stats: Record<string, BuilderEntry> | null,
  active: PeriodKey,
): void {
  const entry = stats?.[active] ?? null;

  const tabs = stats
    ? `<div style="display:flex;border-bottom:1px solid #E5E7EB">
        ${PERIODS.map(
          (p) => `
          <button class="pm-period" data-p="${p}" style="
            flex:1;padding:10px 0;border:none;
            background:${p === active ? "#F3F4F6" : "#fff"};
            color:${p === active ? "#1652F0" : "#6B7280"};
            font-weight:${p === active ? "700" : "500"};
            font-size:12px;cursor:pointer;
            border-bottom:${p === active ? "2px solid #1652F0" : "2px solid transparent"};
            font-family:inherit;transition:all .15s">
            ${PERIOD_LABELS[p]}
          </button>`,
        ).join("")}
      </div>`
    : "";

  const body = entry
    ? `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;padding:20px">
        <div style="text-align:center">
          <div style="font-size:24px;font-weight:800;color:#111827">#${entry.rank}</div>
          <div style="font-size:11px;color:#6B7280;font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-top:4px">Rank</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:24px;font-weight:800;color:#111827">${formatVolume(entry.volume)}</div>
          <div style="font-size:11px;color:#6B7280;font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-top:4px">Volume</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:24px;font-weight:800;color:#111827">${formatUsers(entry.activeUsers)}</div>
          <div style="font-size:11px;color:#6B7280;font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-top:4px">Users</div>
        </div>
      </div>`
    : `<div style="padding:24px;text-align:center;color:#EF4444;font-size:14px">
        No data found for "${builderName}".<br/>
        <span style="font-size:12px;color:#6B7280">Check the builder name in extension options.</span>
      </div>`;

  const footer = `
    <div style="padding:0 20px 16px;text-align:center">
      <a href="https://builders.polymarket.com/" target="_blank"
         style="font-size:11px;color:#9CA3AF;text-decoration:none">
        View on builders.polymarket.com →
      </a>
    </div>`;

  card.innerHTML =
    cardHeader(builderName, entry?.builderLogo ?? null) + tabs + body + footer;

  wireClose(card);

  // Period tab clicks
  card.querySelectorAll(".pm-period").forEach((el) =>
    el.addEventListener("click", () => {
      renderCard(
        card,
        builderName,
        stats,
        (el as HTMLElement).dataset.p as PeriodKey,
      );
    }),
  );
}

function wireClose(card: HTMLElement): void {
  card.querySelector(".pm-close")?.addEventListener("click", closeCard);
}

// ---------------------------------------------------------------------------
// Button injection
// ---------------------------------------------------------------------------

function waitFor(
  sel: string,
  timeout = 5000,
): Promise<Element | null> {
  return new Promise((resolve) => {
    const el = document.querySelector(sel);
    if (el) return resolve(el);

    const obs = new MutationObserver(() => {
      const found = document.querySelector(sel);
      if (found) {
        obs.disconnect();
        resolve(found);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => {
      obs.disconnect();
      resolve(null);
    }, timeout);
  });
}

async function tryInject(handle: string): Promise<void> {
  const mappings = await getMappings();
  const mapping = mappings.find((m) => m.handle.toLowerCase() === handle);
  if (!mapping) return;

  const nameEl = await waitFor('[data-testid="UserName"]');
  if (!nameEl || document.getElementById(BUTTON_ID)) return;

  const btn = createButton(mapping.builderName);

  // Insert into the first row (display name row) of UserName
  const nameRow = nameEl.querySelector("div:first-child > div:first-child > div:first-child");
  if (nameRow) {
    nameRow.style.display = "flex";
    nameRow.style.alignItems = "center";
    nameRow.appendChild(btn);
  } else {
    nameEl.appendChild(btn);
  }
}

// ---------------------------------------------------------------------------
// Page change handling (X is a SPA)
// ---------------------------------------------------------------------------

function onPageChange(): void {
  removeUI();
  const handle = getProfileHandle();
  if (handle) {
    setTimeout(() => tryInject(handle), 600);
  }
}

// Initial run
console.log("[Polymarket] Content script loaded");
onPageChange();

// Watch URL changes
let lastUrl = location.href;
new MutationObserver(() => {
  if (location.href !== lastUrl) {
    lastUrl = location.href;
    onPageChange();
  }
}).observe(document.body, { childList: true, subtree: true });

// React to new mappings being saved from options page
chrome.storage.onChanged.addListener((changes) => {
  if (changes[MAPPINGS_KEY]) onPageChange();
});
