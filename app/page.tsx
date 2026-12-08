"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  ChevronDown,
  ExternalLink,
  Globe2,
  Info,
  Link2,
  MapPin,
  Menu,
  Newspaper,
  Plus,
  RefreshCw,
  Rss,
  Search,
  Settings2,
  ShieldCheck,
  X,
  Building2,
  Leaf,
  BusFront,
  HeartHandshake,
  BriefcaseBusiness,
  Radio,
  Copy,
  CheckCheck,
  CloudOff,
} from "lucide-react";
import {
  PLACES,
  SOURCES,
  TOPICS,
  type PlaceId,
  type Topic,
} from "@/lib/news/catalog";
import type { NewsResponse, Story } from "@/lib/news/core";

type View = "brief" | "saved" | "sources";
type Modal = "places" | "subscribe" | "about" | null;
const PREFS = "localbrief:places:v1",
  SAVED = "localbrief:saved:v1",
  CACHE = "localbrief:cache:v3";
const topicIcons = {
  "All stories": Newspaper,
  "City hall": Building2,
  "Getting around": BusFront,
  Community: HeartHandshake,
  Business: BriefcaseBusiness,
  Outdoors: Leaf,
};
function storageGet(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}
function storageSet(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
function relativeDate(value: string | null) {
  if (!value) return "Date not provided";
  const diff = Math.max(0, Date.now() - Date.parse(value));
  if (diff < 3600000) return Math.max(1, Math.floor(diff / 60000)) + "m ago";
  if (diff < 86400000) return Math.floor(diff / 3600000) + "h ago";
  if (diff < 7 * 86400000) return Math.floor(diff / 86400000) + "d ago";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year:
      new Date(value).getFullYear() !== new Date().getFullYear()
        ? "numeric"
        : undefined,
  });
}
function validSaved(value: unknown): Story[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (s) =>
        s &&
        typeof s.id === "string" &&
        typeof s.title === "string" &&
        typeof s.url === "string" &&
        /^https?:\/\//.test(s.url) &&
        Array.isArray(s.places) &&
        Array.isArray(s.coverage) &&
        typeof s.sourceName === "string",
    )
    .slice(0, 300);
}
function Skyline() {
  return (
    <svg
      className="skyline"
      viewBox="0 0 460 245"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="336" cy="85" r="63" fill="#e5eee4" />
      <path d="m135 179 80-88 45 45 32-26 105 69" fill="#d5e3db" />
      <path d="m187 121 28-30 21 21-13 1-10 14-10-6-16 12" fill="#f5f8f2" />
      <path
        d="M0 201c68-23 104-10 154-17 70-10 100 6 162-5 65-11 109 0 144 9v57H0"
        fill="#c4dbd0"
      />
      <path
        d="M47 191v-48h24v48m9 0v-79h34v79m8 0v-54h22v54m10 0v-31h31v31m51 0v-81h30v81m7 0v-99h35v99m8 0v-61h22v61m8 0v-38h24v38"
        fill="#a2c3b2"
      />
      <path
        d="M285 92V76h12v16M91 111V98h12v13"
        stroke="#749a89"
        strokeWidth="2"
      />
      <path
        d="M189 192l13-102h5l14 102M200 107h10m-9 11h11m-16 49h22m-18-77h11"
        stroke="#3b7764"
        strokeWidth="3"
      />
      <path d="M183 81c8-4 35-4 43 0l-10 8h-24l-9-8Z" fill="#3b7764" />
      <path
        d="M190 77c2-7 26-7 29 0m-14-7V43"
        stroke="#3b7764"
        strokeWidth="2"
      />
      <path
        d="M179 81h52"
        stroke="#3b7764"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M40 217c53-16 96 4 148-7s101 3 159-5m-247 25c51-7 83 5 125-4"
        stroke="#f4f8f4"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M356 187v-45m-14 23 14-23 14 23m-28 10 14-24 14 24M383 190v-35m-11 18 11-18 11 18m-22 9 11-22 11 22"
        stroke="#638e78"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="m51 66 8-4 8 4m-21 19 6-3 6 3"
        stroke="#8ba99b"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="366" cy="46" r="3" fill="#8eae9a" />
    </svg>
  );
}
function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <span />
        <i />
      </span>
      localbrief<span className="brand-period">.</span>
    </span>
  );
}
function ModalShell({
  title,
  label,
  children,
  onClose,
}: {
  title: string;
  label?: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="modal-title"
    >
      <div className="modal-head">
        <div>
          {label && <div className="eyebrow">{label}</div>}
          <h2 id="modal-title">{title}</h2>
        </div>
        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export default function Home() {
  const [ready, setReady] = useState(false),
    [places, setPlaces] = useState<PlaceId[]>(["seattle"]),
    [draft, setDraft] = useState<PlaceId[]>(["seattle"]),
    [activePlace, setActivePlace] = useState<PlaceId | "all">("all"),
    [topic, setTopic] = useState<Topic>("All stories"),
    [query, setQuery] = useState(""),
    [view, setView] = useState<View>("brief"),
    [modal, setModal] = useState<Modal>(null),
    [mobile, setMobile] = useState(false),
    [data, setData] = useState<NewsResponse | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [offline, setOffline] = useState(false),
    [saved, setSaved] = useState<Story[]>([]),
    [limit, setLimit] = useState(18),
    [toast, setToast] = useState(""),
    [copied, setCopied] = useState(false),
    [sort, setSort] = useState("newest"),
    [sourceKind, setSourceKind] = useState("all"),
    [origin, setOrigin] = useState("");
  const abort = useRef<AbortController | null>(null);
  const requestId = useRef(0);
  useEffect(() => {
    setOrigin(window.location.origin);
    const p = new URLSearchParams(window.location.search).get("places");
    const local = storageGet(PREFS);
    const initial = (
      p ? p.split(",") : Array.isArray(local) ? local : ["seattle"]
    ).filter((x: unknown) => PLACES.some((p) => p.id === x));
    setPlaces(
      initial.length ? ([...new Set(initial)] as PlaceId[]) : ["seattle"],
    );
    setSaved(validSaved(storageGet(SAVED)));
    setReady(true);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(t);
  }, [toast]);
  const load = useCallback(async (selected: PlaceId[], quiet = false) => {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    const id = ++requestId.current;
    if (!quiet) setLoading(true);
    setError("");
    const key = CACHE + ":" + [...selected].sort().join(",");
    const cached = storageGet(key);
    if (!quiet) {
      setData(
        cached?.stories &&
          Date.now() - Date.parse(cached.checkedAt) < 7 * 86400000
          ? cached
          : null,
      );
      setOffline(Boolean(cached?.stories));
    }
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const r = await fetch("/api/news?places=" + selected.join(","), {
        signal: controller.signal,
      });
      const next = (await r.json()) as NewsResponse;
      if (id !== requestId.current) return;
      if (!r.ok) throw new Error("Feeds are temporarily unavailable.");
      if (!Array.isArray(next.stories)) throw new Error("Unexpected response");
      setData(next);
      setOffline(false);
      storageSet(key, next);
    } catch (e) {
      if (id !== requestId.current) return;
      setError("We couldn’t refresh the news. Please try again.");
      setOffline(true);
    } finally {
      clearTimeout(timeout);
      if (id === requestId.current) setLoading(false);
    }
  }, []);
  const fetchPlaces = view === "sources" ? PLACES.map((p) => p.id) : places;
  const placesKey = fetchPlaces.join(",");
  useEffect(() => {
    if (!ready) return;
    void load(placesKey.split(",") as PlaceId[]);
    const t = setInterval(
      () => {
        if (document.visibilityState === "visible")
          void load(placesKey.split(",") as PlaceId[], true);
      },
      10 * 60 * 1000,
    );
    return () => {
      clearInterval(t);
      abort.current?.abort();
    };
  }, [ready, placesKey, load]);
  useEffect(() => {
    setLimit(18);
  }, [query, topic, activePlace, view, sourceKind]);
  const selectedPlaces = PLACES.filter((p) => places.includes(p.id));
  const health = new Map(data?.sources.map((s) => [s.id, s]) || []);
  const relevantSources = SOURCES.filter((s) =>
    s.places.some((p) => places.includes(p)),
  );
  const baseStories =
    view === "saved"
      ? saved
      : (data?.stories || []).filter((s) =>
          s.places.some((p) => places.includes(p)),
        );
  const stories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return baseStories
      .filter(
        (s) =>
          (activePlace === "all" || s.places.includes(activePlace)) &&
          (topic === "All stories" || s.topic === topic) &&
          (sourceKind === "all" || s.kind === sourceKind) &&
          (!q ||
            [s.title, s.excerpt, s.sourceName, ...s.places]
              .join(" ")
              .toLowerCase()
              .includes(q)),
      )
      .sort((a, b) =>
        sort === "oldest"
          ? (Date.parse(a.publishedAt || "") || 0) -
            (Date.parse(b.publishedAt || "") || 0)
          : (Date.parse(b.publishedAt || "") || 0) -
            (Date.parse(a.publishedAt || "") || 0),
      );
  }, [baseStories, activePlace, topic, sourceKind, query, sort]);
  const unavailable =
    data?.sources.filter(
      (s) => s.status === "unavailable" || s.status === "stale",
    ) || [];
  const savedIds = new Set(saved.map((s) => s.id));
  function switchView(next: View) {
    setView(next);
    setQuery("");
    setTopic("All stories");
    setSourceKind("all");
    setActivePlace("all");
    setMobile(false);
  }
  function openPlaces() {
    setDraft([...places]);
    setModal("places");
    setMobile(false);
  }
  function applyPlaces() {
    if (!draft.length) return;
    setPlaces(draft);
    setActivePlace("all");
    if (!storageSet(PREFS, draft))
      setToast(
        "Browser storage is unavailable. Your choices will last for this visit.",
      );
    else setToast("Your places have been updated.");
    const url = new URL(window.location.href);
    url.searchParams.set("places", draft.join(","));
    window.history.replaceState({}, "", url);
    setModal(null);
  }
  function toggleSave(s: Story) {
    const exists = savedIds.has(s.id);
    if (!exists && saved.length >= 300) {
      setToast("Your reading list is full. Remove a story to save another.");
      return;
    }
    const next = exists ? saved.filter((x) => x.id !== s.id) : [s, ...saved];
    setSaved(next);
    const ok = storageSet(SAVED, next);
    setToast(
      ok
        ? exists
          ? "Removed from your reading list."
          : "Saved to your reading list on this device."
        : "Saved for this visit. Browser storage is unavailable.",
    );
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setToast("Link copied to clipboard.");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setToast("Copy is unavailable. Select and copy the link below.");
    }
  }
  const rssUrl =
    origin +
    "/api/feed?places=" +
    places.join(",") +
    (topic !== "All stories" ? "&topic=" + encodeURIComponent(topic) : "");
  const date = ready
    ? new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      })
    : "Your local edition";
  const sourceList = SOURCES.filter(
    (s) =>
      (activePlace === "all" || s.places.includes(activePlace)) &&
      (sourceKind === "all" || s.kind === sourceKind) &&
      (!query ||
        [s.name, s.description, ...s.places]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase())),
  );
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to stories
      </a>
      {mobile && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside
        className={"sidebar " + (mobile ? "is-open" : "")}
        aria-label="Main navigation"
        onKeyDown={(e) => {
          if (e.key === "Escape") setMobile(false);
        }}
      >
        <a className="brand-link" href="/" aria-label="Localbrief home">
          <Brand />
        </a>
        <div className="sidebar-caption">YOUR WORLD, A LITTLE CLOSER.</div>
        <nav className="primary-nav">
          {(
            [
              { id: "brief", icon: Newspaper, label: "My brief" },
              { id: "saved", icon: Bookmark, label: "Saved stories" },
              { id: "sources", icon: Globe2, label: "Our sources" },
            ] as const
          ).map((n) => (
            <button
              key={n.id}
              className={view === n.id ? "nav-item active" : "nav-item"}
              aria-current={view === n.id ? "page" : undefined}
              onClick={() => switchView(n.id)}
            >
              <n.icon size={19} />
              <span>{n.label}</span>
              {n.id === "saved" && saved.length > 0 && (
                <span className="nav-count">{saved.length}</span>
              )}
              {n.id === "brief" && <span className="tiny-spark" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-section">
          <div className="sidebar-label">
            FOLLOWING{" "}
            <button onClick={openPlaces} aria-label="Manage followed places">
              <Plus size={17} />
            </button>
          </div>
          <div className="following-list">
            {selectedPlaces.map((p) => (
              <button
                key={p.id}
                className={
                  "following-item " + (activePlace === p.id ? "selected" : "")
                }
                onClick={() => {
                  setView("brief");
                  setActivePlace(p.id);
                  setMobile(false);
                }}
              >
                <MapPin size={16} />
                <span>{p.name}</span>
                <span className="state-abbr">{p.state}</span>
              </button>
            ))}
          </div>
          <button className="add-place" onClick={openPlaces}>
            <Plus size={16} /> Follow another place
          </button>
        </div>
        <div className="sidebar-bottom">
          <div className="quiet-card">
            <span className="quiet-icon">
              <Leaf size={20} />
            </span>
            <h3>A quieter kind of news.</h3>
            <p>
              No ads. No endless scroll.
              <br />
              Just a little more perspective.
            </p>
            <button onClick={() => setModal("about")}>
              Meet Localbrief <Info size={14} />
            </button>
          </div>
          <div className="sidebar-footer">
            <span>Made for the curious.</span>
            <a
              href="https://github.com/Jameslovecs/localbrief"
              target="_blank"
              rel="noreferrer"
              aria-label="Localbrief source code on GitHub"
            >
              <ExternalLink size={15} />
            </a>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobile(!mobile)}
              aria-label="Open navigation"
              aria-expanded={mobile}
            >
              <Menu size={22} />
            </button>
            <span className="edition">THE LOCAL EDITION</span>
            <span className="topbar-divider" />
            <span className="date-text">{date}</span>
          </div>
          <button
            className="subscribe-button"
            onClick={() => setModal("subscribe")}
          >
            <Rss size={16} />
            <span>Get your feed</span>
          </button>
        </header>
        <main id="main" className="main-content">
          {view === "brief" && (
            <section className="hero">
              <div className="hero-copy">
                <div className="eyebrow">
                  <span className="small-line" /> LESS NOISE. MORE NEIGHBORHOOD.
                </div>
                <h1>
                  A little more local.
                  <br />A lot more connected.
                </h1>
                <p>
                  Keep up with the places that matter to you.
                  <br className="desktop-break" /> Local voices. Original
                  sources. All in one calm place.
                </p>
                <button className="primary-button" onClick={openPlaces}>
                  <Settings2 size={16} /> Make it your own
                </button>
              </div>
              <div className="hero-art">
                <Skyline />
                <span>STARTING IN SEATTLE. FOLLOWING YOUR CURIOSITY.</span>
              </div>
            </section>
          )}
          {view === "saved" && (
            <section className="page-intro">
              <div className="eyebrow">YOUR READING LIST</div>
              <h1>Good stories can wait.</h1>
              <p>Your saved reads, kept on this device. No account needed.</p>
            </section>
          )}
          {view === "sources" && (
            <section className="page-intro">
              <div className="eyebrow">GO STRAIGHT TO THE SOURCE</div>
              <h1>Local voices. Clear origins.</h1>
              <p>
                Independent reporting and official updates, with a link back to
                every publisher.
              </p>
            </section>
          )}
          <div className="content-layout">
            <div className="feed-column">
              <div className="section-heading">
                <div>
                  <h2>
                    {view === "saved"
                      ? "Saved stories"
                      : view === "sources"
                        ? "Our source directory"
                        : "Your daily brief"}
                    <span className="count-pill">
                      {view === "sources" ? sourceList.length : stories.length}
                    </span>
                  </h2>
                  <p>
                    {view === "brief"
                      ? "A fresh perspective on your corner of the world."
                      : view === "saved"
                        ? "Pick up where you left off."
                        : "Curated feeds. Transparent coverage."}
                  </p>
                </div>
                <button
                  className={
                    "icon-button refresh " + (loading ? "spinning" : "")
                  }
                  onClick={() => load(fetchPlaces)}
                  disabled={loading}
                  aria-label="Refresh news"
                  title="Refresh news"
                >
                  <RefreshCw size={18} />
                </button>
              </div>
              <div className="place-tabs" aria-label="Filter by place">
                <button
                  className={activePlace === "all" ? "active" : ""}
                  onClick={() => setActivePlace("all")}
                >
                  <Globe2 size={15} />
                  {view === "sources" ? "All places" : "All my places"}
                </button>
                {(view === "sources" ? PLACES : selectedPlaces).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setActivePlace(p.id)}
                    className={activePlace === p.id ? "active" : ""}
                  >
                    {p.name}
                  </button>
                ))}
                <button
                  className="manage-place-tab"
                  onClick={openPlaces}
                  aria-label="Choose places"
                >
                  <Plus size={17} />
                </button>
              </div>
              <div className="filter-toolbar">
                <label className="search-field">
                  <Search size={17} />
                  <input
                    type="search"
                    aria-label={
                      view === "sources" ? "Search sources" : "Search stories"
                    }
                    placeholder={
                      view === "sources"
                        ? "Find a source…"
                        : "Find a story, topic, or source…"
                    }
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {query && (
                    <button
                      onClick={() => setQuery("")}
                      aria-label="Clear search"
                    >
                      <X size={15} />
                    </button>
                  )}
                </label>
                <label className="select-wrap">
                  <select
                    aria-label={
                      view === "sources" ? "Source type" : "Sort stories"
                    }
                    value={view === "sources" ? sourceKind : sort}
                    onChange={(e) =>
                      view === "sources"
                        ? setSourceKind(e.target.value)
                        : setSort(e.target.value)
                    }
                  >
                    {view === "sources" ? (
                      <>
                        <option value="all">All sources</option>
                        <option value="Official">Official</option>
                        <option value="Independent">Independent</option>
                      </>
                    ) : (
                      <>
                        <option value="newest">Latest first</option>
                        <option value="oldest">Oldest first</option>
                      </>
                    )}
                  </select>
                  <ChevronDown size={14} />
                </label>
              </div>
              {view !== "sources" && (
                <div className="topic-tabs" aria-label="Filter by topic">
                  {TOPICS.map((t) => (
                    <button
                      aria-pressed={topic === t}
                      key={t}
                      className={topic === t ? "active" : ""}
                      onClick={() => setTopic(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
              {view !== "saved" && (
                <div className="feed-status" aria-live="polite">
                  <span>
                    {loading ? (
                      <>
                        <span className="loading-dot" /> Checking original
                        sources…
                      </>
                    ) : offline ? (
                      <>
                        <CloudOff size={13} />{" "}
                        {data
                          ? "Showing your last loaded edition"
                          : "Unable to connect"}
                      </>
                    ) : (
                      <>
                        <span className="live-dot" /> Checked{" "}
                        {data
                          ? new Date(data.checkedAt).toLocaleTimeString(
                              "en-US",
                              { hour: "numeric", minute: "2-digit" },
                            )
                          : "just now"}
                      </>
                    )}
                  </span>
                  <span>
                    {data && data.duplicatesRemoved > 0
                      ? `${data.duplicatesRemoved} repeated headline${data.duplicatesRemoved === 1 ? "" : "s"} grouped`
                      : "Original sources, always"}
                  </span>
                </div>
              )}
              {error && view !== "saved" && (
                <div className="notice" role="alert">
                  <CloudOff size={18} />
                  <p>
                    {error}{" "}
                    {data
                      ? "Previously loaded stories are still available below."
                      : ""}
                  </p>
                  <button onClick={() => load(fetchPlaces)}>Retry</button>
                </div>
              )}
              {!error && unavailable.length > 0 && view !== "saved" && (
                <div className="notice">
                  <Info size={18} />
                  <p>
                    {unavailable.length} source
                    {unavailable.length > 1 ? "s are" : " is"} temporarily
                    unavailable. Other feeds are up to date.
                  </p>
                  <button onClick={() => switchView("sources")}>Details</button>
                </div>
              )}
              {view === "sources" && sourceList.length === 0 && (
                <div className="empty-state">
                  <Search size={28} />
                  <h3>No sources found.</h3>
                  <p>Try another name, place, or source type.</p>
                  <button
                    className="secondary-button"
                    onClick={() => {
                      setQuery("");
                      setActivePlace("all");
                      setSourceKind("all");
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              )}
              {view === "sources" ? (
                <div className="source-grid">
                  {sourceList.map((s) => {
                    const h = health.get(s.id);
                    return (
                      <article className="source-card" key={s.id}>
                        <div className="source-card-top">
                          <span
                            className={
                              "publisher-icon " +
                              (s.kind === "Official" ? "official" : "")
                            }
                          >
                            {s.kind === "Official" ? (
                              <Building2 size={20} />
                            ) : (
                              s.name
                                .split(" ")
                                .map((x) => x[0])
                                .slice(0, 2)
                                .join("")
                            )}
                          </span>
                          <span className="source-kind">{s.kind}</span>
                        </div>
                        <h3>
                          <a
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {s.name}
                            <ExternalLink size={14} />
                          </a>
                        </h3>
                        <p>{s.description}</p>
                        <div className="source-cities">
                          {s.places
                            .map((p) => PLACES.find((x) => x.id === p)?.name)
                            .join(" · ")}
                        </div>
                        <div className="source-health">
                          <span
                            className={
                              "health-label " +
                              (h?.status === "unavailable" ||
                              h?.status === "stale"
                                ? "warning"
                                : "")
                            }
                          >
                            <span
                              className={
                                h &&
                                h.status !== "unavailable" &&
                                h.status !== "stale"
                                  ? "live-dot"
                                  : "neutral-dot"
                              }
                            />
                            {!h
                              ? loading
                                ? "Checking…"
                                : "Not available"
                              : h.status === "unavailable"
                                ? "Unavailable"
                                : h.status === "stale"
                                  ? "Last good copy"
                                  : `${h.count} headlines available`}
                          </span>
                          <a
                            href={s.feed}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${s.name} original RSS feed`}
                          >
                            <Rss size={15} />
                          </a>
                        </div>
                        {h?.latestAt && (
                          <div className="latest-source">
                            Latest published {relativeDate(h.latestAt)}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <>
                  {loading && !data && view !== "saved" ? (
                    <div className="skeleton-list" aria-label="Loading stories">
                      {[1, 2, 3].map((i) => (
                        <div className="skeleton" key={i}>
                          <i />
                          <b />
                          <b />
                          <span />
                        </div>
                      ))}
                    </div>
                  ) : stories.length === 0 ? (
                    <div className="empty-state">
                      <span>
                        {view === "saved" ? (
                          <Bookmark size={30} />
                        ) : (
                          <Search size={30} />
                        )}
                      </span>
                      <h3>
                        {view === "saved" && saved.length === 0
                          ? "A home for your next good read."
                          : "A little quiet here."}
                      </h3>
                      <p>
                        {view === "saved" && saved.length === 0
                          ? "Tap the bookmark on any story to keep it for later."
                          : "No stories match these filters. Try a different topic or place."}
                      </p>
                      <button
                        className="secondary-button"
                        onClick={() => {
                          if (view === "saved" && saved.length === 0)
                            switchView("brief");
                          else {
                            setQuery("");
                            setTopic("All stories");
                            setActivePlace("all");
                            setSourceKind("all");
                          }
                        }}
                      >
                        {view === "saved" && saved.length === 0
                          ? "Explore your brief"
                          : "Clear filters"}
                      </button>
                    </div>
                  ) : (
                    <div className="story-list">
                      {stories.slice(0, limit).map((s, i) => {
                        const Icon = topicIcons[s.topic] || Newspaper;
                        return (
                          <article
                            key={s.id}
                            className={
                              "story-card " +
                              (i === 0 && view === "brief" && !query
                                ? "lead-story"
                                : "")
                            }
                          >
                            <div className="story-meta">
                              <span
                                className={
                                  "topic-label topic-" +
                                  s.topic.toLowerCase().replace(/ /g, "-")
                                }
                              >
                                <Icon size={13} />
                                {s.topic}
                              </span>
                              <span className="story-place">
                                {s.places
                                  .map(
                                    (p) => PLACES.find((x) => x.id === p)?.name,
                                  )
                                  .join(" · ")}
                              </span>
                              <time
                                dateTime={s.publishedAt || undefined}
                                title={
                                  s.publishedAt
                                    ? new Date(s.publishedAt).toLocaleString(
                                        "en-US",
                                      )
                                    : undefined
                                }
                              >
                                {relativeDate(s.publishedAt)}
                              </time>
                              <button
                                className={
                                  "bookmark-button " +
                                  (savedIds.has(s.id) ? "is-saved" : "")
                                }
                                onClick={() => toggleSave(s)}
                                aria-pressed={savedIds.has(s.id)}
                                aria-label={`${savedIds.has(s.id) ? "Unsave" : "Save"} ${s.title}`}
                              >
                                <Bookmark
                                  size={19}
                                  fill={
                                    savedIds.has(s.id) ? "currentColor" : "none"
                                  }
                                />
                              </button>
                            </div>
                            <h3>
                              <a
                                href={s.url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {s.title}
                              </a>
                            </h3>
                            {s.excerpt && (
                              <p className="story-excerpt">{s.excerpt}</p>
                            )}
                            <div className="story-footer">
                              <span className="publisher">
                                <span
                                  className={
                                    "publisher-avatar " +
                                    (s.kind === "Official" ? "official" : "")
                                  }
                                >
                                  {s.kind === "Official" ? (
                                    <Building2 size={12} />
                                  ) : (
                                    s.sourceName
                                      .split(" ")
                                      .map((x) => x[0])
                                      .slice(0, 2)
                                      .join("")
                                  )}
                                </span>
                                {s.sourceName}
                                {s.kind === "Official" && (
                                  <ShieldCheck
                                    size={13}
                                    aria-label="Official source"
                                  />
                                )}
                              </span>
                              <a
                                className="read-link"
                                href={s.url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Read at source <ExternalLink size={13} />
                              </a>
                            </div>
                            {s.coverage.length > 1 && (
                              <details className="coverage">
                                <summary>
                                  {s.coverage.length} matching reports
                                </summary>
                                {s.coverage.map((c) => (
                                  <a
                                    key={c.url}
                                    href={c.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    {c.sourceName}
                                    <ExternalLink size={12} />
                                  </a>
                                ))}
                              </details>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                  {stories.length > limit ? (
                    <button
                      className="load-more"
                      onClick={() => setLimit(limit + 18)}
                    >
                      Show more stories <Plus size={16} />
                      <span>{stories.length - limit} more</span>
                    </button>
                  ) : (
                    stories.length > 0 && (
                      <div className="end-note">
                        <CheckCheck size={20} />
                        <span>You’re all caught up with this view.</span>
                        <small>A good moment to look up and look around.</small>
                      </div>
                    )
                  )}
                </>
              )}
            </div>
            <aside className="right-rail" aria-label="Your news preferences">
              <section className="rail-card places-card">
                <div className="rail-heading">
                  <h3>Your places</h3>
                  <button
                    className="icon-button"
                    onClick={openPlaces}
                    aria-label="Edit your places"
                  >
                    <Settings2 size={16} />
                  </button>
                </div>
                <p>The places that make up your world.</p>
                {selectedPlaces.map((p) => (
                  <button
                    className="place-row"
                    key={p.id}
                    onClick={() => {
                      setView("brief");
                      setActivePlace(p.id);
                    }}
                  >
                    <span
                      className="place-initial"
                      style={{ color: p.color, background: p.color + "12" }}
                    >
                      <MapPin size={17} />
                    </span>
                    <span>
                      <strong>{p.name}</strong>
                      <small>
                        {SOURCES.filter((s) => s.places.includes(p.id)).length}{" "}
                        sources · {p.state}
                      </small>
                    </span>
                    <Check size={15} />
                  </button>
                ))}
                <button className="follow-place-button" onClick={openPlaces}>
                  <Plus size={15} /> Follow a place
                </button>
              </section>
              <section className="personal-feed-card">
                <span className="rss-badge">
                  <Rss size={20} />
                </span>
                <h3>
                  Your brief.
                  <br />
                  On your terms.
                </h3>
                <p>
                  Take your places and topics to your favorite RSS reader. One
                  feed, made for you.
                </p>
                <button onClick={() => setModal("subscribe")}>
                  Get my personal feed <Rss size={14} />
                </button>
                <span>Free. No sign-up. Always yours.</span>
              </section>
              <section className="rail-card promise-card">
                <span className="eyebrow">A CLEARER VIEW</span>
                <div>
                  <ShieldCheck size={18} />
                  <p>
                    <strong>Know where it came from</strong>
                    <span>Every headline links to its original publisher.</span>
                  </p>
                </div>
                <div>
                  <Link2 size={18} />
                  <p>
                    <strong>Fewer repeats</strong>
                    <span>
                      Matching headlines are grouped, with every source
                      preserved.
                    </span>
                  </p>
                </div>
                <div>
                  <Leaf size={18} />
                  <p>
                    <strong>A little breathing room</strong>
                    <span>No ads or tracking scripts on Localbrief.</span>
                  </p>
                </div>
              </section>
              {view === "brief" && (
                <section className="local-links">
                  <span className="eyebrow">USEFUL AROUND SEATTLE</span>
                  <a
                    href="https://www.soundtransit.org/ride-with-us/service-alerts"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Transit service alerts <ExternalLink size={13} />
                  </a>
                  <a
                    href="https://www.seattle.gov/city-light/outages"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Seattle power outages <ExternalLink size={13} />
                  </a>
                  <a
                    href="https://www.seattle.gov/parks"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Parks & recreation <ExternalLink size={13} />
                  </a>
                </section>
              )}
            </aside>
          </div>
          <footer className="page-footer">
            <span>Stay curious. Stay local.</span>
            <div>
              <button onClick={() => setModal("about")}>About & privacy</button>
              <a
                href="https://github.com/Jameslovecs/localbrief"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open source <ExternalLink size={12} />
              </a>
            </div>
          </footer>
        </main>
      </div>
      {modal === "places" && (
        <ModalShell
          title="Make yourself at home."
          label="YOUR PLACES"
          onClose={() => setModal(null)}
        >
          <p className="modal-description">
            Follow a few places or just your own neighborhood. Your brief will
            bring their stories together.
          </p>
          <div className="place-options">
            {PLACES.map((p) => {
              const checked = draft.includes(p.id);
              return (
                <button
                  key={p.id}
                  role="checkbox"
                  aria-checked={checked}
                  className={"place-option " + (checked ? "checked" : "")}
                  onClick={() =>
                    setDraft(
                      checked
                        ? draft.filter((x) => x !== p.id)
                        : [...draft, p.id],
                    )
                  }
                >
                  <span
                    className="place-option-icon"
                    style={{ color: p.color, background: p.color + "12" }}
                  >
                    <MapPin size={20} />
                  </span>
                  <span>
                    <strong>
                      {p.name} <small>{p.state}</small>
                    </strong>
                    <p>{p.note}</p>
                    <small>
                      {SOURCES.filter((s) => s.places.includes(p.id)).length}{" "}
                      curated sources
                    </small>
                  </span>
                  <span className="checkbox">
                    {checked && <Check size={14} />}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="modal-footnote">
            Starting in the Pacific Northwest. Coverage varies by place; some
            publishers also cover regional news. Preferences stay in this
            browser.
          </p>
          <div className="modal-actions">
            <span>
              {draft.length
                ? `${draft.length} place${draft.length === 1 ? "" : "s"} selected`
                : "Choose at least one place"}
            </span>
            <button
              className="primary-button"
              disabled={!draft.length}
              onClick={applyPlaces}
            >
              Save my places <Check size={16} />
            </button>
          </div>
        </ModalShell>
      )}
      {modal === "subscribe" && (
        <ModalShell
          title="A feed that follows your world."
          label="TAKE LOCALBRIEF WITH YOU"
          onClose={() => setModal(null)}
        >
          <div className="subscribe-illustration">
            <Rss size={32} />
          </div>
          <p className="modal-description">
            Add this link to your RSS reader to receive fresh headlines from
            your places. Your reader checks for updates, even when Localbrief is
            closed.
          </p>
          <div className="feed-includes">
            <span>YOUR PERSONAL FEED</span>
            <strong>{selectedPlaces.map((p) => p.name).join(" + ")}</strong>
            <small>
              {topic === "All stories" ? "All topics" : topic} · Original
              headlines · Matching reports grouped
            </small>
          </div>
          <label className="copy-label" htmlFor="rss-link">
            Your RSS link
          </label>
          <div className="copy-field">
            <input
              id="rss-link"
              readOnly
              value={rssUrl}
              onFocus={(e) => e.target.select()}
            />
            <button className="primary-button" onClick={() => copy(rssUrl)}>
              {copied ? <Check size={16} /> : <Copy size={16} />}{" "}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <p className="modal-footnote">
            Paste this URL into your reader’s “Add feed” field. Delivery timing
            and notifications depend on your reader. Email and background
            browser push are not included in this release.
          </p>
          <div className="subscribe-links">
            <a href={rssUrl} target="_blank" rel="noopener noreferrer">
              Open RSS feed <ExternalLink size={14} />
            </a>
            <button
              onClick={() => copy(origin + "/?places=" + places.join(","))}
            >
              Share these places <Link2 size={14} />
            </button>
          </div>
        </ModalShell>
      )}
      {modal === "about" && (
        <ModalShell
          title="A little less noise feels good."
          label="HELLO, WE’RE LOCALBRIEF"
          onClose={() => setModal(null)}
        >
          <div className="about-copy">
            <p>
              Localbrief brings local reporting and public announcements into
              one calm, ad-free reader. It starts in Seattle, with a growing
              collection of Pacific Northwest places.
            </p>
            <h3>Original sources, not invented summaries.</h3>
            <p>
              Headlines and short excerpts come from publishers’ public RSS
              feeds. Explicitly labeled sponsored posts are filtered where
              detectable. Topics are assigned using simple rules. Matching
              headlines may be grouped, but this is not a complete
              event-detection or fact-checking system. Read the original
              reporting for context.
            </p>
            <h3>Freshness you can see.</h3>
            <p>
              We check feeds when you visit and every 10 minutes while this page
              is visible. Feeds may be cached for 10 minutes. Publication dates
              come from the source; a recent check does not mean a recent
              article. Unavailable feeds are labeled.
            </p>
            <h3>Your preferences are yours.</h3>
            <p>
              Places and saved stories live in this browser’s local storage.
              There are no accounts, advertising cookies, analytics scripts, or
              cross-device sync. Hosting infrastructure may process standard
              request logs. Publisher sites and RSS readers have their own
              policies.
            </p>
            <h3>Support local reporting.</h3>
            <p>
              Localbrief is a discovery tool. Some publishers have ads,
              memberships, or paywalls. We link to their work without bypassing
              them. Story copyrights belong to the original publishers.
            </p>
            <a
              className="text-link"
              href="https://github.com/Jameslovecs/localbrief"
              target="_blank"
              rel="noopener noreferrer"
            >
              View the code or report an issue <ExternalLink size={14} />
            </a>
          </div>
        </ModalShell>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}
