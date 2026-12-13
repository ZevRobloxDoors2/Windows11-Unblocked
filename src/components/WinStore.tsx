import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search, Gamepad2, AppWindow, Play, ChevronRight, ChevronLeft,
  Sparkles, Heart, Star, Share2, Check, Eye, Users, Clock,
  Dices, Lightbulb, Shield, Trash2, X, Pin, ChevronDown, ChevronUp, Loader2
} from 'lucide-react';
import { ALL_GAMES, GameItem, getDisplayImage, getFanmadeSvgImage } from '../games';
import { UserProfile } from '../types';
import { db } from '../firebase';
import { collection, doc, onSnapshot, setDoc, increment, addDoc, serverTimestamp } from 'firebase/firestore';

const GENRE_FILTERS = [
  'All',
  'Multiplayer',
  'Sandbox',
  'Action',
  'Racing',
  'Rhythm',
  'Sports',
  'Horror',
  'Puzzle',
  'Strategy',
  'Fighting',
  'Idle',
  'Building',
];

const SIMILAR_GENRES_CARDS = [
  { title: 'Multiplayer Arenas', genres: ['Multiplayer', 'Fighting', 'FPS'], desc: 'Compete live with players in 1v1 duels, battle royales, and kart arenas.', gradient: 'from-blue-600/30 to-indigo-700/20', border: 'border-blue-500/30' },
  { title: 'Sandbox & Physics', genres: ['Sandbox', 'Building', 'Simulation'], desc: 'Spawn objects, test physics destruction, and build open worlds without limits.', gradient: 'from-emerald-600/30 to-teal-700/20', border: 'border-emerald-500/30' },
  { title: 'Rhythm & Music', genres: ['Rhythm', 'Arcade'], desc: 'Hit fast arrow charts, sync to heavy beats, and conquer FNF mods & Geometry Dash.', gradient: 'from-pink-600/30 to-purple-700/20', border: 'border-pink-500/30' },
  { title: 'High-Speed Racing', genres: ['Racing', 'Driving'], desc: 'Master tight drifts, highway traffic escapes, stunts, and 3D supercar parking.', gradient: 'from-orange-600/30 to-red-700/20', border: 'border-orange-500/30' },
  { title: 'Survival Horror', genres: ['Horror', 'Escape'], desc: 'Outsmart eerie animatronics, doppelgängers, and haunted mazes.', gradient: 'from-rose-600/30 to-zinc-800/40', border: 'border-rose-500/30' },
  { title: 'Sports & Arcade', genres: ['Sports', 'Puzzle', 'Strategy'], desc: 'Shoot hoops, throw touchdowns, crack courtroom mysteries, or out-think opponents.', gradient: 'from-amber-500/25 to-orange-700/20', border: 'border-amber-500/30' },
];

const RECENT_STORAGE_KEY = 'ct_recent_games_v1';
const FAVORITES_STORAGE_KEY = 'ct_favorite_games_v1';
const LIKES_STORAGE_KEY = 'ct_liked_games_v1';

interface WinStoreProps {
  installedApps: string[];
  onInstall: (id: string) => void;
  onPlay: (game: GameItem) => void;
  isLowQuality?: boolean;
  userProfile?: UserProfile | null;
}

