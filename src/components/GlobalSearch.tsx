import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search, X, Gamepad2, AppWindow, Settings, Store, User, Users,
  MessageSquare, Bell, Activity, GraduationCap, Share2, Play, ArrowRight
} from 'lucide-react';
import { ALL_GAMES, GameItem, getDisplayImage } from '../games';

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: string) => void;
  onPlayGame: (game: GameItem) => void;
}

const SYSTEM_DESTINATIONS = [
  { id: 'store', title: 'Microsoft Store (The Playground)', subtitle: 'Browse games, apps, trailers & spotlights', icon: Store, color: 'text-blue-400 bg-blue-500/15' },
  { id: 'settings', title: 'Settings', subtitle: 'System, personalization, privacy & cloaking', icon: Settings, color: 'text-zinc-300 bg-zinc-500/20' },
  { id: 'friends', title: 'Friends & Chat', subtitle: 'Message friends, clubs & LFG lobbies', icon: MessageSquare, color: 'text-purple-400 bg-purple-500/15' },
  { id: 'party', title: 'Voice Lounge', subtitle: 'Create or join a voice party', icon: Users, color: 'text-emerald-400 bg-emerald-500/15' },
  { id: 'activity', title: 'Friend Activity', subtitle: 'Live friend game sessions and trophies', icon: Activity, color: 'text-orange-400 bg-orange-500/15' },
  { id: 'notifications', title: 'Notifications', subtitle: 'Friend requests and system alerts', icon: Bell, color: 'text-sky-400 bg-sky-500/15' },
  { id: 'profile', title: 'Profile', subtitle: 'Edit your gamertag and online status', icon: User, color: 'text-pink-400 bg-pink-500/15' },
  { id: 'classroom', title: 'Google Classroom Cloak', subtitle: 'HTML/CSS/JS workspace disguise', icon: GraduationCap, color: 'text-green-400 bg-green-500/15' },
  { id: 'local-share', title: 'Quick Share', subtitle: 'Peer-to-peer file sharing', icon: Share2, color: 'text-indigo-400 bg-indigo-500/15' },
];

export const GlobalSearch: React.FC<GlobalSearchProps> = ({ isOpen, onClose, onNavigate, onPlayGame }) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const isLowPreset = localStorage.getItem('performance_preset') === 'low' || localStorage.getItem('fanmade_svg_images') === 'true';

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const trimmed = query.trim().toLowerCase();

  const matchingApps = useMemo(() => {
    if (!trimmed) return SYSTEM_DESTINATIONS.slice(0, 5);
    return SYSTEM_DESTINATIONS.filter(
      (s) => s.title.toLowerCase().includes(trimmed) || s.subtitle.toLowerCase().includes(trimmed)
    );
  }, [trimmed]);

  const matchingCatalog = useMemo(() => {
    if (!trimmed) return ALL_GAMES.filter((g) => g.isNew).slice(0, 6);
    return ALL_GAMES.filter((g) => {
      const haystack = `${g.title} ${g.category || ''} ${g.creator || ''} ${(g.tags || []).join(' ')}`.toLowerCase();
      return haystack.includes(trimmed);
    }).slice(0, 12);
  }, [trimmed]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[500] bg-black/55 backdrop-blur-sm flex items-start justify-center pt-16 px-4 pb-20"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', damping: 28, stiffness: 360 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl win11-mica rounded-2xl shadow-[0_30px_80px_rgba(0,0,0,0.75)] overflow-hidden text-white flex flex-col max-h-[78vh]"
          >
            {/* Search Bar */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10 bg-black/25">
              <Search size={18} className="text-[#38bdf8] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type to search games, apps, genres, or Windows settings..."
                className="flex-1 bg-transparent text-sm text-white placeholder-zinc-400 outline-none"
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="text-xs text-zinc-400 hover:text-white px-2 py-1 rounded-md hover:bg-white/10 cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Results */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-5">
              {matchingApps.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 px-2 mb-2">
                    {trimmed ? 'System Apps' : 'Quick Access'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {matchingApps.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            onClose();
                            onNavigate(item.id);
                          }}
                          className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.06] text-left transition-all cursor-pointer group"
                        >
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>
                            <Icon size={17} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-white truncate">{item.title}</div>
                            <div className="text-[11px] text-zinc-400 truncate">{item.subtitle}</div>
                          </div>
                          <ArrowRight size={14} className="text-zinc-500 group-hover:text-white transition-colors shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between px-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    {trimmed ? `Games & Apps (${matchingCatalog.length})` : 'New Spotlight Drops'}
                  </span>
                  <button
                    onClick={() => {
                      onClose();
                      onNavigate('store');
                    }}
                    className="text-[11px] font-semibold text-[#38bdf8] hover:underline cursor-pointer"
                  >
                    Open Playground
                  </button>
                </div>

                {matchingCatalog.length === 0 ? (
                  <div className="py-10 text-center text-sm text-zinc-500">
                    No games or apps matched "{query}".
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {matchingCatalog.map((game) => (
                      <button
                        key={game.id}
                        onClick={() => {
                          onClose();
                          onPlayGame(game);
                        }}
                        className="flex items-center gap-3 p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.07] text-left transition-all group cursor-pointer"
                      >
                        <img
                          src={getDisplayImage(game, isLowPreset)}
                          alt={game.title}
                          className="w-16 h-10 rounded-lg object-cover bg-zinc-900 shrink-0 border border-white/10"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-white truncate">{game.title}</span>
                            {game.type === 'app' ? (
                              <AppWindow size={11} className="text-sky-400 shrink-0" />
                            ) : (
                              <Gamepad2 size={11} className="text-emerald-400 shrink-0" />
                            )}
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate">
                            {game.category || (game.type === 'app' ? 'App' : 'Game')}
                            {game.creator ? ` · ${game.creator}` : ''}
                          </div>
                        </div>
                        <div className="w-7 h-7 rounded-full bg-white text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          <Play size={12} fill="currentColor" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
