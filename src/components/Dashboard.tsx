import React from "react";
import { motion } from "motion/react";
import { Zap, Flame, Trophy, FlameKindling, Swords, Sparkles, BookOpen, Brain, Play, RefreshCw, UserPlus } from "lucide-react";
import { UserProfile, Friend, Country } from "../types";
import { AVATARS } from "../lib/firebase";
import { countries } from "../data/countries";

interface DashboardProps {
  profile: UserProfile;
  friends: Friend[];
  onNavigate: (view: "game" | "practice" | "quiz" | "leaderboard" | "multiplayer" | "profile") => void;
  onLaunchChallenge: (difficulty: "easy" | "medium" | "hard" | "daily") => void;
  onAddFriend: (name: string) => void;
  onInviteMultiplayer: (friend: Friend) => void;
}

export default function Dashboard({
  profile,
  friends,
  onNavigate,
  onLaunchChallenge,
  onAddFriend,
  onInviteMultiplayer
}: DashboardProps) {
  // Get active daily challenge
  const dailyCountry = countries[new Date().getDate() % countries.length];

  const levelProgress = Math.min(100, Math.round(((profile.xp % 1000) / 1000) * 100));

  const handleCreateFriend = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.elements.namedItem("friendName") as HTMLInputElement;
    if (input && input.value.trim()) {
      onAddFriend(input.value.trim());
      input.value = "";
    }
  };

  const getAccuracy = () => {
    if (profile.gamesPlayed === 0) return 0;
    return Math.round((profile.correctGuesses / profile.gamesPlayed) * 100);
  };

  return (
    <div className="space-y-6" id="dashboard_panel">
      {/* Dynamic Welcome Vibe Card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden bg-gradient-to-r from-emerald-400 via-green-500 to-teal-500 rounded-3xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div className="space-y-2 z-10">
          <div className="flex items-center gap-2">
            <span className="bg-white/25 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase text-white shadow-sm flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Earth Traveler
            </span>
            <span className="bg-yellow-400 text-green-950 px-2.5 py-0.5 rounded-full text-xs font-extrabold flex items-center gap-0.5">
              <Flame className="w-3.5 h-3.5 fill-current" /> {profile.streak} DAY STREAK
            </span>
          </div>
          <h2 className="text-3xl font-black tracking-tight font-sans">
            Welcome back, {profile.displayName}!
          </h2>
          <p className="text-green-50 max-w-md text-sm">
            Ready to conquer today's flag quests? Earn XP to level up, unlock rare badges, and climb the elite leaderboards!
          </p>
        </div>

        <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/15 shadow-inner">
          <img
            src={profile.avatarUrl}
            alt={profile.displayName}
            className="w-16 h-16 rounded-2xl border-4 border-yellow-300 shadow-md object-cover"
          />
          <div>
            <div className="text-xs uppercase tracking-wider font-semibold text-green-150">Current Rank</div>
            <div className="text-lg font-black text-yellow-300">LEVEL {profile.level}</div>
            <div className="w-36 bg-white/20 h-2.5 rounded-full mt-1.5 overflow-hidden">
              <div
                className="bg-yellow-300 h-full rounded-full transition-all duration-550"
                style={{ width: `${levelProgress}%` }}
              ></div>
            </div>
            <div className="text-[10px] text-right text-green-100 mt-1">{profile.xp % 1000} / 1000 XP</div>
          </div>
        </div>

        {/* Floating background shape for duolingo aesthetic */}
        <div className="absolute -right-10 -bottom-10 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
      </motion.div>

      {/* Grid of stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: <Zap className="text-amber-500" />, title: "Total XP", val: `${profile.xp} XP` },
          { icon: <Trophy className="text-yellow-500" />, title: "Best Quiz Score", val: `${profile.quizHighScore} pts` },
          { icon: <Sparkles className="text-sky-500" />, title: "Badges Owned", val: `${profile.badges.length} Unlocked` },
          { icon: <FlameKindling className="text-orange-500" />, title: "Accuracy", val: `${getAccuracy()}%` }
        ].map((stat, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1 }}
            transition={{ delay: idx * 0.05 }}
            className="bg-white border-3 border-gray-100 shadow-sm hover:border-green-300 transition-colors rounded-2xl p-4 flex items-center gap-3.5"
          >
            <div className="p-2.5 bg-gray-50 rounded-xl">{stat.icon}</div>
            <div>
              <div className="text-[11px] text-gray-400 font-extrabold uppercase tracking-wide">{stat.title}</div>
              <div className="text-lg font-black text-gray-800">{stat.val}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Fact of the Day Section */}
      {(() => {
        const factCountryIndex = (new Date().getDate() * 11 + 7) % countries.length;
        const factCountry = countries[factCountryIndex];
        return (
          <motion.div
            initial={{ opacity: 0, y: 25, scale: 0.98 }}
            animate={{ 
              opacity: 1, 
              y: 0, 
              scale: [0.98, 1.012, 1],
            }}
            transition={{ 
              duration: 0.7, 
              times: [0, 0.6, 1],
              ease: "easeOut",
              delay: 0.1 
            }}
            className="bg-white border-3 border-gray-100 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row items-stretch gap-6"
            id="fact_of_the_day_card"
          >
            {/* Left Flag Panel */}
            <div className="md:w-1/3 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <span className="bg-purple-100 border border-purple-200 text-purple-700 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" /> FACT OF THE DAY
                </span>
                <h3 className="text-2xl font-black text-gray-800 tracking-tight leading-none">
                  {factCountry.name}
                </h3>
                <p className="text-xs text-gray-400 font-bold uppercase tracking-wide">
                  Capital: <span className="text-gray-700">{factCountry.capital}</span> &bull; Region: <span className="text-gray-755">{factCountry.region}</span>
                </p>
              </div>

              <div className="rounded-2xl overflow-hidden border-2 border-gray-150 shadow-md">
                <motion.img
                  src={`https://flagcdn.com/w450/${factCountry.code}.png`}
                  alt={`${factCountry.name} flag`}
                  referrerPolicy="no-referrer"
                  className="w-full h-36 md:h-40 object-cover cursor-pointer"
                  whileHover={{ rotate: 2.5, scale: 1.04 }}
                  transition={{ type: "spring", stiffness: 300, damping: 12 }}
                />
              </div>
            </div>

            {/* Right Details Panel */}
            <div className="md:w-2/3 space-y-4 flex flex-col justify-center">
              <div className="bg-purple-50/50 rounded-2xl p-4 border border-purple-100/60">
                <span className="text-[10px] font-black text-purple-700 uppercase tracking-widest block mb-1">
                  💡 Cultural Fun Fact
                </span>
                <p className="text-xs text-gray-700 leading-relaxed font-semibold italic">
                  "{factCountry.funFact || "No fun facts currently added."}"
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-1.55">
                  <span className="text-[10px] font-extrabold text-blue-500 uppercase tracking-widest block">
                    🌍 Geography & Terrain
                  </span>
                  <p className="text-xs text-gray-600 leading-relaxed font-semibold">
                    {factCountry.geography || "No geography description available."}
                  </p>
                </div>

                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-1.55">
                  <span className="text-[10px] font-extrabold text-teal-600 uppercase tracking-widest block">
                    🎏 Cultural Heritage
                  </span>
                  <p className="text-xs text-gray-600 leading-relaxed font-semibold">
                    {factCountry.culture || "No heritage description available."}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        );
      })()}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Play Modes Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-xl text-gray-800">Choose Your Quests</h3>
            <span className="text-xs text-gray-400 font-black">4 MODES ACTIVE</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Main Flags Quiz Option */}
            <motion.div
              whileHover={{ y: -4 }}
              className="bg-white border-4 border-emerald-400 hover:shadow-lg transition-transform rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="bg-emerald-100 border border-emerald-300 text-emerald-700 px-2.5 py-1 rounded-lg text-xs font-black inline-block uppercase mb-3">
                  🔥 MAIN CRUSADE
                </div>
                <h4 className="text-lg font-black text-gray-800">Standard Flags Duel</h4>
                <p className="text-xs text-gray-500 mt-1">
                  Solve flags. Level up difficulty automatically. Multiple choice or fully typed-in country inputs!
                </p>
              </div>
              <button
                onClick={() => onNavigate("game")}
                className="mt-4 bg-emerald-400 border-b-4 border-emerald-600 active:border-b-0 hover:bg-emerald-500 text-white font-black py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transform active:translate-y-1 transition-all text-sm uppercase shadow-sm"
              >
                <Play className="w-4 h-4 fill-current" /> Start Guessing
              </button>
            </motion.div>

            {/* Daily Challenge Option */}
            <motion.div
              whileHover={{ y: -4 }}
              className="bg-white border-4 border-yellow-400 hover:shadow-lg transition-transform rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="bg-yellow-100 border border-yellow-300 text-yellow-700 px-2.5 py-1 rounded-lg text-xs font-black inline-block uppercase mb-3 flex items-center gap-1 w-max">
                  <Flame className="w-3.5 h-3.5 fill-current" /> Daily Challenge
                </div>
                <h4 className="text-lg font-black text-gray-800">Double XP Special</h4>
                <p className="text-xs text-gray-500 mt-1">
                  Today's focus: <strong>{dailyCountry?.region}</strong> flags! Double XP for completing!
                </p>
              </div>
              <button
                onClick={() => onLaunchChallenge("daily")}
                className="mt-4 bg-yellow-400 border-b-4 border-yellow-600 active:border-b-0 hover:bg-yellow-500 text-yellow-950 font-black py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transform active:translate-y-1 transition-all text-sm uppercase shadow-sm"
              >
                <Flame className="w-4 h-4 fill-current" /> Play Today (+50 XP)
              </button>
            </motion.div>

            {/* Practice Facts Sheets */}
            <motion.div
              whileHover={{ y: -4 }}
              className="bg-white border-3 border-gray-100 hover:border-blue-300 hover:shadow-md transition-transform rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="bg-blue-50 border border-blue-200 text-blue-700 px-2.5 py-1 rounded-lg text-xs font-black inline-block uppercase mb-3 flex items-center gap-1 w-max">
                  <BookOpen className="w-3.5 h-3.5" /> Study Lounge
                </div>
                <h4 className="text-lg font-black text-gray-800">Practice & Facts</h4>
                <p className="text-xs text-gray-500 mt-1">
                  Explore global geography sheets and master cultural fun facts with no game limits or stress.
                </p>
              </div>
              <button
                onClick={() => onNavigate("practice")}
                className="mt-4 bg-blue-500 border-b-4 border-blue-700 active:border-b-0 hover:bg-blue-600 text-white font-black py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transform active:translate-y-1 transition-all text-sm uppercase shadow-sm"
              >
                📚 Enter Lounge
              </button>
            </motion.div>

            {/* Geography & Cultures Quiz Mode */}
            <motion.div
              whileHover={{ y: -4 }}
              className="bg-white border-3 border-gray-100 hover:border-purple-300 hover:shadow-md transition-transform rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="bg-purple-100 border border-purple-200 text-purple-700 px-2.5 py-1 rounded-lg text-xs font-black inline-block uppercase mb-3 flex items-center gap-1 w-max">
                  <Brain className="w-3.5 h-3.5" /> Trivia Quiz
                </div>
                <h4 className="text-lg font-black text-gray-800">Culture & Geography</h4>
                <p className="text-xs text-gray-500 mt-1">
                  Think you know global landmarks? Test cultural trivia questions and display legendary badges.
                </p>
              </div>
              <button
                onClick={() => onNavigate("quiz")}
                className="mt-4 bg-purple-500 border-b-4 border-purple-700 active:border-b-0 hover:bg-purple-600 text-white font-black py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transform active:translate-y-1 transition-all text-sm uppercase shadow-sm"
              >
                🧠 Start Trivia
              </button>
            </motion.div>
          </div>

          {/* Epic Multiplayer Banner */}
          <div className="bg-amber-50 border-4 border-dashed border-amber-300 rounded-3xl p-5 flex flex-col sm:flex-row items-center gap-5 justify-between">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-amber-400 text-amber-950 rounded-2xl shadow">
                <Swords className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-bold text-amber-700 uppercase tracking-widest flex items-center gap-1">
                  <span>⚡️ NEW SEASON LIVE</span>
                  <span className="bg-red-500 text-white px-1.5 py-0.5 rounded text-[9px] font-extrabold animate-pulse">LIVE</span>
                </div>
                <h4 className="text-xl font-black text-gray-800">Real-Time Match Arena</h4>
                <p className="text-xs text-gray-600 max-w-sm">
                  Challenge random peers or invite real friends. Head-to-head live turns! First on gets the flag. 3 lives.
                </p>
              </div>
            </div>
            <button
              onClick={() => onNavigate("multiplayer")}
              className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-amber-950 border-b-4 border-amber-700 active:border-b-0 py-3 px-6 rounded-2xl font-black text-sm uppercase shadow-sm transform active:translate-y-1 transition-all"
            >
              👑 Enter Match Rooms
            </button>
          </div>
        </div>

        {/* Side Panel Friends & League */}
        <div className="space-y-6">
          <div className="bg-white border-3 border-gray-100 rounded-3xl p-5 space-y-4">
            <h3 className="font-extrabold text-lg text-gray-800 flex items-center gap-2">
              🏆 Friends Online
            </h3>

            {/* Quick Add Friend form */}
            <form onSubmit={handleCreateFriend} className="flex gap-2">
              <input
                type="text"
                name="friendName"
                placeholder="Search friend tag..."
                required
                className="flex-1 border-3 border-gray-100 focus:border-green-300 outline-none rounded-xl px-3 py-2 text-xs font-semibold"
              />
              <button
                type="submit"
                className="bg-green-400 border-b-3 border-green-600 text-white p-2.5 rounded-xl hover:bg-green-500 active:border-b-0 transform active:translate-y-0.5"
              >
                <UserPlus className="w-4 h-4" />
              </button>
            </form>

            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {friends.map((friend) => (
                <div
                  key={friend.uid}
                  className="flex items-center justify-between bg-gray-50 hover:bg-teal-50/45 p-3 rounded-2xl border border-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="relative">
                      <img
                        src={friend.avatarUrl}
                        alt={friend.displayName}
                        className="w-10 h-10 rounded-xl border-2 border-white shadow-sm object-cover"
                      />
                      <span
                        className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 border-2 border-white rounded-full ${
                          friend.isOnline ? "bg-green-500" : "bg-gray-400"
                        }`}
                      ></span>
                    </div>
                    <div>
                      <div className="text-xs font-black text-gray-800">{friend.displayName}</div>
                      <div className="text-[10px] text-gray-400 font-bold flex items-center gap-1">
                        <Flame className="w-3 h-3 fill-amber-500 text-amber-500" /> {friend.streak} day streak
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onInviteMultiplayer(friend)}
                    className="bg-amber-400 border-b-2 border-amber-600 active:border-b-0 hover:bg-amber-500 text-amber-950 px-2.5 py-1 text-[10px] font-black rounded-lg uppercase flex items-center gap-1 active:translate-y-0.5 transition-all shadow-sm"
                  >
                    <Swords className="w-3 h-3" /> Duel
                  </button>
                </div>
              ))}
              {friends.length === 0 && (
                <div className="text-xs text-gray-400 text-center py-4">No explorers added. Add your buddy above!</div>
              )}
            </div>
          </div>

          {/* Daily Streak Notification / Retention Tips Widget */}
          <div className="bg-gradient-to-br from-yellow-300 to-amber-400 p-5 rounded-3xl text-amber-950 space-y-3 relative overflow-hidden shadow-md">
            <Flame className="w-12 h-12 text-white/35 absolute -right-2 -bottom-2 rotate-12" />
            <h4 className="font-extrabold text-sm tracking-wide uppercase">Retention Boost</h4>
            <h5 className="font-black text-xl leading-snug">Don't lose your {profile.streak} Day Gold Streak!</h5>
            <p className="text-xs text-amber-900 font-semibold">
              Playing daily keeps your global placement climbing. Finish 1 quest today to extend the flame streak!
            </p>
            <div className="p-2 bg-white/20 backdrop-blur border border-white/20 rounded-xl text-[10px] font-bold">
              ⏰ Auto Streak reminders are enabled
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