export function WinStore({
  installedApps,
  onInstall,
  onPlay,
  isLowQuality = false,
  userProfile,
}: WinStoreProps) {
  const [contentType, setContentType] = useState<'game' | 'app'>('game');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');

  // Spotlight state
  const spotlightGames = useMemo(
    () => ALL_GAMES.filter((g) => g.type === 'game' && g.isNew),
    []
  );
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [spotlightPaused, setSpotlightPaused] = useState(false);

  // Hover trailer preview + expanded details state
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [trailerCardId, setTrailerCardId] = useState<string | null>(null);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const hoverTimerRef = useRef<number | null>(null);

  // Recent / Favorites / Likes
  const [shelfTab, setShelfTab] = useState<'recent' | 'favorites'>('recent');
  const [recentIds, setRecentIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [likedIds, setLikedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(LIKES_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Live Playground Stats & Friends Playing
  const [playCounts, setPlayCounts] = useState<Record<string, number>>({});
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [playingCounts, setPlayingCounts] = useState<Record<string, number>>({});

  // Roulette Modal ("Mystery Pick")
  const [rouletteOpen, setRouletteOpen] = useState(false);
  const [rouletteStrip, setRouletteStrip] = useState<GameItem[]>([]);
  const [rouletteWinner, setRouletteWinner] = useState<GameItem | null>(null);
  const [rouletteSpinning, setRouletteSpinning] = useState(false);
  const [rouletteOffset, setRouletteOffset] = useState(0);

  // Suggest Modal
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestType, setSuggestType] = useState<'game' | 'app'>('game');
  const [suggestName, setSuggestName] = useState('');
  const [suggestDesc, setSuggestDesc] = useState('');
  const [suggestSubmitting, setSuggestSubmitting] = useState(false);
  const [suggestSuccess, setSuggestSuccess] = useState(false);

  const fanmadeSvg = isLowQuality || localStorage.getItem('fanmade_svg_images') === 'true';

  // Auto-advance spotlight every 6.5s
  useEffect(() => {
    if (spotlightPaused || spotlightGames.length <= 1 || contentType !== 'game') return;
    const id = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightGames.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [spotlightPaused, spotlightGames.length, contentType]);

  // Listen for live play/like stats and online players in Firestore
  useEffect(() => {
    const unsubStats = onSnapshot(
      doc(db, 'game_data', 'playground_stats'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() || {};
          if (data.plays) setPlayCounts(data.plays);
          if (data.likes) setLikeCounts(data.likes);
        }
      },
      () => {}
    );

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const counts: Record<string, number> = {};
        snap.docs.forEach((d) => {
          const u = d.data();
          if (u.status !== 'Appear offline' && u.currentGame?.title) {
            const key = u.currentGame.title;
            counts[key] = (counts[key] || 0) + 1;
          }
        });
        setPlayingCounts(counts);
      },
      () => {}
    );

    return () => {
      unsubStats();
      unsubUsers();
    };
  }, []);

  // Sync recent/favorites updates across components
  useEffect(() => {
    const syncStorage = () => {
      try {
        setRecentIds(JSON.parse(localStorage.getItem(RECENT_STORAGE_KEY) || '[]'));
        setFavoriteIds(JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) || '[]'));
        setLikedIds(JSON.parse(localStorage.getItem(LIKES_STORAGE_KEY) || '[]'));
      } catch {}
    };
    window.addEventListener('playground-storage-sync', syncStorage);
    return () => window.removeEventListener('playground-storage-sync', syncStorage);
  }, []);

  const handleLaunch = (item: GameItem) => {
    // Update recent games
    const nextRecent = [item.id, ...recentIds.filter((id) => id !== item.id)].slice(0, 14);
    setRecentIds(nextRecent);
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(nextRecent));
    window.dispatchEvent(new CustomEvent('playground-storage-sync'));

    // Increment play counter in Firestore asynchronously
    setDoc(
      doc(db, 'game_data', 'playground_stats'),
      { plays: { [item.id]: increment(1) } },
      { merge: true }
    ).catch(() => {});

    onPlay(item);
  };

  const toggleFavorite = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const next = favoriteIds.includes(id)
      ? favoriteIds.filter((f) => f !== id)
      : [id, ...favoriteIds];
    setFavoriteIds(next);
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('playground-storage-sync'));
  };

  const toggleLike = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const alreadyLiked = likedIds.includes(id);
    const next = alreadyLiked ? likedIds.filter((l) => l !== id) : [...likedIds, id];
    setLikedIds(next);
    localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('playground-storage-sync'));

    setDoc(
      doc(db, 'game_data', 'playground_stats'),
      { likes: { [id]: increment(alreadyLiked ? -1 : 1) } },
      { merge: true }
    ).catch(() => {});
  };

  const handleCopyShare = (e: React.MouseEvent, item: GameItem) => {
    e.stopPropagation();
    const url = `${window.location.origin}${window.location.pathname}?play=${encodeURIComponent(item.id)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(item.id);
    setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
  };

  const clearRecent = () => {
    setRecentIds([]);
    localStorage.removeItem(RECENT_STORAGE_KEY);
  };

  const handleCardMouseEnter = (item: GameItem) => {
    setHoveredCardId(item.id);
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    if (item.youtubeTrailerId && !isLowQuality) {
      hoverTimerRef.current = window.setTimeout(() => {
        setTrailerCardId(item.id);
      }, 200);
    }
  };

  const handleCardMouseLeave = (id: string) => {
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    setHoveredCardId((prev) => (prev === id ? null : prev));
    setTrailerCardId((prev) => (prev === id ? null : prev));
  };

  // Filtered catalog
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_GAMES.filter((item) => {
      if ((item.type || 'game') !== contentType) return false;
      if (contentType === 'game' && selectedGenre !== 'All') {
        const gMatch =
          item.category?.toLowerCase() === selectedGenre.toLowerCase() ||
          (item.tags || []).some((t) => t.toLowerCase() === selectedGenre.toLowerCase());
        if (!gMatch) return false;
      }
      if (q) {
        const hay = `${item.title} ${item.category || ''} ${item.creator || ''} ${item.description || ''} ${(item.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [contentType, selectedGenre, searchQuery]);

  // Shelf items (Recent or Favorites)
  const shelfItems = useMemo(() => {
    const ids = shelfTab === 'recent' ? recentIds : favoriteIds;
    return ids
      .map((id) => ALL_GAMES.find((g) => g.id === id))
      .filter((g): g is GameItem => Boolean(g));
  }, [shelfTab, recentIds, favoriteIds]);

  // Roulette Spinner
  const launchRoulette = () => {
    const pool = ALL_GAMES.filter((g) => (g.type || 'game') === contentType);
    if (pool.length === 0) return;

    const strip: GameItem[] = [];
    for (let i = 0; i < 24; i++) {
      strip.push(pool[Math.floor(Math.random() * pool.length)]);
    }
    const winIdx = 18;
    const winner = strip[winIdx];

    setRouletteStrip(strip);
    setRouletteWinner(null);
    setRouletteOffset(0);
    setRouletteOpen(true);
    setRouletteSpinning(true);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        // Each card width = 180px + 12px gap = 192px
        const cardStride = 192;
        const jitter = Math.floor(Math.random() * 44) - 22;
        setRouletteOffset(winIdx * cardStride + jitter);
      });
    });

    window.setTimeout(() => {
      setRouletteSpinning(false);
      setRouletteWinner(winner);
    }, 2600);
  };

  // Suggest submit
  const handleSuggestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suggestName.trim() || !suggestDesc.trim()) return;
    setSuggestSubmitting(true);
    try {
      await addDoc(collection(db, 'app_suggestions'), {
        userId: userProfile?.uid || 'guest',
        gamertag: userProfile?.gamertag || 'Guest',
        name: suggestName.trim(),
        type: suggestType,
        description: suggestDesc.trim(),
        status: 'pending',
        createdAt: Date.now(),
        timestamp: serverTimestamp(),
      });
    } catch {
      const localSuggestions = JSON.parse(localStorage.getItem('app_suggestions_local') || '[]');
      localSuggestions.push({
        name: suggestName.trim(),
        type: suggestType,
        description: suggestDesc.trim(),
        createdAt: Date.now(),
      });
      localStorage.setItem('app_suggestions_local', JSON.stringify(localSuggestions));
    } finally {
      setSuggestSubmitting(false);
      setSuggestSuccess(true);
      setSuggestName('');
      setSuggestDesc('');
      setTimeout(() => {
        setSuggestSuccess(false);
        setSuggestOpen(false);
      }, 1500);
    }
  };

  const currentSpotlight = spotlightGames[spotlightIndex] || ALL_GAMES[0];

  return (
    <div className="h-full w-full bg-[#0f0f10] text-zinc-100 overflow-y-auto custom-scrollbar flex flex-col">
      {/* Sticky Top Bar */}
      <div className="sticky top-0 z-30 bg-[#0f0f10]/92 backdrop-blur-xl border-b border-white/[0.07] px-5 sm:px-7 py-4">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Brand Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 flex items-center justify-center shadow-lg shadow-orange-500/20 shrink-0">
              <Gamepad2 size={21} className="text-black" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                The Playground
              </h1>
              <p className="text-[11px] sm:text-xs text-zinc-400">
                Explore instant games and apps · Hover any card for gameplay &amp; trailer preview
              </p>
            </div>
          </div>

          {/* Search + Type Switcher + Action Pills */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px] sm:w-64">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${contentType === 'game' ? 'games' : 'apps'}, tags, creators...`}
                className="w-full bg-[#18181b] border border-white/10 focus:border-amber-400/60 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-zinc-500 outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Magnetic Games / Apps Switcher */}
            <div className="flex items-center bg-[#18181b] p-1 rounded-xl border border-white/10">
              <button
                onClick={() => { setContentType('game'); setSelectedGenre('All'); }}
                className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  contentType === 'game' ? 'text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {contentType === 'game' && (
                  <motion.span
                    layoutId="storeTypePill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 bg-white rounded-lg"
                  />
                )}
                <Gamepad2 size={14} className="relative z-10" />
                <span className="relative z-10">Games</span>
              </button>
              <button
                onClick={() => setContentType('app')}
                className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  contentType === 'app' ? 'text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {contentType === 'app' && (
                  <motion.span
                    layoutId="storeTypePill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 bg-white rounded-lg"
                  />
                )}
                <AppWindow size={14} className="relative z-10" />
                <span className="relative z-10">Apps</span>
              </button>
            </div>

            {/* Mystery Pick Roulette */}
            <button
              onClick={launchRoulette}
              className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Spin Mystery Pick Roulette"
            >
              <Dices size={14} />
              <span className="hidden sm:inline">Mystery Pick</span>
            </button>

            {/* Suggest Game / App */}
            <button
              onClick={() => setSuggestOpen(true)}
              className="px-3 py-2 rounded-xl bg-[#18181b] hover:bg-zinc-800 border border-white/10 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Suggest a Game or App"
            >
              <Lightbulb size={14} className="text-yellow-400" />
              <span className="hidden sm:inline">Suggest</span>
            </button>

            {/* DMCA */}
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('open-dmca'))}
              className="px-3 py-2 rounded-xl bg-[#18181b] hover:bg-zinc-800 border border-white/10 text-zinc-400 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="DMCA & Copyright Policy"
            >
              <Shield size={14} />
              <span className="hidden sm:inline">DMCA</span>
            </button>
          </div>
        </div>

        {/* Genre Filter Strip */}
        {contentType === 'game' && (
          <div className="max-w-7xl mx-auto mt-3.5 flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
            {GENRE_FILTERS.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-black' : 'text-zinc-400 hover:text-white bg-[#18181b] border border-white/[0.06]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="genreFilterPill"
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 bg-white rounded-full"
                    />
                  )}
                  <span className="relative z-10">{genre}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="max-w-7xl w-full mx-auto px-5 sm:px-7 py-6 space-y-8 flex-1">
        {/* Dynamic Hero Spotlight Banner */}
        {contentType === 'game' && !searchQuery && selectedGenre === 'All' && currentSpotlight && (
          <div
            onMouseEnter={() => setSpotlightPaused(true)}
            onMouseLeave={() => setSpotlightPaused(false)}
            className="relative rounded-2xl bg-[#141417] border border-amber-400/35 overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.55)]"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
              {/* Left Copy */}
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-center space-y-4 z-10">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[11px] font-extrabold uppercase tracking-wider">
                    <Sparkles size={12} /> Spotlight Drop
                  </span>
                  {currentSpotlight.category && (
                    <span className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-zinc-300 text-[11px] font-semibold">
                      {currentSpotlight.category}
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {currentSpotlight.title}
                  </h2>
                  {currentSpotlight.creator && (
                    <p className="text-xs text-zinc-400 mt-1">by {currentSpotlight.creator}</p>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed line-clamp-3">
                  {currentSpotlight.description || 'Featured new arrival in The Playground.'}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    onClick={() => handleLaunch(currentSpotlight)}
                    className="px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-lg transition-transform active:scale-95 cursor-pointer"
                  >
                    <Play size={15} fill="currentColor" /> Play Now
                  </button>
                  <button
                    onClick={launchRoulette}
                    className="px-4 py-2.5 rounded-xl bg-[#18181b] hover:bg-zinc-800 border border-white/15 text-zinc-200 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Dices size={15} className="text-amber-400" /> Surprise Me
                  </button>
                </div>

                {/* Carousel Controls */}
                {spotlightGames.length > 1 && (
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={() => setSpotlightIndex((prev) => (prev - 1 + spotlightGames.length) % spotlightGames.length)}
                      className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-zinc-300 cursor-pointer"
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <div className="flex items-center gap-1.5">
                      {spotlightGames.map((g, idx) => (
                        <button
                          key={g.id}
                          onClick={() => setSpotlightIndex(idx)}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            idx === spotlightIndex ? 'w-6 bg-amber-400' : 'w-1.5 bg-zinc-600 hover:bg-zinc-400'
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      onClick={() => setSpotlightIndex((prev) => (prev + 1) % spotlightGames.length)}
                      className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-zinc-300 cursor-pointer"
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                )}
              </div>

              {/* Right 16:9 Cover */}
              <div
                onClick={() => handleLaunch(currentSpotlight)}
                className="lg:col-span-7 relative aspect-video lg:h-[310px] w-full overflow-hidden cursor-pointer group"
              >
                <img
                  src={getDisplayImage(currentSpotlight, fanmadeSvg)}
                  alt={currentSpotlight.title}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.dataset.fallbackTried && currentSpotlight.youtubeTrailerId) {
                      img.dataset.fallbackTried = '1';
                      img.src = `https://i.ytimg.com/vi/${currentSpotlight.youtubeTrailerId}/hqdefault.jpg`;
                    } else {
                      img.src = getFanmadeSvgImage(currentSpotlight);
                    }
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#141417] via-[#141417]/35 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141417]/80 via-transparent to-transparent lg:hidden" />
              </div>
            </div>
          </div>
        )}

        {/* Continue Playing & Favorites Shelf */}
        {!searchQuery && (recentIds.length > 0 || favoriteIds.length > 0) && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShelfTab('recent')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    shelfTab === 'recent' ? 'bg-white text-black' : 'bg-[#18181b] text-zinc-400 hover:text-white'
                  }`}
                >
                  <Clock size={13} /> Continue Playing ({recentIds.length})
                </button>
                <button
                  onClick={() => setShelfTab('favorites')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    shelfTab === 'favorites' ? 'bg-amber-400 text-black' : 'bg-[#18181b] text-zinc-400 hover:text-white'
                  }`}
                >
                  <Star size={13} /> Favorites ({favoriteIds.length})
                </button>
              </div>
              {shelfTab === 'recent' && recentIds.length > 0 && (
                <button
                  onClick={clearRecent}
                  className="text-[11px] text-zinc-500 hover:text-red-400 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Trash2 size={12} /> Clear Recent
                </button>
              )}
            </div>

            {shelfItems.length > 0 ? (
              <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1">
                {shelfItems.map((item) => {
                  const isFav = favoriteIds.includes(item.id);
                  return (
                    <div
                      key={`shelf-${item.id}`}
                      onClick={() => handleLaunch(item)}
                      className="w-56 shrink-0 rounded-xl bg-[#161619] border border-white/10 hover:border-white/25 overflow-hidden cursor-pointer group transition-all"
                    >
                      <div className="relative aspect-video bg-zinc-900 overflow-hidden">
                        <img
                          src={getDisplayImage(item, fanmadeSvg)}
                          alt={item.title}
                          onError={(e) => {
                            e.currentTarget.src = getFanmadeSvgImage(item);
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <button
                          onClick={(e) => toggleFavorite(e, item.id)}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 hover:bg-black text-white cursor-pointer"
                          title="Toggle favorite"
                        >
                          <Star size={12} className={isFav ? 'text-amber-400 fill-amber-400' : 'text-zinc-300'} />
                        </button>
                        <div className="absolute bottom-2 right-2 px-2.5 py-1 rounded-full bg-white text-black text-[11px] font-bold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shadow">
                          <Play size={10} fill="currentColor" /> Play
                        </div>
                      </div>
                      <div className="px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{item.title}</div>
                          <div className="text-[10px] text-zinc-400 truncate">{item.category || item.type}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-zinc-500 py-3 px-4 rounded-xl bg-[#141417] border border-white/[0.06]">
                {shelfTab === 'favorites'
                  ? 'Star any game or app card to save it to your Favorites shelf.'
                  : 'Launch a game or app to see it in Continue Playing.'}
              </div>
            )}
          </section>
        )}

        {/* Catalog Grid Header */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
              {contentType === 'game' ? (
                <>
                  <span>{selectedGenre === 'All' ? 'All Games' : `${selectedGenre} Games`}</span>
                  <span className="text-xs font-semibold text-zinc-500">({filteredItems.length})</span>
                </>
              ) : (
                <>
                  <span>Desktop &amp; Web Apps</span>
                  <span className="text-xs font-semibold text-zinc-500">({filteredItems.length})</span>
                </>
              )}
            </h2>
          </div>

          {filteredItems.length === 0 ? (
            <div className="py-16 text-center rounded-2xl bg-[#141417] border border-white/[0.06]">
              <p className="text-sm text-zinc-400">No matches found for your current filter.</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedGenre('All');
                }}
                className="mt-3 px-4 py-2 rounded-xl bg-white text-black text-xs font-bold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredItems.map((item) => {
                const isNew = Boolean(item.isNew);
                const isFav = favoriteIds.includes(item.id);
                const isLiked = likedIds.includes(item.id);
                const isInstalled = installedApps.includes(item.id);
                const isHovered = hoveredCardId === item.id;
                const showTrailer = trailerCardId === item.id && Boolean(item.youtubeTrailerId);
                const isExpanded = Boolean(expandedCards[item.id]);
                const onlineFriends = playingCounts[item.title] || 0;
                const plays = playCounts[item.id] || 0;
                const likes = (likeCounts[item.id] || 0) + (isLiked && !likeCounts[item.id] ? 1 : 0);

                return (
                  <div
                    key={item.id}
                    onMouseEnter={() => handleCardMouseEnter(item)}
                    onMouseLeave={() => handleCardMouseLeave(item.id)}
                    onClick={() => handleLaunch(item)}
                    className={`group rounded-2xl bg-[#161619] overflow-hidden cursor-pointer transition-all duration-200 flex flex-col border ${
                      isNew
                        ? 'border-amber-400/50 shadow-[0_0_24px_rgba(251,191,36,0.12)] hover:border-amber-300'
                        : 'border-white/[0.08] hover:border-white/25 hover:shadow-xl'
                    }`}
                  >
                    {/* 16:9 Media Frame */}
                    <div className="relative aspect-video bg-zinc-900 overflow-hidden">
                      <img
                        src={getDisplayImage(item, fanmadeSvg)}
                        alt={item.title}
                        loading="lazy"
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (!img.dataset.fallbackTried && item.youtubeTrailerId) {
                            img.dataset.fallbackTried = '1';
                            img.src = `https://i.ytimg.com/vi/${item.youtubeTrailerId}/hqdefault.jpg`;
                          } else {
                            img.src = getFanmadeSvgImage(item);
                          }
                        }}
                        className={`w-full h-full object-cover transition-transform duration-500 ${
                          isHovered && !showTrailer ? 'scale-105' : ''
                        }`}
                      />

                      {/* Hover YouTube Muted Trailer Preview */}
                      {showTrailer && item.youtubeTrailerId && (
                        <div className="absolute inset-0 bg-black z-10 pointer-events-none">
                          <iframe
                            src={`https://www.youtube.com/embed/${item.youtubeTrailerId}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&loop=1&playlist=${item.youtubeTrailerId}`}
                            title={`${item.title} preview`}
                            className="w-full h-full border-0 scale-110"
                            allow="autoplay; encrypted-media"
                          />
                          <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] font-semibold text-zinc-200">
                            Trailer Preview · Muted
                          </div>
                        </div>
                      )}

                      {/* Subtle Gradient Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 pointer-events-none z-10" />

                      {/* Top-Left Badges */}
                      <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5">
                        {isNew && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-black shadow-md">
                            <Sparkles size={10} /> New!!
                          </span>
                        )}
                        {item.badge && !isNew && (
                          <span className="px-2 py-0.5 rounded-full bg-black/75 border border-white/15 text-white text-[10px] font-bold">
                            {item.badge}
                          </span>
                        )}
                      </div>

                      {/* Top-Right Hover Actions */}
                      <div
                        className={`absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5 transition-opacity duration-200 ${
                          isHovered || isFav || isLiked ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <button
                          onClick={(e) => toggleFavorite(e, item.id)}
                          className="p-1.5 rounded-full bg-black/70 hover:bg-black border border-white/15 text-white cursor-pointer"
                          title="Favorite"
                        >
                          <Star size={13} className={isFav ? 'text-amber-400 fill-amber-400' : 'text-zinc-200'} />
                        </button>
                        <button
                          onClick={(e) => toggleLike(e, item.id)}
                          className="p-1.5 rounded-full bg-black/70 hover:bg-black border border-white/15 text-white cursor-pointer"
                          title="Like"
                        >
                          <Heart size={13} className={isLiked ? 'text-rose-500 fill-rose-500' : 'text-zinc-200'} />
                        </button>
                        <button
                          onClick={(e) => handleCopyShare(e, item)}
                          className="p-1.5 rounded-full bg-black/70 hover:bg-black border border-white/15 text-white cursor-pointer"
                          title="Copy Share Link"
                        >
                          {copiedId === item.id ? (
                            <Check size={13} className="text-emerald-400" />
                          ) : (
                            <Share2 size={13} className="text-zinc-200" />
                          )}
                        </button>
                      </div>

                      {/* Bottom-Right Play + Pin */}
                      <div className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onInstall(item.id);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer flex items-center gap-1 ${
                            isInstalled
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                              : 'bg-black/75 border-white/20 text-zinc-200 hover:bg-white/20 opacity-0 group-hover:opacity-100'
                          }`}
                          title={isInstalled ? 'Pinned on Desktop' : 'Pin to Windows Desktop'}
                        >
                          <Pin size={10} />
                          <span>{isInstalled ? 'Pinned' : 'Pin'}</span>
                        </button>
                        <span className="px-3 py-1 rounded-full bg-white text-black text-[11px] font-extrabold flex items-center gap-1 shadow-lg opacity-90 group-hover:opacity-100 transition-opacity">
                          <Play size={11} fill="currentColor" /> Play
                        </span>
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-white leading-snug truncate">
                            {item.title}
                          </h3>
                        </div>
                        <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                          {item.creator || 'Community'} · {item.category || (item.type === 'app' ? 'App' : 'Game')}
                        </p>
                      </div>

                      {/* Stats & Expand Details */}
                      <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1 border-t border-white/[0.06]">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1" title="Plays">
                            <Eye size={12} className="text-zinc-500" /> {plays}
                          </span>
                          <span className="flex items-center gap-1" title="Likes">
                            <Heart size={12} className={isLiked ? 'text-rose-400' : 'text-zinc-500'} /> {likes}
                          </span>
                          {onlineFriends > 0 && (
                            <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                              <Users size={12} /> {onlineFriends} playing
                            </span>
                          )}
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setExpandedCards((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                          }}
                          className="text-[11px] font-semibold text-zinc-400 hover:text-white flex items-center gap-0.5 cursor-pointer"
                        >
                          {isExpanded ? 'Show less' : 'Show more'}
                          {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                      </div>

                      {/* Expanded Details Drawer */}
                      <AnimatePresence initial={false}>
                        {(isExpanded || isHovered) && item.description && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.16 }}
                            className="overflow-hidden"
                          >
                            <p className={`text-xs text-zinc-300 leading-relaxed pt-1 ${isExpanded ? '' : 'line-clamp-2'}`}>
                              {item.description}
                            </p>
                            {item.tags && item.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {item.tags.slice(0, 4).map((tag) => (
                                  <span
                                    key={tag}
                                    className="px-2 py-0.5 rounded-md bg-[#18181b] border border-white/[0.08] text-[10px] text-zinc-400"
                                  >
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Editorial Bottom Section: What are the most similar genres? */}
        {contentType === 'game' && (
          <section className="pt-4 border-t border-white/[0.07] space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-white">What are the most similar genres?</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Pick a playstyle below to jump straight into matching games.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {SIMILAR_GENRES_CARDS.map((card) => (
                <button
                  key={card.title}
                  onClick={() => {
                    setContentType('game');
                    setSelectedGenre(card.genres[0]);
                  }}
                  className={`p-4 rounded-2xl bg-gradient-to-br ${card.gradient} border ${card.border} text-left hover:scale-[1.01] transition-transform cursor-pointer`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-bold text-white">{card.title}</span>
                    <ChevronRight size={15} className="text-white/70" />
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">{card.desc}</p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* DMCA Footer Strip */}
        <footer className="pt-4 pb-8 border-t border-white/[0.07] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>
            The Playground · Windows 11 Unblocked Catalog ({ALL_GAMES.length} Games &amp; Apps)
          </span>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('open-dmca'))}
            className="flex items-center gap-1.5 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <Shield size={13} /> View DMCA &amp; Copyright Policy
          </button>
        </footer>
      </div>

      {/* ====================================================== */}
      {/* MYSTERY PICK ROULETTE MODAL                            */}
      {/* ====================================================== */}
      <AnimatePresence>
        {rouletteOpen && (
          <div className="fixed inset-0 z-[850] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="w-full max-w-2xl bg-[#141417] border border-white/10 rounded-2xl shadow-2xl p-6 space-y-5 text-white"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Dices size={20} className="text-amber-400" />
                  <h3 className="text-lg font-extrabold">Mystery Pick Roulette</h3>
                </div>
                <button
                  onClick={() => setRouletteOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Slot Track */}
              <div className="relative h-40 rounded-xl bg-[#0f0f10] border border-white/10 overflow-hidden flex items-center">
                {/* Center Amber Frame */}
                <div className="absolute left-1/2 -translate-x-1/2 top-2 bottom-2 w-[184px] border-2 border-amber-400 rounded-xl pointer-events-none z-20 shadow-[0_0_24px_rgba(251,191,36,0.35)]" />
                <div
                  className="flex items-center gap-3 pl-[calc(50%-90px)]"
                  style={{
                    transform: `translateX(-${rouletteOffset}px)`,
                    transition: rouletteSpinning ? 'transform 2.55s cubic-bezier(0.12, 0.85, 0.18, 1)' : 'none',
                  }}
                >
                  {rouletteStrip.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      className="w-[180px] shrink-0 rounded-xl bg-[#161619] border border-white/10 overflow-hidden"
                    >
                      <img
                        src={getDisplayImage(item, fanmadeSvg)}
                        alt={item.title}
                        className="w-full h-24 object-cover"
                      />
                      <div className="px-2.5 py-1.5 text-[11px] font-bold truncate text-white">
                        {item.title}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs text-zinc-400">
                  {rouletteSpinning
                    ? 'Rolling the wheel...'
                    : rouletteWinner
                    ? `Winner: ${rouletteWinner.title}`
                    : 'Ready to spin'}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={launchRoulette}
                    disabled={rouletteSpinning}
                    className="px-4 py-2 rounded-xl bg-[#18181b] hover:bg-zinc-800 border border-white/15 text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    Spin Again
                  </button>
                  {rouletteWinner && (
                    <button
                      onClick={() => {
                        const win = rouletteWinner;
                        setRouletteOpen(false);
                        handleLaunch(win);
                      }}
                      className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-black flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play size={13} fill="currentColor" /> Play Now
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ====================================================== */}
      {/* SUGGEST GAME OR APP MODAL                              */}
      {/* ====================================================== */}
      <AnimatePresence>
        {suggestOpen && (
          <div className="fixed inset-0 z-[850] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="w-full max-w-md bg-[#141417] border border-white/10 rounded-2xl shadow-2xl p-6 text-white space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lightbulb size={18} className="text-yellow-400" />
                  <h3 className="text-base font-extrabold">Suggest a Game or App</h3>
                </div>
                <button
                  onClick={() => setSuggestOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X size={17} />
                </button>
              </div>

              {suggestSuccess ? (
                <div className="py-8 text-center space-y-2">
                  <Check size={32} className="text-emerald-400 mx-auto" />
                  <p className="text-sm font-bold">Suggestion Sent!</p>
                  <p className="text-xs text-zinc-400">Thanks for helping grow The Playground.</p>
                </div>
              ) : (
                <form onSubmit={handleSuggestSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSuggestType('game')}
                      className={`py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        suggestType === 'game'
                          ? 'bg-white text-black border-white'
                          : 'bg-[#18181b] text-zinc-400 border-white/10'
                      }`}
                    >
                      Game
                    </button>
                    <button
                      type="button"
                      onClick={() => setSuggestType('app')}
                      className={`py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        suggestType === 'app'
                          ? 'bg-white text-black border-white'
                          : 'bg-[#18181b] text-zinc-400 border-white/10'
                      }`}
                    >
                      App
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      required
                      value={suggestName}
                      onChange={(e) => setSuggestName(e.target.value)}
                      placeholder={suggestType === 'game' ? 'e.g. Ultrakill Web' : 'e.g. Spotify Lite'}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#18181b] border border-white/10 text-xs text-white placeholder-zinc-500 outline-none focus:border-amber-400/60"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1">
                      Why should we add it? / URL
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={suggestDesc}
                      onChange={(e) => setSuggestDesc(e.target.value)}
                      placeholder="Short description or link..."
                      className="w-full px-3.5 py-2 rounded-xl bg-[#18181b] border border-white/10 text-xs text-white placeholder-zinc-500 outline-none focus:border-amber-400/60 resize-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSuggestOpen(false)}
                      className="px-4 py-2 rounded-xl bg-[#18181b] text-xs font-semibold text-zinc-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={suggestSubmitting}
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      {suggestSubmitting && <Loader2 size={13} className="animate-spin" />}
                      Submit
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
export default WinStore;
