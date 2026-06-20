import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Trophy, RefreshCw, Crown, Search, Landmark, Sparkles, Award, Users, UserPlus } from "lucide-react";
import { LeaderboardEntry, UserProfile, Friend } from "../types";
import { fetchGlobalLeaderboard, getLocalLeaderboard, fetchAllUsers, loadFriends, addRealFriendDirectly } from "../lib/firebase";

interface LeaderboardAreaProps {
  profile: UserProfile;
}

export default function LeaderboardArea({ profile }: LeaderboardAreaProps) {
  const [currentTab, setCurrentTab] = useState<"leaderboard" | "social">("leaderboard");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [friendsList, setFriendsList] = useState<Friend[]>([]);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"xp" | "badges">("xp");

  useEffect(() => {
    loadScores();
  }, []);

  useEffect(() => {
    if (currentTab === "social") {
      const loadSocial = async () => {
        setLoading(true);
        const users = await fetchAllUsers();
        // Exclude dummy bot profiles to make directory accurate and authentic
        const cleaned = users.filter(u => !u.uid.startsWith("bot_"));
        setAllUsers(cleaned);
        const friends = await loadFriends(profile.uid);
        setFriendsList(friends);
        setLoading(false);
      };
      loadSocial();
    }
  }, [currentTab, profile.uid]);

  const loadScores = async () => {
    setLoading(true);
    const scores = await fetchGlobalLeaderboard();
    // Exclude bot entries from the leaderboard results
    const cleaned = scores.filter(s => !s.uid.startsWith("bot_"));
    setLeaderboard(cleaned);
    setLoading(false);
  };

  const handleAddNewFriend = async (targetUser: UserProfile) => {
    await addRealFriendDirectly(profile.uid, targetUser);
    const updatedFriends = await loadFriends(profile.uid);
    setFriendsList(updatedFriends);
    setActionSuccess(`Successfully connected with ${targetUser.displayName}!`);
    setTimeout(() => setActionSuccess(null), 3000);
  };

  const getSortedList = () => {
    let sorted = [...leaderboard];
    if (filter === "badges") {
      sorted.sort((a, b) => b.badgeCount - a.badgeCount);
    } else {
      sorted.sort((a, b) => b.xp - a.xp);
    }
    // Inject ranks
    return sorted.map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6" id="leaderboards_pane">
      
      {/* Core Tab Selector */}
      <div className="bg-white p-2 border-3 border-gray-100 rounded-3xl flex max-w-sm mx-auto shadow-sm">
        <button
          onClick={() => setCurrentTab("leaderboard")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 font-black text-xs rounded-2xl transition-all ${
            currentTab === "leaderboard"
              ? "bg-green-400 text-white shadow"
              : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
          }`}
        >
          <Trophy className="w-4 h-4" /> Global Leaderboard
        </button>
        <button
          onClick={() => setCurrentTab("social")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 font-black text-xs rounded-2xl transition-all ${
            currentTab === "social"
              ? "bg-green-400 text-white shadow"
              : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
          }`}
        >
          <Users className="w-4 h-4" /> Social Directory
        </button>
      </div>

      {currentTab === "leaderboard" && (
        <div className="space-y-6">
          {/* Top action header bar */}
          <div className="bg-white p-5 border-b border-gray-100 rounded-3xl shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4 animate-fadeIn">
            <div>
              <h2 className="text-2xl font-black text-gray-800 flex items-center gap-2">
                <Trophy className="w-7 h-7 text-yellow-500 fill-current animate-pulse" /> Elite Leaderboards
              </h2>
              <p className="text-xs text-gray-400 font-semibold mt-1">
                See how your geographic progress compares with other global travelers.
              </p>
            </div>

            <div className="flex gap-2">
              {/* Sorting style choice */}
              <div className="bg-gray-100 p-1 rounded-2xl flex shadow-inner">
                <button
                  onClick={() => setFilter("xp")}
                  className={`px-3.5 py-2 font-black text-xs rounded-xl transition-all ${
                    filter === "xp" ? "bg-white text-gray-850 shadow-sm" : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  ⚡️ Total XP
                </button>
                <button
                  onClick={() => setFilter("badges")}
                  className={`px-3.5 py-2 font-black text-xs rounded-xl transition-all ${
                    filter === "badges" ? "bg-white text-gray-850 shadow-sm" : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  🏅 Badges Index
                </button>
              </div>

              <button
                onClick={loadScores}
                className="p-2.5 bg-gray-50 text-gray-650 hover:bg-gray-150 border rounded-xl active:translate-y-0.5 transition-all cursor-pointer"
                title="Refresh statistics"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

      {loading ? (
        <div className="text-center py-12 space-y-3">
          <div className="animate-spin text-green-500 inline-block"><RefreshCw className="w-8 h-8" /></div>
          <div className="text-xs text-gray-400 font-extrabold uppercase">Gathering Elite Standings...</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {/* Top 3 podium display */}
          <div className="grid grid-cols-3 gap-3 pt-4 items-end max-w-lg mx-auto w-full">
            {/* Number 2 */}
            {getSortedList()[1] && (
              <div className="bg-white border-2 border-slate-100 hover:border-slate-350 p-4 rounded-3xl text-center shadow-sm space-y-2 h-max flex flex-col items-center">
                <div className="relative">
                  <img
                    src={getSortedList()[1].avatarUrl}
                    alt={getSortedList()[1].displayName}
                    className="w-14 h-14 rounded-2xl border-4 border-slate-300 shadow-md object-cover"
                  />
                  <span className="absolute -top-2.5 -right-1 bg-slate-300 text-slate-800 font-black rounded-lg px-1.5 py-0.5 text-[9px] shadow">2ND</span>
                </div>
                <div>
                  <div className="text-xs font-black truncate max-w-28 text-gray-800">{getSortedList()[1].displayName}</div>
                  <div className="text-[10px] text-gray-400 font-bold">{getSortedList()[1].xp} XP</div>
                </div>
              </div>
            )}

            {/* Winner (Number 1) */}
            {getSortedList()[0] && (
              <div className="bg-white border-4 border-yellow-300 hover:shadow-md p-5 rounded-3xl text-center shadow-md space-y-2.5 relative flex flex-col items-center">
                <Crown className="w-6 h-6 text-yellow-500 fill-current absolute -top-4" />
                <div className="relative">
                  <img
                    src={getSortedList()[0].avatarUrl}
                    alt={getSortedList()[0].displayName}
                    className="w-18 h-18 rounded-2xl border-4 border-yellow-400 shadow-lg object-cover"
                  />
                  <span className="absolute -top-2.5 -right-1 bg-yellow-400 text-yellow-950 font-black rounded-lg px-1.5 py-0.5 text-[9px] shadow-md">CHAMP</span>
                </div>
                <div>
                  <div className="text-sm font-black truncate max-w-28 text-gray-850">{getSortedList()[0].displayName}</div>
                  <div className="text-xs text-yellow-600 font-extrabold">{getSortedList()[0].xp} XP</div>
                </div>
              </div>
            )}

            {/* Number 3 */}
            {getSortedList()[2] && (
              <div className="bg-white border-2 border-amber-100 hover:border-amber-300 p-4 rounded-3xl text-center shadow-sm space-y-2 h-max flex flex-col items-center">
                <div className="relative">
                  <img
                    src={getSortedList()[2].avatarUrl}
                    alt={getSortedList()[2].displayName}
                    className="w-14 h-14 rounded-2xl border-4 border-amber-400/50 shadow-md object-cover"
                  />
                  <span className="absolute -top-2.5 -right-1 bg-amber-400/50 text-amber-900 font-black rounded-lg px-1.5 py-0.5 text-[9px] shadow">3RD</span>
                </div>
                <div>
                  <div className="text-xs font-black truncate max-w-28 text-gray-800">{getSortedList()[2].displayName}</div>
                  <div className="text-[10px] text-gray-400 font-bold">{getSortedList()[2].xp} XP</div>
                </div>
              </div>
            )}
          </div>

          {/* Complete Ranking List */}
          <div className="bg-white border-3 border-gray-100 rounded-3xl p-4 space-y-2.5">
            {getSortedList().map((user) => {
              const isCurrentUser = user.uid === profile.uid;
              return (
                <div
                  key={user.uid}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between transition-colors ${
                    isCurrentUser
                      ? "bg-green-50/55 border-green-300 ring-2 ring-green-100"
                      : "bg-white border-gray-50 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 text-center font-black text-xs text-gray-400">
                      #{user.rank}
                    </div>

                    <img
                      src={user.avatarUrl}
                      alt={user.displayName}
                      className="w-10 h-10 rounded-xl object-cover border shadow-sm"
                    />

                    <div>
                      <div className="text-xs font-black text-gray-800 flex items-center gap-1.5">
                        {user.displayName}
                        {isCurrentUser && (
                          <span className="bg-green-100 text-green-700 font-extrabold px-1.5 py-0.5 rounded text-[8px] tracking-wider uppercase">YOU</span>
                        )}
                      </div>
                      <div className="text-[10px] text-gray-400 font-bold">
                        Level {user.level} • {user.badgeCount} badges
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-mono text-xs font-black text-gray-700">
                      {filter === "badges" ? `${user.badgeCount} 🏅` : `${user.xp} XP`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
        </div>
      )}

      {currentTab === "social" && (
        <div className="space-y-4 animate-fadeIn" id="social_directory_explorer">
          {actionSuccess && (
            <div className="bg-green-100 border border-green-400 text-green-950 p-3.5 rounded-2xl text-xs font-bold text-center">
              🎉 {actionSuccess}
            </div>
          )}

          <div className="bg-white border-3 border-gray-100 rounded-3xl p-5 space-y-4">
            <div className="flex justify-between items-center bg-gray-50 p-4 rounded-2xl border border-gray-100">
              <span className="text-xs font-black text-gray-750 uppercase tracking-widest">
                📋 GLOBAL EXPLORER DIRECTORY
              </span>
              <span className="bg-purple-100 border border-purple-200 text-purple-700 px-2.5 py-0.5 rounded text-[10px] font-black">
                {allUsers.length} CITIZENS
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {allUsers.map((user) => {
                const isMe = user.uid === profile.uid;
                const isFriend = friendsList.some(f => f.uid === user.uid);
                
                return (
                  <div
                    key={user.uid}
                    className="p-4 bg-gray-50/50 hover:bg-gray-50 border border-gray-100 rounded-2xl flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={user.avatarUrl}
                        alt={user.displayName}
                        className="w-11 h-11 rounded-2xl border shadow-sm object-cover bg-white"
                      />
                      <div>
                        <div className="text-xs font-black text-gray-800 flex items-center gap-1">
                          {user.displayName}
                          {isMe && (
                            <span className="bg-green-100 text-green-700 text-[8px] font-black px-1 rounded uppercase">YOU</span>
                          )}
                        </div>
                        <div className="text-[10px] text-gray-400 font-bold mt-0.5">
                          Level {user.level} &bull; {user.xp} XP
                        </div>
                      </div>
                    </div>

                    {!isMe && (
                      <button
                        disabled={isFriend}
                        onClick={() => handleAddNewFriend(user)}
                        className={`text-[10px] font-black uppercase py-2 px-3 rounded-xl transition-all shadow-sm cursor-pointer ${
                          isFriend
                            ? "bg-emerald-50 text-emerald-600 border border-emerald-200"
                            : "bg-emerald-400 border-b-3 border-emerald-600 active:border-b-0 hover:bg-emerald-500 text-white transform active:translate-y-0.5"
                        }`}
                      >
                        {isFriend ? "✓ Friends" : "+ Add Friend"}
                      </button>
                    )}
                  </div>
                );
              })}

              {allUsers.length === 0 && (
                <div className="text-center py-10 text-xs text-gray-400 font-bold sm:col-span-2">
                  No other explorers registered yet. Get a buddy to join Globe Guessr!
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
