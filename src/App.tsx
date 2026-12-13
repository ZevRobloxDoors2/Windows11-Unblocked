import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence } from 'motion/react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  doc, onSnapshot, setDoc, updateDoc, addDoc, collection,
  query, where, serverTimestamp, arrayUnion
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { ALL_GAMES, GameItem } from './games';
import { UserProfile } from './types';

import { Desktop } from './components/Desktop';
import { Window } from './components/Window';
import { AuthFlow } from './components/AuthFlow';
import { WinStore } from './components/WinStore';
import { GameTheaterModal } from './components/GameTheaterModal';
import { Settings } from './components/Settings';
import { Profile } from './components/Profile';
import { Friends } from './components/Friends';
import { Chat } from './components/Chat';
import { Party } from './components/Party';
import { Notifications } from './components/Notifications';
import { ActivityFeed } from './components/ActivityFeed';
import { Classroom } from './components/Classroom';
import { LocalShare } from './components/LocalShare';
import { GuideMenu } from './components/GuideMenu';
import { GlobalSearch } from './components/GlobalSearch';
import { GlobalNotifications } from './components/GlobalNotifications';
import { GlobalMiniPlayer } from './components/GlobalMiniPlayer';
import { EboxMusicToast } from './components/EboxMusicToast';
import { DMCAModal } from './components/DMCAModal';
import { ModerationPanel } from './components/ModerationPanel';
import { VerificationModal } from './components/VerificationModal';
import { StartupAnimation } from './components/StartupAnimation';
import { ComparisonModal } from './components/ComparisonModal';
import { BetaWarningModal } from './components/BetaWarningModal';
import { WelcomeMessage } from './components/WelcomeMessage';
import { InstallPromptModal } from './components/InstallPromptModal';
import { FakeUpdate } from './components/FakeUpdate';
import { FakeDeadComputer } from './components/FakeDeadComputer';
import { DesktopWidgets } from './components/DesktopWidgets';
import { TimerWidget } from './components/TimerWidget';

const DEFAULT_INSTALLED = [
  'Minecraft',
  'Geometry Dash',
  'RobloxOLD',
  'Friday Night Funkin',
  'Drift Hunters',
  'CentralMusic',
  'Cinema',
];

const VIEW_TITLES: Record<string, string> = {
  store: 'Microsoft Store — The Playground',
  settings: 'Settings',
  profile: 'Profile',
  friends: 'Friends & Social',
  chat: 'Messages',
  party: 'Voice Lounge',
  notifications: 'Notifications',
  activity: 'Friend Activity',
  classroom: 'Google Classroom',
  'local-share': 'Quick Share',
};

