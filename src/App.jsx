import React, { useEffect, useMemo, useRef, useState } from "react";

const APP_BG = "#08111F";
const PANEL_BG = "#142033";
const PANEL_BG_2 = "#1B2940";
const PANEL_BORDER = "#2D3E5C";
const TEXT_MAIN = "#F5F7FA";
const TEXT_MUTED = "#AEBBCD";
const BLOCKBUSTER_BLUE = "#003DA5";
const BLOCKBUSTER_DARK_BLUE = "#002B75";
const BLOCKBUSTER_YELLOW = "#FFC72C";
const DANGER_RED = "#B33939";
const ENTRY_BG = PANEL_BG_2;
const ENTRY_BORDER = "#4A5C7C";
const OUTER_BULB_ON = "#FFD65A";
const OUTER_BULB_OFF = "#4D4328";
const CENTER_BULB_ON = "#FFE38A";
const CENTER_BULB_OFF = "#5D532E";

const WHEEL_SLICE_COUNT = 24;
const OUTER_BULB_COUNT = 40;
const CENTER_BULB_COUNT = 18;

const INITIAL_MOVIES = [
  { title: "Waiting", genre: "Comedy" },
  { title: "Barbershop", genre: "Comedy" },
  { title: "Soul Plane", genre: "Comedy" },
  { title: "Night at the Roxbury", genre: "Comedy" },
  { title: "Superstar", genre: "Comedy" },
  { title: "Ladies Man", genre: "Comedy" },
  { title: "White Chicks", genre: "Comedy" },
  { title: "Talladega Nights", genre: "Comedy" },
  { title: "Wedding Crashers", genre: "Comedy" },
  { title: "Grandma's Boy", genre: "Comedy" },
  { title: "Pineapple Express", genre: "Comedy" },
  { title: "The 40 Year Old Virgin", genre: "Comedy" },
  { title: "Knocked Up", genre: "Comedy" },
  { title: "Confessions of a Shopaholic", genre: "Comedy" },
  { title: "It's Complicated", genre: "Comedy" },
  { title: "Something's Gotta Give", genre: "Comedy" },
  { title: "The Break-Up", genre: "Comedy" },
  { title: "The Heartbreak Kid", genre: "Comedy" },
  { title: "A Walk to Remember", genre: "Drama/Romance" },
  { title: "Seven Pounds", genre: "Drama/Romance" },
  { title: "Slumdog Millionaire", genre: "Drama/Romance" },
  { title: "Girl Fight", genre: "Drama/Romance" },
  { title: "Selena", genre: "Drama/Romance" },
  { title: "The Butterfly Effect", genre: "Thriller/Mystery" },
  { title: "They", genre: "Thriller/Mystery" },
  { title: "Phone Booth", genre: "Thriller/Mystery" },
  { title: "The Da Vinci Code", genre: "Thriller/Mystery" },
  { title: "Reservoir Dogs", genre: "Crime" },
  { title: "The Departed", genre: "Crime" },
  { title: "Goodfellas", genre: "Crime" },
  { title: "The Punisher", genre: "Action" },
  { title: "Crank", genre: "Action" },
  { title: "The Island", genre: "Action" },
  { title: "Hairspray", genre: "Family/Holiday/Fantasy" },
  { title: "Elf", genre: "Family/Holiday/Fantasy" },
  { title: "The Wizard of Oz", genre: "Family/Holiday/Fantasy" },
  { title: "How the Grinch Stole Christmas", genre: "Family/Holiday/Fantasy" },
  { title: "Rocky", genre: "Sports" },
  { title: "Rocky 2", genre: "Sports" },
  { title: "Rocky 3", genre: "Sports" },
  { title: "Rocky 4", genre: "Sports" },
  { title: "Rocky 5", genre: "Sports" },
];

