import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  X, Minus, RotateCw, Maximize2, Minimize2, Sun, Share2, Check,
  Heart, Star, Volume2, VolumeX, Search, Play, Eye, Gamepad2, Pin, ExternalLink
} from 'lucide-react';
import { GameItem, getDisplayImage, getFanmadeSvgImage } from '../games';
import { UserProfile } from '../types';
import { db } from '../firebase';
import { doc, onSnapshot, setDoc, increment } from 'firebase/firestore';
import { CustomChromeBrowser } from './CustomChromeBrowser';
import { Classroom } from './Classroom';
import { LocalShare } from './LocalShare';

const FAVORITES_STORAGE_KEY = 'ct_favorite_games_v1';
const LIKES_STORAGE_KEY = 'ct_liked_games_v1';

interface GameTheaterModalProps {
  game: GameItem;
  allGames: GameItem[];
  installedApps: string[];
  userProfile?: UserProfile | null;
  isLowQuality?: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onSwitchGame: (game: GameItem) => void;
  onInstall: (id: string) => void;
  onOpenGuide?: () => void;
}

export function GameTheaterModal({
  game,
  allGames,
  installedApps,
  userProfile,
  isLowQuality = false,
  onClose,
  onMinimize,
  onSwitchGame,
  onInstall,
  onOpenGuide,
}: GameTheaterModalProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [reloadNonce, setReloadNonce] = useState(0);
  const [ambientGlow, setAmbientGlow] = useState(() => !isLowQuality);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [volume, setVolume] = useState<number>(() => {
    const saved = Number(localStorage.getItem('playground_volume') ?? '100');
    return Number.isFinite(saved) ? Math.min(100, Math.max(0, saved)) : 100;
  });
  const [isMuted, setIsMuted] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [proxyBannerDismissed, setProxyBannerDismissed] = useState(false);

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
  const [stats, setStats] = useState<{ plays: number; likes: number }>({ plays: 0, likes: 0 });

  const fanmadeSvg = isLowQuality || localStorage.getItem('fanmade_svg_images') === 'true';
  const antiDeledao = localStorage.getItem('anti_deledao') === 'true';

  // Resolve URL
  const resolvedUrl = useMemo(() => {
    if (!game.file) return '';
    if (game.file.startsWith('http://') || game.file.startsWith('https://')) {
      return game.file;
    }
    const base = ((import.meta as any).env?.BASE_URL || '/').replace(/\/$/, '');
    const clean = game.file.replace(/^\//, '');
    return `${base}/${clean}`;
  }, [game.file]);

  const isProxiedUrl =
    resolvedUrl.includes('/service/') ||
    resolvedUrl.includes('error404.n43.pw') ||
    resolvedUrl.includes('scramjet') ||
    resolvedUrl.includes('?q=');

  const isBuiltinComponent =
    game.id === 'Chrome' ||
    game.id === 'app-classroom' ||
    game.id === 'app-local-share' ||
    game.file === 'internal://chrome';

  // Reset proxy dismissal & scroll top on game switch
  useEffect(() => {
    setProxyBannerDismissed(false);
    setReloadNonce(0);
  }, [game.id]);

  // Listen to stats for current game
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'game_data', 'playground_stats'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() || {};
          setStats({
            plays: data.plays?.[game.id] || 0,
            likes: data.likes?.[game.id] || 0,
          });
        }
      },
      () => {}
    );
    return () => unsub();
  }, [game.id]);

  // Fullscreen change listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Track CentralMusic open state for background notifications/miniplayer coordination
  useEffect(() => {
    const isMusic = game.id === 'CentralMusic' || game.id === 'app-win-music';
    if (isMusic) {
      localStorage.setItem('aura_in_music_app', 'true');
      return () => {
        localStorage.removeItem('aura_in_music_app');
      };
    }
  }, [game.id]);

  // Focus iframe + prevent Arrow/Space page scrolling + apply volume
  const applyIframeVolume = (volPct: number, muted: boolean) => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    const effective = muted ? 0 : volPct / 100;
    try {
      iframe.contentWindow?.postMessage(
        { type: 'CENTRALTOK_VOLUME', volume: effective, muted },
        '*'
      );
    } catch {}
    try {
      const iDoc = iframe.contentDocument;
      if (iDoc) {
        iDoc.querySelectorAll('audio, video').forEach((el) => {
          const mediaEl = el as HTMLMediaElement;
          mediaEl.volume = effective;
          mediaEl.muted = muted;
        });
      }
    } catch {}
  };

  useEffect(() => {
    applyIframeVolume(volume, isMuted);
    localStorage.setItem('playground_volume', String(volume));
  }, [volume, isMuted]);

  const focusGameIframe = () => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      iframe.focus();
      iframe.contentWindow?.focus();
    } catch {}
  };

  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement === iframeRef.current) {
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
          e.preventDefault();
        }
      }
    };
    window.addEventListener('keydown', onWindowKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', onWindowKeyDown);
  }, []);

  const handleIframeLoad = () => {
    focusGameIframe();
    applyIframeVolume(volume, isMuted);
    try {
      const iDoc = iframeRef.current?.contentDocument;
      if (iDoc && iDoc.body) {
        const obs = new MutationObserver(() => {
          const canvas = iDoc.querySelector('canvas');
          if (canvas && !canvas.hasAttribute('tabindex')) {
            canvas.setAttribute('tabindex', '0');
          }
          applyIframeVolume(volume, isMuted);
        });
        obs.observe(iDoc.body, { childList: true, subtree: true });
      }
    } catch {}
  };

  const toggleFullscreen = () => {
    const target = stageRef.current;
    if (!target) return;
    if (!document.fullscreenElement) {
      target.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const toggleFavorite = () => {
    const next = favoriteIds.includes(game.id)
      ? favoriteIds.filter((f) => f !== game.id)
      : [game.id, ...favoriteIds];
    setFavoriteIds(next);
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('playground-storage-sync'));
  };

  const toggleLike = () => {
    const alreadyLiked = likedIds.includes(game.id);
    const next = alreadyLiked
      ? likedIds.filter((l) => l !== game.id)
      : [...likedIds, game.id];
    setLikedIds(next);
    localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('playground-storage-sync'));

    setDoc(
      doc(db, 'game_data', 'playground_stats'),
      { likes: { [game.id]: increment(alreadyLiked ? -1 : 1) } },
      { merge: true }
    ).catch(() => {});
  };

  const handleShare = () => {
    const url = `${window.location.origin}${window.location.pathname}?play=${encodeURIComponent(game.id)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 1800);
  };

  const handleOpenAboutBlank = () => {
    const win = window.open('about:blank', '_blank');
    if (win) {
      win.document.title = 'Home - Classroom';
      win.document.body.style.margin = '0';
      win.document.body.style.height = '100vh';
      const f = win.document.createElement('iframe');
      f.style.width = '100%';
      f.style.height = '100%';
      f.style.border = 'none';
      f.src = resolvedUrl;
      win.document.body.appendChild(f);
    }
  };

  const sidebarGames = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    return allGames
      .filter((g) => g.id !== game.id)
      .filter((g) => !q || g.title.toLowerCase().includes(q) || (g.category || '').toLowerCase().includes(q))
      .slice(0, 28);
  }, [allGames, game.id, sidebarQuery]);

  const isFav = favoriteIds.includes(game.id);
  const isLiked = likedIds.includes(game.id);
  const isPinned = installedApps.includes(game.id);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[320] bg-[#0f0f10] text-zinc-100 flex flex-col overflow-hidden"
    >
      {/* Compact Top Theater Bar */}
      <div className="h-14 shrink-0 bg-[#141417]/95 border-b border-white/[0.08] px-4 flex items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-[#18181b] hover:bg-red-600/20 hover:text-red-300 border border-white/10 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            title="Close & Return to Desktop"
          >
            <X size={14} />
            <span className="hidden sm:inline">Close</span>
          </button>
          <button
            onClick={onMinimize}
            className="px-3 py-1.5 rounded-xl bg-[#18181b] hover:bg-white/10 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            title="Minimize to Taskbar"
          >
            <Minus size={14} />
            <span className="hidden sm:inline">Minimize</span>
          </button>

          <div className="h-5 w-px bg-white/10 mx-1 hidden sm:block" />

          <img
            src={getDisplayImage(game, fanmadeSvg)}
            alt={game.title}
            className="w-8 h-8 rounded-lg object-cover border border-white/15 shrink-0 hidden sm:block"
          />
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-white truncate">{game.title}</div>
            <div className="text-[11px] text-zinc-400 truncate">
              {game.creator || 'Playground'} · {game.category || (game.type === 'app' ? 'App' : 'Game')}
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {!isLowQuality && (
            <button
              onClick={() => setAmbientGlow((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                ambientGlow
                  ? 'bg-amber-400/20 border-amber-400/40 text-amber-300'
                  : 'bg-[#18181b] border-white/10 text-zinc-400 hover:text-white'
              }`}
              title="Toggle Ambient Glow"
            >
              <Sun size={14} />
              <span className="hidden md:inline">Ambient</span>
            </button>
          )}

          {antiDeledao && !isBuiltinComponent && (
            <button
              onClick={handleOpenAboutBlank}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Open cloaked in about:blank"
            >
              <ExternalLink size={14} />
              <span className="hidden md:inline">Cloak Tab</span>
            </button>
          )}

          <button
            onClick={handleShare}
            className="px-2.5 py-1.5 rounded-xl bg-[#18181b] hover:bg-zinc-800 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Copy direct play link"
          >
            {copiedShare ? <Check size={14} className="text-emerald-400" /> : <Share2 size={14} />}
            <span className="hidden md:inline">{copiedShare ? 'Copied!' : 'Share'}</span>
          </button>

          {!isBuiltinComponent && (
            <button
              onClick={() => setReloadNonce((n) => n + 1)}
              className="p-2 rounded-xl bg-[#18181b] hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
              title="Reload"
            >
              <RotateCw size={14} />
            </button>
          )}

          {onOpenGuide && (
            <button
              onClick={onOpenGuide}
              className="px-2.5 py-1.5 rounded-xl bg-[#0078D4]/25 hover:bg-[#0078D4]/40 border border-[#0078D4]/50 text-sky-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Open Quick Guide"
            >
              <Gamepad2 size={14} />
              <span className="hidden sm:inline">Guide</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Theater Scroll Container */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="max-w-[1600px] mx-auto p-4 lg:p-6 grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left / Main Stage */}
          <div className="xl:col-span-9 flex flex-col gap-4">
            <div ref={stageRef} className="relative rounded-2xl bg-black border border-white/10 overflow-hidden shadow-2xl">
              {/* Ambient Glow Backdrop */}
              {ambientGlow && !isLowQuality && !isFullscreen && (
                <div
                  className="pointer-events-none absolute -inset-10 opacity-35 blur-[80px] -z-10"
                  style={{
                    backgroundImage: `url('${getDisplayImage(game, false)}')`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                />
              )}

              {/* Frosted Red Glass Fullscreen Exit Button */}
              {isFullscreen && (
                <button
                  onClick={toggleFullscreen}
                  className="glass-exit-btn fixed top-4 right-4 z-[999] px-4 py-2 rounded-full text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                >
                  <Minimize2 size={14} /> Exit Fullscreen
                </button>
              )}

              {/* Stage Viewport */}
              <div
                onClick={focusGameIframe}
                className={`relative w-full bg-black ${
                  isFullscreen ? 'h-[calc(100vh-52px)]' : 'aspect-video min-h-[420px] max-h-[72vh]'
                }`}
              >
                {game.id === 'Chrome' || game.file === 'internal://chrome' ? (
                  <div className="w-full h-full overflow-hidden">
                    <CustomChromeBrowser onBackToDefault={onClose} />
                  </div>
                ) : game.id === 'app-classroom' ? (
                  <div className="w-full h-full overflow-hidden">
                    <Classroom />
                  </div>
                ) : game.id === 'app-local-share' ? (
                  <div className="w-full h-full overflow-auto bg-zinc-950 p-4">
                    <LocalShare profile={userProfile} />
                  </div>
                ) : (
                  <>
                    <iframe
                      key={`${game.id}-${reloadNonce}`}
                      ref={iframeRef}
                      src={resolvedUrl}
                      title={game.title}
                      onLoad={handleIframeLoad}
                      allow="autoplay; fullscreen; gamepad; microphone; camera; clipboard-read; clipboard-write"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                    {isProxiedUrl && !proxyBannerDismissed && (
                      <div className="absolute bottom-3 left-3 right-3 bg-zinc-900/95 border border-white/15 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                        <span className="text-zinc-300">
                          External proxy view loaded. If blocked by the site, open it in a new tab.
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={handleOpenAboutBlank}
                            className="px-3 py-1 rounded-lg bg-[#0078D4] text-white font-semibold cursor-pointer"
                          >
                            Open Cloak
                          </button>
                          <button
                            onClick={() => setProxyBannerDismissed(true)}
                            className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Bottom Player Bar */}
              <div className="h-[52px] bg-[#141417] border-t border-white/10 px-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleLike}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isLiked
                        ? 'bg-rose-500/20 border-rose-500/40 text-rose-300'
                        : 'bg-[#18181b] border-white/10 text-zinc-300 hover:text-white'
                    }`}
                  >
                    <Heart size={13} className={isLiked ? 'fill-rose-400 text-rose-400' : ''} />
                    <span>{stats.likes + (isLiked && !stats.likes ? 1 : 0)}</span>
                  </button>

                  <button
                    onClick={toggleFavorite}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isFav
                        ? 'bg-amber-400/20 border-amber-400/40 text-amber-300'
                        : 'bg-[#18181b] border-white/10 text-zinc-300 hover:text-white'
                    }`}
                  >
                    <Star size={13} className={isFav ? 'fill-amber-400 text-amber-400' : ''} />
                    <span className="hidden sm:inline">{isFav ? 'Favorited' : 'Favorite'}</span>
                  </button>

                  <button
                    onClick={() => onInstall(game.id)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isPinned
                        ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                        : 'bg-[#18181b] border-white/10 text-zinc-300 hover:text-white'
                    }`}
                  >
                    <Pin size={13} />
                    <span className="hidden sm:inline">{isPinned ? 'Pinned to Desktop' : 'Pin to Desktop'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  {/* Volume Slider */}
                  <div className="flex items-center gap-2 bg-[#18181b] border border-white/10 px-2.5 py-1 rounded-xl">
                    <button
                      onClick={() => setIsMuted((m) => !m)}
                      className="text-zinc-300 hover:text-white cursor-pointer"
                      title={isMuted ? 'Unmute' : 'Mute'}
                    >
                      {isMuted || volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setVolume(val);
                        if (val > 0 && isMuted) setIsMuted(false);
                      }}
                      className="w-20 sm:w-24 accent-amber-400 cursor-pointer h-1"
                    />
                    <span className="text-[11px] font-mono text-zinc-400 w-8 text-right">
                      {isMuted ? '0%' : `${volume}%`}
                    </span>
                  </div>

                  {/* Fullscreen Toggle */}
                  <button
                    onClick={toggleFullscreen}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                    <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Description Card Below Player */}
            <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-white">{game.title}</h2>
                  <p className="text-xs text-zinc-400">
                    Creator: <span className="text-zinc-200 font-semibold">{game.creator || 'Community'}</span> ·{' '}
                    Category: <span className="text-zinc-200 font-semibold">{game.category || game.type}</span>
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs text-zinc-400">
                  <span className="flex items-center gap-1 bg-[#18181b] px-2.5 py-1 rounded-lg border border-white/10">
                    <Eye size={13} className="text-zinc-500" /> {stats.plays} plays
                  </span>
                  <span className="flex items-center gap-1 bg-[#18181b] px-2.5 py-1 rounded-lg border border-white/10">
                    <Heart size={13} className="text-rose-400" /> {stats.likes} likes
                  </span>
                </div>
              </div>

              {game.description && (
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {game.description}
                </p>
              )}

              {game.tags && game.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {game.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-lg bg-[#18181b] border border-white/[0.08] text-[11px] text-zinc-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar: More Games */}
          <aside className="xl:col-span-3 flex flex-col gap-3">
            <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-3.5 flex flex-col gap-3 xl:max-h-[calc(100vh-110px)]">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">More Games &amp; Apps</h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[10px] font-bold">
                  Playing
                </span>
              </div>

              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={sidebarQuery}
                  onChange={(e) => setSidebarQuery(e.target.value)}
                  placeholder="Switch game..."
                  className="w-full bg-[#18181b] border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-amber-400/50"
                />
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2.5 pr-1">
                {sidebarGames.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => onSwitchGame(item)}
                    className="w-full rounded-xl bg-[#161619] hover:bg-[#1e1e23] border border-white/[0.07] hover:border-white/20 overflow-hidden text-left transition-all group cursor-pointer flex items-center gap-2.5 p-2"
                  >
                    <div className="relative w-24 aspect-video rounded-lg overflow-hidden bg-zinc-900 shrink-0">
                      <img
                        src={getDisplayImage(item, fanmadeSvg)}
                        alt={item.title}
                        onError={(e) => {
                          e.currentTarget.src = getFanmadeSvgImage(item);
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Play size={14} className="text-white" fill="currentColor" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">{item.title}</div>
                      <div className="text-[10px] text-zinc-400 truncate">
                        {item.category || (item.type === 'app' ? 'App' : 'Game')}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </motion.div>
  );
}
export default GameTheaterModal;