export function App() {
  // Auth & Profile
  const [authReady, setAuthReady] = useState(false);
  const [isGuestMode, setIsGuestMode] = useState(
    () => localStorage.getItem('ebox_guest_mode') === 'true' || sessionStorage.getItem('ebox_guest_mode') === 'true'
  );
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // Startup & Onboarding
  const [showStartup, setShowStartup] = useState(() => !sessionStorage.getItem('win11_startup_done'));
  const [showPresetModal, setShowPresetModal] = useState(() => !localStorage.getItem('performance_preset'));
  const [isLowQuality, setIsLowQuality] = useState(() => localStorage.getItem('performance_preset') === 'low');
  const [showInstallPrompt, setShowInstallPrompt] = useState(() => !localStorage.getItem('install_prompt_dismissed'));

  // Window & View Management
  const [currentView, setCurrentView] = useState<string>('home');
  const [openViews, setOpenViews] = useState<string[]>([]);
  const [minimizedViews, setMinimizedViews] = useState<string[]>([]);

  // Active Game / Theater Player
  const [playingGame, setPlayingGame] = useState<GameItem | null>(null);
  const [isGameMinimized, setIsGameMinimized] = useState(false);
  const [suspendedGames, setSuspendedGames] = useState<GameItem[]>([]);

  // Installed Desktop Shortcuts
  const [installedApps, setInstalledApps] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('ebox_installed_apps');
      return saved ? JSON.parse(saved) : DEFAULT_INSTALLED;
    } catch {
      return DEFAULT_INSTALLED;
    }
  });

  // Social Targets
  const [chatTarget, setChatTarget] = useState<{ id: string; name: string; isGroup?: boolean } | null>(null);
  const [partyTarget, setPartyTarget] = useState<{ uid: string; gamertag: string } | undefined>(undefined);
  const [activePartyId, setActivePartyId] = useState<string | undefined>(undefined);
  const [notificationCount, setNotificationCount] = useState(0);

  // Overlays & Modals
  const [guideOpen, setGuideOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [moderationOpen, setModerationOpen] = useState(false);
  const [verificationOpen, setVerificationOpen] = useState(false);
  const [showFakeUpdate, setShowFakeUpdate] = useState(false);
  const [showDeadComputer, setShowDeadComputer] = useState(false);
  const [miniPlayerMedia, setMiniPlayerMedia] = useState<any>(null);

  // System Info & FPS
  const [time, setTime] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
  const [batteryInfo, setBatteryInfo] = useState<{ isSupported: boolean; level: number; charging: boolean }>({
    isSupported: false,
    level: 100,
    charging: true,
  });
  const [fps, setFps] = useState<number | null>(null);

  // Sync HTML low-quality class
  useEffect(() => {
    document.documentElement.classList.toggle('low-quality', isLowQuality);
  }, [isLowQuality]);

  // Apply saved cloak title on startup
  useEffect(() => {
    const savedCloak = localStorage.getItem('tab_cloak_title');
    if (savedCloak) document.title = savedCloak;
  }, []);

  // Live Clock & Battery API
  useEffect(() => {
    const clockTimer = window.setInterval(() => {
      setTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 10000);

    let batteryObj: any = null;
    const updateBattery = () => {
      if (!batteryObj) return;
      setBatteryInfo({
        isSupported: true,
        level: Math.round(batteryObj.level * 100),
        charging: Boolean(batteryObj.charging),
      });
    };

    if ('getBattery' in navigator) {
      (navigator as any)
        .getBattery()
        .then((bat: any) => {
          batteryObj = bat;
          updateBattery();
          bat.addEventListener('levelchange', updateBattery);
          bat.addEventListener('chargingchange', updateBattery);
        })
        .catch(() => {});
    }

    return () => {
      window.clearInterval(clockTimer);
      if (batteryObj) {
        batteryObj.removeEventListener('levelchange', updateBattery);
        batteryObj.removeEventListener('chargingchange', updateBattery);
      }
    };
  }, []);

  // Optional FPS Counter
  useEffect(() => {
    const checkFpsSetting = () => {
      const enabled = localStorage.getItem('show_framerate') === 'true';
      if (!enabled) {
        setFps(null);
        return () => {};
      }
      let frames = 0;
      let last = performance.now();
      let rafId = 0;
      const tick = (now: number) => {
        frames++;
        if (now - last >= 1000) {
          setFps(Math.round((frames * 1000) / (now - last)));
          frames = 0;
          last = now;
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    };

    let cleanup = checkFpsSetting();
    const onStorage = () => {
      cleanup();
      cleanup = checkFpsSetting();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      cleanup();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // PostMessage bridge for CentralMusic / Cinema / WinFlix miniplayer
  useEffect(() => {
    const handleMsg = (e: MessageEvent) => {
      const data = e.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'CINEMA_MINIMIZE' || data.type === 'WINFLIX_MINIMIZE' || data.type === 'MUSIC_MINIMIZE') {
        setMiniPlayerMedia({
          appId: data.appId || 'Cinema',
          title: data.title || 'Now Playing',
          subtitle: data.subtitle || 'Media Stream',
          artwork: data.artwork,
          item: data.item,
        });
        setIsGameMinimized(true);
      }
    };
    window.addEventListener('message', handleMsg);
    return () => window.removeEventListener('message', handleMsg);
  }, []);

  // Auth & Profile Listener
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubNotifs: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubProfile) { unsubProfile(); unsubProfile = null; }
      if (unsubNotifs) { unsubNotifs(); unsubNotifs = null; }

      if (user) {
        setIsGuestMode(false);
        localStorage.removeItem('ebox_guest_mode');
        setIsSignedIn(true);

        const userRef = doc(db, 'users', user.uid);
        unsubProfile = onSnapshot(userRef, async (snap) => {
          if (snap.exists()) {
            const data = snap.data() as UserProfile;
            setProfile({ ...data, uid: user.uid });
          } else {
            const fallbackTag = user.displayName || user.email?.split('@')[0] || 'Player';
            const newProfile: UserProfile = {
              uid: user.uid,
              email: user.email || '',
              gamertag: fallbackTag,
              gamertagLower: fallbackTag.toLowerCase(),
              avatar: user.photoURL || 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Video%20game/3D/video_game_3d.png',
              status: 'Online',
              role: 'user',
              score: 0,
              friends: [],
              recentGames: [],
              shareActivity: true,
              createdAt: serverTimestamp(),
            };
            await setDoc(userRef, newProfile, { merge: true }).catch(() => {});
            setProfile(newProfile);
          }
          setAuthReady(true);
        });

        // Unread notification count
        const qNotifs = query(
          collection(db, 'notifications'),
          where('toUid', '==', user.uid),
          where('read', '==', false)
        );
        unsubNotifs = onSnapshot(qNotifs, (snap) => {
          setNotificationCount(snap.size);
        }, () => {});
      } else if (
        localStorage.getItem('ebox_guest_mode') === 'true' ||
        sessionStorage.getItem('ebox_guest_mode') === 'true'
      ) {
        setIsGuestMode(true);
        setIsSignedIn(true);
        setProfile({
          uid: 'guest',
          email: 'guest@windows11.local',
          gamertag: 'Guest Player',
          avatar: 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Smiling%20face%20with%20sunglasses/3D/smiling_face_with_sunglasses_3d.png',
          status: 'Online',
          role: 'user',
          score: 0,
          friends: [],
          recentGames: [],
          shareActivity: false,
        });
        setAuthReady(true);
      } else {
        setIsSignedIn(false);
        setProfile(null);
        setAuthReady(true);
      }
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubNotifs) unsubNotifs();
    };
  }, []);

  // View navigation helper
  const navigateToView = useCallback((view: string) => {
    if (view === 'home') {
      setCurrentView('home');
      return;
    }
    setOpenViews((prev) => (prev.includes(view) ? prev : [...prev, view]));
    setMinimizedViews((prev) => prev.filter((v) => v !== view));
    setCurrentView(view);
    if (playingGame) setIsGameMinimized(true);
  }, [playingGame]);

  const closeView = (view: string) => {
    setOpenViews((prev) => {
      const next = prev.filter((v) => v !== view);
      if (currentView === view) {
        const visible = next.filter((v) => !minimizedViews.includes(v));
        setCurrentView(visible[visible.length - 1] || 'home');
      }
      return next;
    });
    setMinimizedViews((prev) => prev.filter((v) => v !== view));
  };

  const minimizeView = (view: string) => {
    setMinimizedViews((prev) => (prev.includes(view) ? prev : [...prev, view]));
    setCurrentView('home');
  };

  const toggleInstallApp = (id: string) => {
    setInstalledApps((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      localStorage.setItem('ebox_installed_apps', JSON.stringify(next));
      return next;
    });
  };

  // Launch Game / App
  const handlePlayGame = useCallback((game: GameItem) => {
    if (game.id === 'app-fake-update') {
      setShowFakeUpdate(true);
      return;
    }

    // Track recent in localStorage
    try {
      const recent = JSON.parse(localStorage.getItem('ct_recent_games_v1') || '[]');
      const next = [game.id, ...recent.filter((id: string) => id !== game.id)].slice(0, 14);
      localStorage.setItem('ct_recent_games_v1', JSON.stringify(next));
    } catch {}

    // If High preset, remember previously suspended game
    if (!isLowQuality && playingGame && playingGame.id !== game.id) {
      setSuspendedGames((prev) => [playingGame, ...prev.filter((g) => g.id !== playingGame.id)].slice(0, 4));
    }

    setPlayingGame(game);
    setIsGameMinimized(false);

    // Update Firestore presence & activity
    if (profile && profile.uid !== 'guest') {
      updateDoc(doc(db, 'users', profile.uid), {
        currentGame: { gameId: game.id, title: game.title },
        recentGames: arrayUnion({ gameId: game.id, lastPlayed: Date.now() }),
      }).catch(() => {});

      if (profile.shareActivity !== false) {
        addDoc(collection(db, 'activities'), {
          uid: profile.uid,
          gamertag: profile.gamertag,
          avatar: profile.avatar,
          type: 'game',
          gameId: game.id,
          gameTitle: game.title,
          details: `Started playing ${game.title}`,
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
    }
  }, [isLowQuality, playingGame, profile]);

  const handleStopGame = useCallback(() => {
    setPlayingGame(null);
    setIsGameMinimized(false);
    if (profile && profile.uid !== 'guest') {
      updateDoc(doc(db, 'users', profile.uid), {
        currentGame: null,
      }).catch(() => {});
    }
  }, [profile]);

  // Check ?play= query param once signed in
  useEffect(() => {
    if (!isSignedIn) return;
    const playId = new URLSearchParams(window.location.search).get('play');
    if (playId) {
      const found = ALL_GAMES.find((g) => g.id.toLowerCase() === playId.toLowerCase());
      if (found) {
        handlePlayGame(found);
      }
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, [isSignedIn, handlePlayGame]);

  const handleLogout = async () => {
    handleStopGame();
    setOpenViews([]);
    setMinimizedViews([]);
    setCurrentView('home');
    localStorage.removeItem('ebox_guest_mode');
    sessionStorage.removeItem('ebox_guest_mode');
    setIsGuestMode(false);
    setIsSignedIn(false);
    setProfile(null);
    try {
      await signOut(auth);
    } catch {}
  };

  const handleAuthConfirm = () => {
    if (
      localStorage.getItem('ebox_guest_mode') === 'true' ||
      sessionStorage.getItem('ebox_guest_mode') === 'true'
    ) {
      setIsGuestMode(true);
      setIsSignedIn(true);
      setProfile({
        uid: 'guest',
        email: 'guest@windows11.local',
        gamertag: 'Guest Player',
        avatar: 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/Smiling%20face%20with%20sunglasses/3D/smiling_face_with_sunglasses_3d.png',
        status: 'Online',
        role: 'user',
        score: 0,
        friends: [],
        recentGames: [],
        shareActivity: false,
      });
    } else if (auth.currentUser) {
      setIsSignedIn(true);
    }
  };

  // Recent games resolved for GuideMenu
  const recentGameObjects = React.useMemo(() => {
    try {
      const ids: string[] = JSON.parse(localStorage.getItem('ct_recent_games_v1') || '[]');
      return ids.map((id) => ALL_GAMES.find((g) => g.id === id)).filter(Boolean);
    } catch {
      return [];
    }
  }, [playingGame]);

  if (showDeadComputer) {
    return <FakeDeadComputer batteryInfo={batteryInfo} />;
  }

  if (showFakeUpdate) {
    return <FakeUpdate onClose={() => setShowFakeUpdate(false)} />;
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black text-white select-none">
      {/* Startup Boot Animation */}
      {showStartup && (
        <StartupAnimation
          onComplete={() => {
            sessionStorage.setItem('win11_startup_done', 'true');
            setShowStartup(false);
          }}
        />
      )}

      {/* Auth Lockscreen / Login Screen */}
      {!showStartup && authReady && !isSignedIn && (
        <>
          <AuthFlow onConfirm={handleAuthConfirm} />
          <WelcomeMessage />
        </>
      )}

      {/* Active Windows 11 Desktop Environment */}
      {isSignedIn && profile && (
        <>
          <Desktop
            profile={profile}
            installedApps={installedApps}
            onOpenStore={() => navigateToView('store')}
            onOpenSearch={() => setSearchOpen(true)}
            onPlayGame={handlePlayGame}
            time={time}
            batteryInfo={batteryInfo}
            currentView={currentView}
            setCurrentView={navigateToView}
            openViews={openViews}
            minimizedViews={minimizedViews}
            playingGame={playingGame}
            suspendedGames={suspendedGames}
            onMinimizeGame={() => {
              if (playingGame) setIsGameMinimized((prev) => !prev);
            }}
            notificationCount={notificationCount}
            onLogout={handleLogout}
            onActivateDeadComputer={() => setShowDeadComputer(true)}
            onOpenModerationPanel={() => setModerationOpen(true)}
            onOpenVerification={() => setVerificationOpen(true)}
            miniPlayerMedia={miniPlayerMedia}
            onExpandMiniPlayer={() => {
              if (playingGame) {
                setIsGameMinimized(false);
              } else {
                const mediaApp = ALL_GAMES.find((g) => g.id === (miniPlayerMedia?.appId || 'Cinema'));
                if (mediaApp) handlePlayGame(mediaApp);
              }
            }}
          />

          {/* Desktop Widgets */}
          <DesktopWidgets />
          <TimerWidget onOpenRewardWindow={() => navigateToView('store')} />

          {/* Open Windows */}
          <AnimatePresence>
            {openViews.map((view) => {
              const isMinimized = minimizedViews.includes(view);
              const isActive = currentView === view && !isMinimized;

              let content: React.ReactNode = null;
              if (view === 'store') {
                content = (
                  <WinStore
                    installedApps={installedApps}
                    onInstall={toggleInstallApp}
                    onPlay={handlePlayGame}
                    isLowQuality={isLowQuality}
                    userProfile={profile}
                  />
                );
              } else if (view === 'settings') {
                content = (
                  <Settings
                    profile={profile}
                    onBack={() => closeView('settings')}
                    onLogout={handleLogout}
                    isGuestMode={isGuestMode}
                  />
                );
              } else if (view === 'profile') {
                content = (
                  <Profile
                    userProfile={profile}
                    onBack={() => closeView('profile')}
                  />
                );
              } else if (view === 'friends') {
                content = (
                  <Friends
                    userProfile={profile}
                    onBack={() => closeView('friends')}
                    onChat={(id, name, isGroup) => {
                      setChatTarget({ id, name, isGroup });
                      navigateToView('chat');
                    }}
                    onCall={(friendUid, friendGamertag) => {
                      setPartyTarget({ uid: friendUid, gamertag: friendGamertag });
                      setActivePartyId(undefined);
                      navigateToView('party');
                    }}
                    onPlayGame={handlePlayGame}
                  />
                );
              } else if (view === 'chat') {
                content = (
                  <Chat
                    userProfile={profile}
                    friendId={chatTarget?.isGroup ? undefined : chatTarget?.id}
                    friendGamertag={chatTarget?.isGroup ? undefined : chatTarget?.name}
                    chatId={chatTarget?.isGroup ? chatTarget.id : undefined}
                    isGroup={chatTarget?.isGroup}
                    chatName={chatTarget?.name}
                    onBack={() => navigateToView('friends')}
                  />
                );
              } else if (view === 'party') {
                content = (
                  <Party
                    profile={profile}
                    onBack={() => closeView('party')}
                    initialPartyId={activePartyId}
                    targetFriend={partyTarget}
                  />
                );
              } else if (view === 'notifications') {
                content = (
                  <Notifications
                    userProfile={profile}
                    onBack={() => closeView('notifications')}
                  />
                );
              } else if (view === 'activity') {
                content = (
                  <ActivityFeed
                    profile={profile}
                    userProfile={profile}
                    onPlayGame={handlePlayGame}
                    onChat={(uid, tag) => {
                      setChatTarget({ id: uid, name: tag, isGroup: false });
                      navigateToView('chat');
                    }}
                  />
                );
              } else if (view === 'classroom') {
                content = <Classroom />;
              } else if (view === 'local-share') {
                content = <LocalShare profile={profile} />;
              }

              if (!content) return null;

              return (
                <Window
                  key={view}
                  title={VIEW_TITLES[view] || view}
                  isActive={isActive}
                  isMinimized={isMinimized}
                  onFocus={() => setCurrentView(view)}
                  onMinimize={() => minimizeView(view)}
                  onClose={() => closeView(view)}
                  onGuide={() => setGuideOpen(true)}
                >
                  {content}
                </Window>
              );
            })}
          </AnimatePresence>

          {/* Active Game / App Theater Modal */}
          <AnimatePresence>
            {playingGame && !isGameMinimized && (
              <GameTheaterModal
                game={playingGame}
                allGames={ALL_GAMES}
                installedApps={installedApps}
                userProfile={profile}
                isLowQuality={isLowQuality}
                onClose={handleStopGame}
                onMinimize={() => setIsGameMinimized(true)}
                onSwitchGame={handlePlayGame}
                onInstall={toggleInstallApp}
                onOpenGuide={() => setGuideOpen(true)}
              />
            )}
          </AnimatePresence>

          {/* System Overlays */}
          <GlobalSearch
            isOpen={searchOpen}
            onClose={() => setSearchOpen(false)}
            onNavigate={navigateToView}
            onPlayGame={handlePlayGame}
          />

          <GuideMenu
            isOpen={guideOpen}
            onClose={() => setGuideOpen(false)}
            recentGames={recentGameObjects}
            onNavigate={(view, props) => {
              setGuideOpen(false);
              if (view === 'play-game' && props) {
                handlePlayGame(props);
              } else {
                navigateToView(view);
              }
            }}
            playingGame={playingGame}
            onStopGame={handleStopGame}
          />

          <GlobalNotifications
            profile={profile}
            playingGame={Boolean(playingGame && !isGameMinimized)}
            activeChatId={currentView === 'chat' ? chatTarget?.id || null : null}
            onNavigateToChat={(chatId, isGroup, name) => {
              setChatTarget({ id: chatId, name, isGroup });
              navigateToView('chat');
            }}
            onNavigateToParty={(partyId) => {
              setActivePartyId(partyId);
              setPartyTarget(undefined);
              navigateToView('party');
            }}
          />

          {miniPlayerMedia && (
            <GlobalMiniPlayer
              media={miniPlayerMedia}
              onExpand={() => {
                if (playingGame) {
                  setIsGameMinimized(false);
                } else {
                  const app = ALL_GAMES.find((g) => g.id === (miniPlayerMedia.appId || 'Cinema'));
                  if (app) handlePlayGame(app);
                }
              }}
              onClose={() => setMiniPlayerMedia(null)}
            />
          )}

          <EboxMusicToast />
          <DMCAModal />

          {moderationOpen && (
            <ModerationPanel
              onClose={() => setModerationOpen(false)}
              userProfile={profile}
            />
          )}

          {verificationOpen && (
            <VerificationModal
              profile={profile}
              onClose={() => setVerificationOpen(false)}
            />
          )}

          {/* Onboarding / Quality Modals */}
          <BetaWarningModal />

          {showPresetModal && (
            <ComparisonModal
              onSelectPreset={(preset) => {
                localStorage.setItem('performance_preset', preset);
                localStorage.setItem('fanmade_svg_images', preset === 'low' ? 'true' : 'false');
                setIsLowQuality(preset === 'low');
                setShowPresetModal(false);
              }}
            />
          )}

          {!showPresetModal && showInstallPrompt && (
            <InstallPromptModal
              onDismiss={() => {
                localStorage.setItem('install_prompt_dismissed', 'true');
                setShowInstallPrompt(false);
              }}
            />
          )}
        </>
      )}

      {/* Optional Live FPS Counter */}
      {fps !== null && (
        <div className="fixed top-2 right-2 z-[9999] px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-[11px] font-mono text-emerald-400 pointer-events-none">
          {fps} FPS
        </div>
      )}
    </div>
  );
}

export default App;