function normalizeMovie(movie) {
  return {
    title: movie?.title ?? "Untitled",
    genre: movie?.genre ?? "Unknown",
    watched_ever: movie?.watched_ever ?? false,
    watched_tonight: movie?.watched_tonight ?? false,
    times_selected: movie?.times_selected ?? 0,
    last_selected_date: movie?.last_selected_date ?? "",
    active: movie?.active ?? true,
    favorite: movie?.favorite ?? false,
  };
}

function defaultSettings() {
  return {
    last_genre_selected: "",
    last_title_selected: "",
    avoid_same_genre_back_to_back: true,
    avoid_same_title_repeat: true,
    spin_seconds: 5,
    add_movie_expanded: false,
    spinner_rules_expanded: false,
    movie_list_expanded: true,
  };
}

function loadLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function saveLocalJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function Section({ title, expanded, onToggle, children }) {
  return (
    <div
      className="rounded-2xl overflow-hidden border"
      style={{ background: PANEL_BG, borderColor: PANEL_BORDER }}
    >
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-2 px-4 py-3 text-left"
        style={{ background: PANEL_BG_2 }}
      >
        <span className="font-bold" style={{ color: BLOCKBUSTER_YELLOW }}>
          {expanded ? "▼" : "▶"}
        </span>
        <span className="font-bold" style={{ color: TEXT_MAIN }}>
          {title}
        </span>
      </button>
      {expanded && (
        <div className="p-4" style={{ background: PANEL_BG }}>
          {children}
        </div>
      )}
    </div>
  );
}

function ValueCard({ label, value }) {
  return (
    <div className="flex-1 min-w-0">
      <div className="text-sm font-bold mb-1" style={{ color: BLOCKBUSTER_YELLOW }}>
        {label}
      </div>
      <div
        className="rounded-xl border-2 px-4 py-4 text-lg font-bold truncate"
        style={{
          background: BLOCKBUSTER_BLUE,
          borderColor: BLOCKBUSTER_YELLOW,
          color: BLOCKBUSTER_YELLOW,
        }}
      >
        {value}
      </div>
    </div>
  );
}

function formatToday() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function chooseMovie(movies, settings) {
  const available = movies.filter((m) => m.active && !m.watched_tonight);
  if (!available.length) return null;

  let candidates = [...available];
  const lastGenre = settings.last_genre_selected.trim().toLowerCase();
  const lastTitle = settings.last_title_selected.trim().toLowerCase();

  if (settings.avoid_same_genre_back_to_back && lastGenre) {
    const filtered = candidates.filter((m) => m.genre.trim().toLowerCase() !== lastGenre);
    if (filtered.length) candidates = filtered;
  }

  if (settings.avoid_same_title_repeat && lastTitle) {
    const filtered = candidates.filter((m) => m.title.trim().toLowerCase() !== lastTitle);
    if (filtered.length) candidates = filtered;
  }

  const minimumPicks = Math.min(...candidates.map((m) => m.times_selected || 0));
  const leastSelected = candidates.filter((m) => (m.times_selected || 0) === minimumPicks);
  const favorites = leastSelected.filter((m) => m.favorite);

  if (favorites.length && Math.random() < 0.3) return randomChoice(favorites);
  return randomChoice(leastSelected);
}

