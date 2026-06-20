import React, { useState } from "react";
import { User, ShieldAlert, Award, Volume2, Save, HelpCircle, Coins, Sparkles, Check, Swords, Trophy } from "lucide-react";
import { UserProfile } from "../types";
import { AVATARS } from "../lib/firebase";

interface ProfileAreaProps {
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => void;
  onLoginGoogle?: () => void;
  onLogoutGoogle?: () => void;
}

export default function ProfileArea({ profile, onSaveProfile, onLoginGoogle, onLogoutGoogle }: ProfileAreaProps) {
  const [nick, setNick] = useState(profile.displayName);
  const [selectedAvatar, setSelectedAvatar] = useState(profile.avatarUrl);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = {
      ...profile,
      displayName: nick.trim() || profile.displayName,
      avatarUrl: selectedAvatar
    };
    onSaveProfile(updated);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6" id="profile_panel_root">
      {/* Visual Identity & Avatar Selector */}
      <div className="bg-white border-3 border-gray-100 rounded-3xl p-6 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Avatar Editor Form */}
        <div className="md:col-span-1 flex flex-col items-center text-center space-y-3 justify-center border-b md:border-b-0 md:border-r border-gray-100 pb-6 md:pb-0 md:pr-6">
          <img
            src={selectedAvatar}
            alt="Current profile selection"
            className="w-24 h-24 rounded-3xl border-4 border-green-400 shadow object-cover"
          />
          <h3 className="font-extrabold text-sm text-gray-500 uppercase">Change Avatar</h3>

          {/* Quick Select Grid */}
          <div className="grid grid-cols-3 gap-2">
            {AVATARS.map((avatar, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedAvatar(avatar)}
                className={`rounded-xl overflow-hidden border-3 transition-transform hover:scale-105 ${
                  selectedAvatar === avatar ? "border-green-400 scale-102" : "border-transparent"
                }`}
              >
                <img src={avatar} className="w-10 h-10 object-cover" alt="Avatar choice" />
              </button>
            ))}
          </div>
        </div>

        {/* Credentials Editor Form */}
        <form onSubmit={handleUpdate} className="md:col-span-2 space-y-4">
          <h3 className="font-black text-lg text-gray-800">Customize Profile</h3>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-gray-400 uppercase">Player Nickname</label>
            <input
              type="text"
              value={nick}
              onChange={(e) => setNick(e.target.value.substring(0, 20))}
              required
              placeholder="Explorer Tag"
              className="w-full text-sm border-3 border-gray-150 focus:border-green-400 outline-none rounded-xl px-3.5 py-3 font-semibold transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="bg-gray-50 p-3 rounded-2xl border border-gray-100">
              <div className="text-[10px] font-bold text-gray-400 uppercase">Level Rank</div>
              <div className="text-lg font-black text-gray-800 leading-tight">Level {profile.level}</div>
            </div>
            <div className="bg-gray-50 p-3 rounded-2xl border border-gray-100">
              <div className="text-[10px] font-bold text-gray-400 uppercase">Total XP</div>
              <div className="text-lg font-black text-gray-800 leading-tight">{profile.xp} XP</div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3">
            {saveSuccess ? (
              <span className="text-xs text-green-600 font-bold flex items-center gap-1 bg-green-50 px-3 py-1.5 rounded-xl">
                <Check className="w-4 h-4 text-green-500" /> Changes persisted successfully!
              </span>
            ) : (
              <span></span>
            )}

            <button
              type="submit"
              className="bg-green-400 border-b-4 border-green-600 hover:bg-green-500 text-white font-black py-2.5 px-6 rounded-xl text-xs uppercase shadow flex items-center gap-1.5 transform active:translate-y-0.5 active:border-b-0 transition-all ml-auto"
            >
              <Save className="w-4 h-4" /> Save Details
            </button>
          </div>
        </form>
      </div>

      {/* Firebase Accounts Integration Option */}
      <div className="bg-white border-3 border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-extrabold text-lg text-gray-800 flex items-center gap-1.5">
            🔑 Cloud Sync & Account
          </h3>
          <p className="text-xs text-gray-400 mt-1 font-semibold flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-yellow-500 animate-pulse" /> Google Account progress synchronization to maintain streaks across multiple devices.
          </p>
        </div>

        <div className="bg-emerald-50/45 border-2 border-emerald-100/70 p-4.5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl select-none">☁️</span>
            <div className="space-y-0.5">
              <div className="text-xs font-black text-gray-800">
                {profile.uid.startsWith("local_") ? "Offline Guest Mode active" : "Cloud Account Synced"}
              </div>
              <p className="text-[11px] text-gray-500 font-semibold leading-relaxed">
                {profile.uid.startsWith("local_") 
                  ? "Changes are stored locally. Connect your account to enable Cloud matchmaking and global rankings."
                  : `Successfully authenticated! Your progress is securely synchronized. UID: ${profile.uid.substring(0, 8)}...`}
              </p>
            </div>
          </div>

          {profile.uid.startsWith("local_") ? (
            <button
              type="button"
              onClick={onLoginGoogle}
              className="bg-emerald-500 border-b-4 border-emerald-700 hover:bg-emerald-600 text-white font-black py-2.5 px-4.5 rounded-xl text-[11px] uppercase shadow-sm flex items-center gap-1.5 transform active:translate-y-0.5 active:border-b-0 transition-all shrink-0 cursor-pointer"
            >
              <Coins className="w-4 h-4 text-emerald-200" /> Sign In with Google
            </button>
          ) : (
            <button
              type="button"
              onClick={onLogoutGoogle}
              className="bg-red-500 border-b-4 border-red-700 hover:bg-red-600 text-white font-black py-2.5 px-4.5 rounded-xl text-[11px] uppercase shadow-sm flex items-center gap-1.5 transform active:translate-y-0.5 active:border-b-0 transition-all shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          )}
        </div>
      </div>

      {/* Gladiator Match History showcase */}
      <div className="bg-white border-3 border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-extrabold text-lg text-gray-800 flex items-center gap-1.5">
            <Swords className="w-5 h-5 text-gray-600 animate-pulse" /> Duel Match History
          </h3>
          <p className="text-xs text-gray-400 mt-1 font-semibold">
            Recent high-stakes multiplayer arena duels and active status records.
          </p>
        </div>

        <div className="space-y-3">
          {profile.matchHistory && profile.matchHistory.length > 0 ? (
            profile.matchHistory.map((item, idx) => {
              const win = item.outcome === "victory";
              const loss = item.outcome === "defeat";

              let outcomeBadgeStyle = "bg-gray-100 text-gray-700";
              let outcomeLabel = "DRAW";
              if (win) {
                outcomeBadgeStyle = "bg-green-100 text-green-800 border border-green-200";
                outcomeLabel = "VICTORY";
              } else if (loss) {
                outcomeBadgeStyle = "bg-rose-100 text-rose-800 border border-rose-200";
                outcomeLabel = "DEFEAT";
              }

              return (
                <div
                  key={item.matchId || idx}
                  className="p-3.5 bg-gray-50/50 border border-gray-100 hover:border-gray-200 rounded-2xl flex items-center justify-between gap-4 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={item.opponentAvatar}
                      alt={item.opponentName}
                      className="w-10 h-10 rounded-xl object-cover bg-gray-100 border border-gray-200"
                    />
                    <div>
                      <div className="text-xs font-black text-gray-800 flex items-center gap-1">
                        vs. {item.opponentName}
                      </div>
                      <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                        {new Date(item.playedAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5">
                    <div className="text-right">
                      <div className="text-[10px] font-bold text-gray-400 uppercase">Score</div>
                      <div className="text-xs font-black text-gray-700">
                        {item.yourScore} - {item.opponentScore}
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 text-[10px] font-black rounded-lg ${outcomeBadgeStyle}`}>
                      {outcomeLabel}
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-8 text-xs text-gray-400 font-bold bg-gray-50/40 rounded-2xl border border-dashed border-gray-150">
              No arena battles reported yet. Hop over to the Match Arena to challenge bots or friends!
            </div>
          )}
        </div>
      </div>

      {/* Past Quiz Attempts history */}
      <div className="bg-white border-3 border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-extrabold text-lg text-gray-800 flex items-center gap-1.5">
            <Trophy className="w-5 h-5 text-purple-600" /> Past Quiz Attempts
          </h3>
          <p className="text-xs text-gray-400 mt-1 font-semibold">
            History of past trivia quiz attempts, scores, and answer accuracy records.
          </p>
        </div>

        <div className="space-y-3">
          {profile.quizHistory && profile.quizHistory.length > 0 ? (
            profile.quizHistory.map((item, idx) => {
              const perfect = item.correctAnswers === item.totalQuestions;
              return (
                <div
                  key={item.id || idx}
                  className="p-3.5 bg-gray-50/50 border border-gray-100 hover:border-purple-200 rounded-2xl flex items-center justify-between gap-4 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${
                      perfect ? "bg-yellow-100 text-yellow-700" : "bg-purple-100 text-purple-700"
                    }`}>
                      {perfect ? "🏆" : "🧠"}
                    </div>
                    <div>
                      <div className="text-xs font-black text-gray-800 flex items-center gap-1">
                        Quiz Crusade Run
                        {perfect && (
                          <span className="bg-yellow-100 border border-yellow-200 text-yellow-800 px-1.5 py-0.2 text-[8px] font-black rounded">
                            PERFECT
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-gray-400 font-semibold mt-0.5">
                        {new Date(item.playedAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-[10px] font-bold text-gray-400 uppercase">Correct</div>
                      <div className="text-xs font-black text-gray-700">
                        {item.correctAnswers} / {item.totalQuestions}
                      </div>
                    </div>

                    <div className="text-right border-l border-gray-150 pl-4 h-8 flex flex-col justify-center">
                      <div className="text-[10px] font-bold text-gray-400 uppercase">Score</div>
                      <div className="text-xs font-black text-purple-600">
                        {item.score} pts
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-8 text-xs text-gray-400 font-bold bg-gray-50/40 rounded-2xl border border-dashed border-gray-150">
              No quiz runs recorded yet. Head over to the Trivia Quiz in the lounge to test your geo-culture trivia!
            </div>
          )}
        </div>
      </div>

      {/* Badges and Achievements showcase section */}
      <div className="bg-white border-3 border-gray-100 rounded-3xl p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-extrabold text-lg text-gray-800 flex items-center gap-1.5">
            🏅 Unlocked Achievements
          </h3>
          <p className="text-xs text-gray-400 mt-1 font-semibold">
            Rare medals earned through quiz crusade multiplier runs and high ratings.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {profile.badges.map((badge) => (
            <div
              key={badge.id}
              className="p-4 bg-yellow-50/20 border-2 border-yellow-300 rounded-2xl flex items-start gap-4 shadow-sm"
            >
              <div className="bg-yellow-400 text-amber-950 p-3 rounded-xl text-2xl font-black">
                {badge.icon}
              </div>
              <div className="space-y-1">
                <div className="text-xs font-black text-gray-800">{badge.name}</div>
                <p className="text-[11px] text-gray-500 font-semibold">{badge.description}</p>
                <div className="text-[9px] text-yellow-700 font-bold">
                  Unlocked on {new Date(badge.unlockedAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}

          {profile.badges.length === 0 && (
            <div className="sm:col-span-2 text-center py-8 text-xs text-gray-400 font-bold">
              No trophies claimed yet. Complete standard quizzes and get high scores to display badges!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
