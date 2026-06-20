import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Flame,
  Swords,
  Trophy,
  Compass,
  User,
  LayoutDashboard,
  Brain,
  Volume2,
  Bookmark,
  Coins
} from "lucide-react";
import { UserProfile, Friend } from "./types";
import { loadUserProfile, saveUserProfile, loadFriends, addFriendLocally, listenToAuthChanges, signInWithGoogle, logoutUser } from "./lib/firebase";

// Core View Panel Imports
import Dashboard from "./components/Dashboard";
import GameArea from "./components/GameArea";
import PracticeArea from "./components/PracticeArea";
import QuizArea from "./components/QuizArea";
import LeaderboardArea from "./components/LeaderboardArea";
import MultiplayerArea from "./components/MultiplayerArea";
import ProfileArea from "./components/ProfileArea";

export default function App() {
  const [activeView, setActiveView] = useState<"dash" | "game" | "practice" | "quiz" | "leaderboard" | "multiplayer" | "profile">("dash");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [initialMatchId, setInitialMatchId] = useState<string | undefined>(undefined);

  // Initialize and check URLs
  useEffect(() => {
    const unsubscribe = listenToAuthChanges(async (user) => {
      let activeUid = "";
      if (user) {
        // Logged in with Google Cloud Credentials! Load or register their Cloud Profile
        activeUid = user.uid;
        const cloudProfile = await loadUserProfile(user.uid);
        if (!cloudProfile.displayName || cloudProfile.displayName === "Adventurer") {
          cloudProfile.displayName = user.displayName || "Explorer " + user.uid.substring(0, 5);
          if (user.photoURL) {
            cloudProfile.avatarUrl = user.photoURL;
          }
          await saveUserProfile(cloudProfile);
        }
        setProfile(cloudProfile);
      } else {
        // Fallback to Local Guest Mode
        let uid = localStorage.getItem("flag_quest_local_uid");
        if (!uid) {
          uid = "local_usr_" + Math.random().toString(36).substring(2, 9);
          localStorage.setItem("flag_quest_local_uid", uid);
        }
        activeUid = uid;
        const p = await loadUserProfile(uid);
        setProfile(p);
      }

      // Load friends list based on active user
      const f = await loadFriends(activeUid);
      setFriends(f);
    });

    // Check url parameters for invite redirect
    const params = new URLSearchParams(window.location.search);
    const mId = params.get("matchId");
    if (mId) {
      setInitialMatchId(mId);
      setActiveView("multiplayer");
    }

    return () => unsubscribe();
  }, []);

  const handleLoginGoogle = async () => {
    await signInWithGoogle();
  };

  const handleLogoutGoogle = async () => {
    await logoutUser();
  };

  const handleSaveProfile = async (updated: UserProfile) => {
    setProfile(updated);
    await saveUserProfile(updated);
  };

  const handleAddFriend = async (name: string) => {
    if (!profile) return;
    const newFriend = await addFriendLocally(profile.uid, name);
    setFriends((prev) => [...prev, newFriend]);
  };

  const handleInviteMultiplayer = async (friend: Friend) => {
    // Navigate straight into multiplayer and host a new game
    setActiveView("multiplayer");
  };

  if (!profile) {
    return (
      <div className="min-h-screen bg-green-50 flex flex-col items-center justify-center space-y-4">
        <div className="animate-spin text-green-500 text-3xl font-black">🧭</div>
        <div className="text-sm font-extrabold text-green-800 uppercase tracking-wider">Mounting Geography Lab...</div>
      </div>
    );
  }

  const levelProgress = Math.min(100, Math.round(((profile.xp % 1000) / 1000) * 100));

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-800 selection:bg-green-100 pb-20 md:pb-6">
      
      {/* Upper Status Ribbon */}
      <header className="bg-white sticky top-0 z-40 border-b-3 border-gray-100 px-4 md:px-8 py-3 flex justify-between items-center shadow-sm">
        <div
          onClick={() => setActiveView("dash")}
          className="flex items-center gap-2 cursor-pointer select-none"
        >
          <span className="p-2 bg-gradient-to-br from-green-400 to-emerald-500 text-white font-black rounded-xl text-lg shadow">
            🧭
          </span>
          <h1 className="text-base font-black tracking-tight text-gray-850 uppercase hidden sm:block">
            Globe <span className="text-emerald-500">Guessr</span> 🌍
          </h1>
        </div>

        {/* Global Statistics Indicators */}
        <div className="flex items-center gap-4.5">
          {/* Level indicators */}
          <div className="flex items-center gap-2 px-3 py-1 bg-gray-50 rounded-full border border-gray-100">
            <span className="text-[11px] font-black text-gray-400">LVL</span>
            <span className="text-sm font-black text-gray-800">{profile.level}</span>
          </div>

          {/* Golden streaks indicators */}
          <div className="flex items-center gap-1.5 text-amber-500" title="Daily play streak">
            <Flame className="w-5 h-5 fill-current" />
            <span className="text-sm font-black text-gray-805">{profile.streak}d</span>
          </div>

          {/* Gamified Coins indicators */}
          <div className="flex items-center gap-1.5 text-yellow-500" title="Acquired Coins">
            <Coins className="w-5 h-5 fill-current animate-pulse" />
            <span className="text-sm font-black text-gray-805">{profile.coins}</span>
          </div>
        </div>
      </header>

      {/* Primary Content Grid */}
      <main className="max-w-7xl mx-auto w-full px-4 md:px-8 py-6 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.16 }}
            className="w-full"
          >
            {activeView === "dash" && (
              <Dashboard
                profile={profile}
                friends={friends}
                onNavigate={(view) => setActiveView(view)}
                onLaunchChallenge={() => setActiveView("game")}
                onAddFriend={handleAddFriend}
                onInviteMultiplayer={handleInviteMultiplayer}
              />
            )}

            {activeView === "game" && (
              <GameArea
                profile={profile}
                onSaveProfile={handleSaveProfile}
                onExit={() => setActiveView("dash")}
              />
            )}

            {activeView === "practice" && <PracticeArea />}

            {activeView === "quiz" && (
              <QuizArea
                profile={profile}
                onSaveProfile={handleSaveProfile}
                onExit={() => setActiveView("dash")}
              />
            )}

            {activeView === "leaderboard" && <LeaderboardArea profile={profile} />}

            {activeView === "multiplayer" && (
              <MultiplayerArea
                profile={profile}
                initialMatchId={initialMatchId}
                onSaveProfile={handleSaveProfile}
                onExit={() => {
                  // Reset invite urls if we quit
                  if (initialMatchId) {
                    window.history.pushState({}, "", window.location.pathname);
                  }
                  setActiveView("dash");
                }}
              />
            )}

            {activeView === "profile" && (
              <ProfileArea
                profile={profile}
                onSaveProfile={handleSaveProfile}
                onLoginGoogle={handleLoginGoogle}
                onLogoutGoogle={handleLogoutGoogle}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Infinite Gamified Bottom Navigation dock (Aesthetic Duolingo floating Dock bar) */}
      <nav className="fixed bottom-0 md:bottom-2 inset-x-0 mx-auto max-w-lg bg-white/90 backdrop-blur-md md:rounded-2xl border-t md:border-3 border-gray-150 px-5 py-2.5 flex justify-between items-center shadow-lg z-50">
        {[
          { tab: "dash", label: "Home", icon: <LayoutDashboard className="w-5 h-5" /> },
          { tab: "game", label: "Play Game", icon: <Swords className="w-5 h-5" /> },
          { tab: "practice", label: "Study Study", icon: <Compass className="w-5 h-5" /> },
          { tab: "quiz", label: "Quiz Test", icon: <Brain className="w-5 h-5" /> },
          { tab: "leaderboard", label: "Hof Stand", icon: <Trophy className="w-5 h-5" /> },
          { tab: "profile", label: "Me profile", icon: <User className="w-5 h-5" /> }
        ].map((item) => {
          const isActive = activeView === item.tab || (item.tab === "game" && activeView === "multiplayer");
          return (
            <button
              key={item.tab}
              onClick={() => setActiveView(item.tab as any)}
              className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all relative ${
                isActive ? "text-emerald-500 scale-110" : "text-gray-400 hover:text-gray-600"
              }`}
            >
              {item.icon}
              <span className="text-[9px] font-black uppercase tracking-wider mt-1 hidden sm:block">
                {item.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="active_dock_dot"
                  className="absolute -top-1 w-1.5 h-1.5 bg-emerald-500 rounded-full"
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