function Wheel({ angle, spinning, flash }) {
  const size = 620;
  const center = size / 2;
  const radius = 190;
  const outerBulbRadius = radius + 40;
  const centerBulbRadius = 74;
  const slices = Array.from({ length: WHEEL_SLICE_COUNT }, (_, i) => i);
  const outerBulbs = Array.from({ length: OUTER_BULB_COUNT }, (_, i) => i);
  const centerBulbs = Array.from({ length: CENTER_BULB_COUNT }, (_, i) => i);

  const polar = (r, deg) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: center + r * Math.cos(rad), y: center + r * Math.sin(rad) };
  };

  const donutSlice = (startDeg, endDeg, rOuter, rInner) => {
    const startOuter = polar(rOuter, startDeg);
    const endOuter = polar(rOuter, endDeg);
    const startInner = polar(rInner, endDeg);
    const endInner = polar(rInner, startDeg);
    const largeArc = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${startOuter.x} ${startOuter.y} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${endOuter.x} ${endOuter.y} L ${startInner.x} ${startInner.y} A ${rInner} ${rInner} 0 ${largeArc} 0 ${endInner.x} ${endInner.y} Z`;
  };

  return (
    <div className="relative w-full flex items-center justify-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[720px] h-auto drop-shadow-2xl">
        <circle
          cx={center}
          cy={center}
          r={outerBulbRadius + 14}
          fill={PANEL_BG}
          stroke={PANEL_BORDER}
          strokeWidth="2"
        />

        {outerBulbs.map((i) => {
          const p = polar(outerBulbRadius, (360 / OUTER_BULB_COUNT) * i + angle * 0.5);
          const baseOn = i % 2 === 0;
          const chaseOn = spinning && i % 8 === 0;
          const bulbOn = flash ? i % 3 !== 0 : chaseOn || baseOn;
          return (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r="7"
              fill={bulbOn ? OUTER_BULB_ON : OUTER_BULB_OFF}
              stroke="#3A2F10"
            />
          );
        })}

        <polygon
          points={`${center - 16},${center - radius - 54} ${center + 16},${center - radius - 54} ${center},${center - radius - 12}`}
          fill={BLOCKBUSTER_YELLOW}
          stroke={BLOCKBUSTER_DARK_BLUE}
          strokeWidth="2"
        />

        {slices.map((i) => {
          const extent = 360 / WHEEL_SLICE_COUNT;
          const start = angle + i * extent;
          const end = start + extent;
          return (
            <path
              key={i}
              d={donutSlice(start, end, radius, 0)}
              fill={i % 2 === 0 ? BLOCKBUSTER_BLUE : BLOCKBUSTER_YELLOW}
              stroke="#fff"
              strokeWidth="2"
            />
          );
        })}

        {centerBulbs.map((i) => {
          const p = polar(centerBulbRadius, (360 / CENTER_BULB_COUNT) * i + angle);
          const baseOn = i % 2 === 0;
          const chaseOn = spinning && i % 6 === 0;
          const bulbOn = flash ? i % 2 === 1 : chaseOn || baseOn;
          return (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r="5"
              fill={bulbOn ? CENTER_BULB_ON : CENTER_BULB_OFF}
              stroke="#3A2F10"
            />
          );
        })}

        <circle
          cx={center}
          cy={center}
          r="56"
          fill={flash ? BLOCKBUSTER_YELLOW : BLOCKBUSTER_BLUE}
          stroke="#fff"
          strokeWidth="3"
        />
        <text
          x={center}
          y={center - 8}
          textAnchor="middle"
          fontSize="24"
          fontWeight="700"
          fill={flash ? BLOCKBUSTER_DARK_BLUE : BLOCKBUSTER_YELLOW}
        >
          MOVIE
        </text>
        <text
          x={center}
          y={center + 18}
          textAnchor="middle"
          fontSize="20"
          fontWeight="700"
          fill={flash ? BLOCKBUSTER_DARK_BLUE : BLOCKBUSTER_YELLOW}
        >
          SPINNER
        </text>
      </svg>
    </div>
  );
}

function PopcornOverlay({ movie, onClose }) {
  const [pieces] = useState(() =>
    Array.from({ length: 90 }, (_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      top: `${-10 - Math.random() * 100}%`,
      duration: `${3.5 + Math.random() * 2.5}s`,
      delay: `${Math.random() * 1.5}s`,
      drift: `${-80 + Math.random() * 160}px`,
      size: `${10 + Math.random() * 10}px`,
    }))
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4"
      style={{ background: "rgba(8,17,31,.96)" }}
      onClick={onClose}
    >
      <style>{`
        @keyframes popcornFall {
          0% {
            transform: translate3d(0, -10vh, 0) rotate(0deg);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          100% {
            transform: translate3d(var(--drift), 120vh, 0) rotate(540deg);
            opacity: 0.95;
          }
        }

        @keyframes marqueeBlink {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.35; transform: scale(0.9); }
        }
      `}</style>

      {pieces.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full pointer-events-none"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size,
            background: "#FFF6D9",
            boxShadow: "8px -4px 0 #FFFDF4, -6px -5px 0 #FFF9E8",
            animation: `popcornFall ${p.duration} linear ${p.delay} infinite`,
            ["--drift"]: p.drift,
            zIndex: 1,
          }}
        />
      ))}

      <div className="relative w-full max-w-3xl" style={{ zIndex: 2 }}>
        <div
          className="absolute inset-0 rounded-[2rem] translate-x-3 translate-y-3"
          style={{ background: "#041030" }}
        />

        <div
          className="relative rounded-[2rem] border-4 px-6 py-10 text-center overflow-visible"
          style={{ background: BLOCKBUSTER_BLUE, borderColor: BLOCKBUSTER_YELLOW }}
        >
          <div className="absolute -top-8 left-4 right-4 flex justify-between">
            {Array.from({ length: 18 }, (_, i) => (
              <span
                key={`top-${i}`}
                className="rounded-full border"
                style={{
                  width: "14px",
                  height: "14px",
                  background: OUTER_BULB_ON,
                  borderColor: "#3A2F10",
                  animation: `marqueeBlink 1s ${i * 0.08}s infinite`,
                }}
              />
            ))}
          </div>

          <div className="absolute -bottom-8 left-4 right-4 flex justify-between">
            {Array.from({ length: 18 }, (_, i) => (
              <span
                key={`bottom-${i}`}
                className="rounded-full border"
                style={{
                  width: "14px",
                  height: "14px",
                  background: OUTER_BULB_ON,
                  borderColor: "#3A2F10",
                  animation: `marqueeBlink 1s ${i * 0.08}s infinite`,
                }}
              />
            ))}
          </div>

          <div className="absolute top-4 bottom-4 -left-8 flex flex-col justify-between">
            {Array.from({ length: 8 }, (_, i) => (
              <span
                key={`left-${i}`}
                className="rounded-full border"
                style={{
                  width: "14px",
                  height: "14px",
                  background: OUTER_BULB_ON,
                  borderColor: "#3A2F10",
                  animation: `marqueeBlink 1s ${i * 0.08}s infinite`,
                }}
              />
            ))}
          </div>

          <div className="absolute top-4 bottom-4 -right-8 flex flex-col justify-between">
            {Array.from({ length: 8 }, (_, i) => (
              <span
                key={`right-${i}`}
                className="rounded-full border"
                style={{
                  width: "14px",
                  height: "14px",
                  background: OUTER_BULB_ON,
                  borderColor: "#3A2F10",
                  animation: `marqueeBlink 1s ${i * 0.08}s infinite`,
                }}
              />
            ))}
          </div>

          <div
            className="text-4xl md:text-5xl font-extrabold mb-6"
            style={{ color: BLOCKBUSTER_YELLOW }}
          >
            NOW SHOWING
          </div>

          <div
            className="text-4xl md:text-6xl font-extrabold leading-tight"
            style={{ color: TEXT_MAIN }}
          >
            {movie.title}
          </div>

          <div className="mt-5 text-xl font-bold" style={{ color: BLOCKBUSTER_YELLOW }}>
            {movie.genre}
          </div>

          <div className="mt-8 text-sm" style={{ color: TEXT_MAIN }}>
            Tap anywhere to close
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [movies, setMovies] = useState(() => {
    const stored = loadLocalJson("movie-night-spinner-movies", null);
    return (stored ?? INITIAL_MOVIES).map(normalizeMovie);
  });

  const [settings, setSettings] = useState(() => ({
    ...defaultSettings(),
    ...loadLocalJson("movie-night-spinner-settings", {}),
  }));

  const [titleInput, setTitleInput] = useState("");
  const [genreInput, setGenreInput] = useState("");
  const [newFavorite, setNewFavorite] = useState(false);
  const [editingOriginalTitle, setEditingOriginalTitle] = useState("");
  const [previewMovie, setPreviewMovie] = useState(null);
  const [confirmedMovie, setConfirmedMovie] = useState(null);
  const [spinning, setSpinning] = useState(false);
  const [angle, setAngle] = useState(0);
  const [flash, setFlash] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showCelebrate, setShowCelebrate] = useState(false);

  const intervalRef = useRef(null);
  const timeoutRef = useRef(null);
  const pendingMovieRef = useRef(null);

  useEffect(() => saveLocalJson("movie-night-spinner-movies", movies), [movies]);
  useEffect(() => saveLocalJson("movie-night-spinner-settings", settings), [settings]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const sortedMovies = useMemo(
    () => [...movies].sort((a, b) => a.genre.localeCompare(b.genre) || a.title.localeCompare(b.title)),
    [movies]
  );

  const selectedMovieText = previewMovie?.title || confirmedMovie?.title || "Ready to spin";
  const selectedGenreText = previewMovie?.genre || confirmedMovie?.genre || "—";

  function updateMovieByTitle(title, updater) {
    setMovies((prev) =>
      prev.map((m) => (m.title.toLowerCase() === title.toLowerCase() ? updater({ ...m }) : m))
    );
  }

  function clearMovieForm() {
    setTitleInput("");
    setGenreInput("");
    setNewFavorite(false);
    setEditingOriginalTitle("");
  }

  function addMovie() {
    const title = titleInput.trim();
    const genre = genreInput.trim() || "Unknown";
    if (!title) {
      alert("Enter a movie title.");
      return;
    }
    if (movies.some((m) => m.title.toLowerCase() === title.toLowerCase())) {
      alert("That movie is already in your collection.");
      return;
    }
    setMovies((prev) => [...prev, normalizeMovie({ title, genre, favorite: newFavorite })]);
    clearMovieForm();
  }

  function saveMovieEdit() {
    const newTitle = titleInput.trim();
    const newGenre = genreInput.trim() || "Unknown";
    if (!newTitle) {
      alert("Enter a movie title.");
      return;
    }
    if (
      movies.some(
        (m) =>
          m.title.toLowerCase() === newTitle.toLowerCase() &&
          m.title.toLowerCase() !== editingOriginalTitle.toLowerCase()
      )
    ) {
      alert("Another movie already has that title.");
      return;
    }
    setMovies((prev) =>
      prev.map((m) => {
        if (m.title.toLowerCase() !== editingOriginalTitle.toLowerCase()) return m;
        return { ...m, title: newTitle, genre: newGenre, favorite: newFavorite };
      })
    );
    clearMovieForm();
  }

  function startEditMode(movie) {
    setSettings((s) => ({ ...s, add_movie_expanded: true }));
    setEditingOriginalTitle(movie.title);
    setTitleInput(movie.title);
    setGenreInput(movie.genre);
    setNewFavorite(!!movie.favorite);
  }

  function resetWatchedStatusOnly() {
    if (!window.confirm("Clear the Watched column?")) return;
    setMovies((prev) => prev.map((m) => ({ ...m, watched_tonight: false })));
    setPreviewMovie(null);
    setConfirmedMovie(null);
    setShowPreview(false);
  }

  function resetHistoryOnly() {
    if (
      !window.confirm(
        "Clear selection history, last picked dates, and watched status?\n\nFavorites, titles, genres, and active status will stay."
      )
    ) {
      return;
    }

    setMovies((prev) =>
      prev.map((m) => ({
        ...m,
        watched_ever: false,
        watched_tonight: false,
        times_selected: 0,
        last_selected_date: "",
      }))
    );
    setSettings((s) => ({ ...s, last_genre_selected: "", last_title_selected: "" }));
    setPreviewMovie(null);
    setConfirmedMovie(null);
    setShowPreview(false);
  }

  function startSpin() {
    if (spinning) return;

    const available = movies.filter((m) => m.active && !m.watched_tonight);
    if (!available.length) {
      alert("There are no active movies left to choose from.");
      return;
    }

    const targetMovie = chooseMovie(movies, settings);
    if (!targetMovie) {
      alert("Could not choose a movie.");
      return;
    }

    pendingMovieRef.current = targetMovie;
    setPreviewMovie(null);
    setShowPreview(false);
    setFlash(false);
    setSpinning(true);

    let velocity = 10 + Math.random() * 2;

    intervalRef.current = setInterval(() => {
      setAngle((prev) => (prev + velocity) % 360);
      velocity = Math.max(0.4, velocity * 0.985);
    }, 20);

    timeoutRef.current = setTimeout(() => {
      clearInterval(intervalRef.current);
      setSpinning(false);
      setPreviewMovie(pendingMovieRef.current);
      setShowPreview(true);
      setFlash(true);
      setTimeout(() => setFlash(false), 900);
    }, Math.max(3000, settings.spin_seconds * 1000));
  }

  function confirmMovie() {
    if (!previewMovie) return;
    const today = formatToday();
    const pickedTitle = previewMovie.title;

    setMovies((prev) =>
      prev.map((m) => {
        if (m.title.toLowerCase() !== pickedTitle.toLowerCase()) return m;
        return {
          ...m,
          watched_tonight: true,
          watched_ever: true,
          times_selected: (m.times_selected || 0) + 1,
          last_selected_date: today,
        };
      })
    );

    setSettings((s) => ({
      ...s,
      last_genre_selected: previewMovie.genre,
      last_title_selected: previewMovie.title,
    }));

    setConfirmedMovie({
      ...previewMovie,
      watched_tonight: true,
      watched_ever: true,
      last_selected_date: today,
    });

    setShowPreview(false);
    setShowCelebrate(true);
  }

  return (
    <div className="min-h-screen" style={{ background: APP_BG, color: TEXT_MAIN }}>
      <div className="max-w-[1600px] mx-auto p-4 md:p-6">
        <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_.8fr] gap-6">
          <div>
            <h1 className="text-4xl md:text-5xl font-extrabold mb-4" style={{ color: BLOCKBUSTER_YELLOW }}>
              Movie Night Spinner
            </h1>

            <div className="rounded-[2rem] p-4 md:p-6 border" style={{ background: APP_BG, borderColor: PANEL_BORDER }}>
              <Wheel angle={angle} spinning={spinning} flash={flash} />

              <div className="flex flex-wrap justify-center gap-3 mt-2">
                <button
                  onClick={startSpin}
                  disabled={spinning}
                  className="px-8 py-3 rounded-xl font-bold disabled:opacity-60"
                  style={{ background: BLOCKBUSTER_BLUE, color: BLOCKBUSTER_YELLOW }}
                >
                  {spinning ? "SPINNING..." : "SPIN"}
                </button>

                {previewMovie && !showPreview && (
                  <button
                    onClick={confirmMovie}
                    className="px-8 py-3 rounded-xl font-bold"
                    style={{ background: BLOCKBUSTER_BLUE, color: BLOCKBUSTER_YELLOW }}
                  >
                    CONFIRM MOVIE
                  </button>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-4 mt-6">
                <ValueCard label="Selected Movie" value={selectedMovieText} />
                <ValueCard label="Genre" value={selectedGenreText} />
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-3xl font-bold mb-4">Collection Control Panel</h2>

            <div className="space-y-4">
              <Section
                title="Add Movie"
                expanded={settings.add_movie_expanded}
                onToggle={() => setSettings((s) => ({ ...s, add_movie_expanded: !s.add_movie_expanded }))}
              >
                <div className="text-sm font-bold mb-2" style={{ color: BLOCKBUSTER_YELLOW }}>
                  {editingOriginalTitle ? `Editing: ${editingOriginalTitle}` : "Add a new movie to the collection"}
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-bold mb-1">Title</label>
                    <input
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                      className="w-full rounded-xl px-4 py-3 border-2 outline-none"
                      style={{ background: ENTRY_BG, color: TEXT_MAIN, borderColor: ENTRY_BORDER }}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold mb-1">Genre</label>
                    <input
                      value={genreInput}
                      onChange={(e) => setGenreInput(e.target.value)}
                      className="w-full rounded-xl px-4 py-3 border-2 outline-none"
                      style={{ background: ENTRY_BG, color: TEXT_MAIN, borderColor: ENTRY_BORDER }}
                    />
                  </div>

                  <button
                    onClick={() => setNewFavorite((v) => !v)}
                    className="px-4 py-2 rounded-xl font-bold"
                    style={{ background: ENTRY_BG, color: TEXT_MAIN }}
                  >
                    {newFavorite ? "★ Favorite" : "☆ Favorite"}
                  </button>

                  <div className="flex gap-3 flex-wrap">
                    <button
                      onClick={editingOriginalTitle ? saveMovieEdit : addMovie}
                      className="px-5 py-3 rounded-xl font-bold"
                      style={{ background: BLOCKBUSTER_BLUE, color: BLOCKBUSTER_YELLOW }}
                    >
                      {editingOriginalTitle ? "SAVE CHANGES" : "ADD MOVIE"}
                    </button>

                    {editingOriginalTitle && (
                      <button
                        onClick={clearMovieForm}
                        className="px-5 py-3 rounded-xl font-bold"
                        style={{ background: DANGER_RED, color: TEXT_MAIN }}
                      >
                        CANCEL
                      </button>
                    )}
                  </div>
                </div>
              </Section>

              <Section
                title="Spinner Rules"
                expanded={settings.spinner_rules_expanded}
                onToggle={() => setSettings((s) => ({ ...s, spinner_rules_expanded: !s.spinner_rules_expanded }))}
              >
                <div className="space-y-3">
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={settings.avoid_same_genre_back_to_back}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, avoid_same_genre_back_to_back: e.target.checked }))
                      }
                    />
                    <span>Avoid same genre back-to-back</span>
                  </label>

                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={settings.avoid_same_title_repeat}
                      onChange={(e) =>
                        setSettings((s) => ({ ...s, avoid_same_title_repeat: e.target.checked }))
                      }
                    />
                    <span>Avoid same title repeat</span>
                  </label>

                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-bold" style={{ color: BLOCKBUSTER_YELLOW }}>
                      Spin seconds
                    </span>
                    <input
                      type="number"
                      min="3"
                      max="20"
                      value={settings.spin_seconds}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          spin_seconds: Math.min(20, Math.max(3, Number(e.target.value) || 3)),
                        }))
                      }
                      className="w-20 rounded-xl px-4 py-2 border-2"
                      style={{ background: ENTRY_BG, color: TEXT_MAIN, borderColor: ENTRY_BORDER }}
                    />
                  </div>
                </div>
              </Section>

              <Section
                title="Movie Checklist / History"
                expanded={settings.movie_list_expanded}
                onToggle={() => setSettings((s) => ({ ...s, movie_list_expanded: !s.movie_list_expanded }))}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div className="text-sm font-bold" style={{ color: BLOCKBUSTER_YELLOW }}>
                    Watched = confirmed selection • Active = included in spins • Click star to favorite
                  </div>

                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={resetHistoryOnly}
                      className="px-4 py-2 rounded-xl text-sm font-bold"
                      style={{ background: BLOCKBUSTER_BLUE, color: BLOCKBUSTER_YELLOW }}
                    >
                      RESET HISTORY
                    </button>

                    <button
                      onClick={resetWatchedStatusOnly}
                      className="px-4 py-2 rounded-xl text-sm font-bold"
                      style={{ background: BLOCKBUSTER_BLUE, color: BLOCKBUSTER_YELLOW }}
                    >
                      RESET WATCHED
                    </button>
                  </div>
                </div>

                <div className="overflow-auto rounded-2xl border" style={{ borderColor: PANEL_BORDER }}>
                  <table className="w-full min-w-[900px] text-sm">
                    <thead style={{ background: PANEL_BG_2 }}>
                      <tr>
                        <th className="text-left p-3">Watched</th>
                        <th className="text-left p-3">Active</th>
                        <th className="text-left p-3">Star</th>
                        <th className="text-left p-3">Title</th>
                        <th className="text-left p-3">Genre</th>
                        <th className="text-left p-3">Selected</th>
                        <th className="text-left p-3">Last Picked</th>
                        <th className="text-left p-3">Edit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedMovies.map((movie, idx) => (
                        <tr key={movie.title} style={{ background: idx % 2 === 0 ? PANEL_BG : PANEL_BG_2 }}>
                          <td className="p-3">
                            <input
                              type="checkbox"
                              checked={movie.watched_tonight}
                              onChange={(e) =>
                                updateMovieByTitle(movie.title, (m) => ({
                                  ...m,
                                  watched_tonight: e.target.checked,
                                }))
                              }
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="checkbox"
                              checked={movie.active}
                              onChange={(e) =>
                                updateMovieByTitle(movie.title, (m) => ({
                                  ...m,
                                  active: e.target.checked,
                                }))
                              }
                            />
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() =>
                                updateMovieByTitle(movie.title, (m) => ({
                                  ...m,
                                  favorite: !m.favorite,
                                }))
                              }
                              className="text-xl font-bold"
                              style={{ color: movie.favorite ? BLOCKBUSTER_YELLOW : TEXT_MUTED }}
                            >
                              {movie.favorite ? "★" : "☆"}
                            </button>
                          </td>
                          <td className="p-3 font-medium">{movie.title}</td>
                          <td className="p-3" style={{ color: TEXT_MUTED }}>
                            {movie.genre}
                          </td>
                          <td className="p-3">{movie.times_selected}</td>
                          <td className="p-3" style={{ color: TEXT_MUTED }}>
                            {movie.last_selected_date || "—"}
                          </td>
                          <td className="p-3">
                            <button
                              onClick={() => startEditMode(movie)}
                              className="px-3 py-1 rounded-lg text-sm font-bold"
                              style={{ background: BLOCKBUSTER_BLUE, color: BLOCKBUSTER_YELLOW }}
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Section>
            </div>
          </div>
        </div>
      </div>

      {showPreview && previewMovie && (
        <div className="fixed inset-0 z-40 flex items-center justify-center px-4" style={{ background: "rgba(8,17,31,.88)" }}>
          <div
            className="w-full max-w-xl rounded-[2rem] border p-6 text-center"
            style={{ background: ENTRY_BG, borderColor: PANEL_BORDER }}
          >
            <div className="text-4xl font-extrabold mb-4" style={{ color: BLOCKBUSTER_YELLOW }}>
              NOW SHOWING
            </div>
            <div className="text-4xl md:text-5xl font-extrabold leading-tight mb-3">
              {previewMovie.title}
            </div>
            <div className="text-xl font-bold mb-8" style={{ color: BLOCKBUSTER_YELLOW }}>
              {previewMovie.genre}
            </div>

            <div className="flex justify-center gap-3 flex-wrap">
              <button
                onClick={() => {
                  setShowPreview(false);
                  startSpin();
                }}
                className="px-5 py-3 rounded-xl font-bold"
                style={{ background: ENTRY_BG, color: BLOCKBUSTER_YELLOW }}
              >
                SPIN AGAIN
              </button>

              <button
                onClick={confirmMovie}
                className="px-5 py-3 rounded-xl font-bold"
                style={{ background: ENTRY_BG, color: BLOCKBUSTER_YELLOW }}
              >
                CONFIRM MOVIE
              </button>
            </div>
          </div>
        </div>
      )}

      {showCelebrate && confirmedMovie && (
        <PopcornOverlay movie={confirmedMovie} onClose={() => setShowCelebrate(false)} />
      )}
    </div>
  );
}