import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Swords, Copy, Share2, Flame, RefreshCcw, HelpCircle, ArrowLeft, Heart, Skull, Hourglass, Zap, User, Star } from "lucide-react";
import { MultiplayerMatch, UserProfile, Country, MatchHistoryEntry } from "../types";
import { countries } from "../data/countries";
import {
  hostMultiplayerLobby,
  joinMultiplayerMatch,
  postMatchStateUpdate,
  listenToMatchRealtime,
  makeMultiplayerOpponentBot,
  fetchWaitingMatches,
  AVATARS
} from "../lib/firebase";
import sounds from "../lib/audio";

export function ConfettiExplosion() {
  const colors = ["#10B981", "#3B82F6", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6"];
  const particles = Array.from({ length: 60 }).map((_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const distance = 40 + Math.random() * 200;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance - 50; // shift up
    const rotation = Math.random() * 360;
    const color = colors[Math.floor(Math.random() * colors.length)];
    const size = 6 + Math.random() * 10;
    return {
      id: i,
      x,
      y,
      rotation,
      color,
      size,
      delay: Math.random() * 0.2,
      duration: 1.5 + Math.random() * 2
    };
  });

  return (
    <div className="absolute inset-0 pointer-events-none overflow-visible flex items-center justify-center z-50">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 0.5 }}
          animate={{
            x: p.x,
            y: [0, p.y - 80, p.y + 350],
            rotate: [0, p.rotation, p.rotation * 3],
            opacity: [1, 1, 0]
          }}
          transition={{
            duration: p.duration,
            ease: "easeOut",
            delay: p.delay
          }}
          className="absolute rounded-sm"
          style={{
            width: p.size,
            height: p.size * (0.4 + Math.random() * 1.5),
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  );
}

interface MultiplayerAreaProps {
  profile: UserProfile;
  initialMatchId?: string; // from url query parameters
  onExit: () => void;
  onSaveProfile: (profile: UserProfile) => void;
}

export default function MultiplayerArea({
  profile,
  initialMatchId,
  onExit,
  onSaveProfile
}: MultiplayerAreaProps) {
  const [matchId, setMatchId] = useState<string | null>(initialMatchId || null);
  const [match, setMatch] = useState<MultiplayerMatch | null>(null);
  const [copied, setCopied] = useState(false);
  const [options, setOptions] = useState<string[]>([]);
  const [verdict, setVerdict] = useState<{ isCorrect: boolean; ans: string } | null>(null);
  const [timer, setTimer] = useState(15);
  const [shaking, setShaking] = useState(false);
  const [waitingLabs, setWaitingLabs] = useState<MultiplayerMatch[]>([]);
  const [loadingLobbies, setLoadingLobbies] = useState(false);

  const refreshLobbies = async () => {
    setLoadingLobbies(true);
    const labs = await fetchWaitingMatches();
    // Exclude matches hosted by our own profile so matchmaking lists others
    const filtered = labs.filter(l => l.hostId !== profile.uid);
    setWaitingLabs(filtered);
    setLoadingLobbies(false);
  };

  useEffect(() => {
    if (!matchId) {
      refreshLobbies();
    }
  }, [matchId]);

  const profileRef = useRef(profile);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  // Active turn subscription
  useEffect(() => {
    if (!matchId) return;

    const unsub = listenToMatchRealtime(matchId, (updatedMatch) => {
      setMatch(updatedMatch);

      // Seed options if they changed or are empty
      if (updatedMatch.status === "active" && updatedMatch.currentCountryCode) {
        const target = countries.find(c => c.code === updatedMatch.currentCountryCode);
        if (target) {
          // Generate 4 randomized choices
          const others = countries.filter(c => c.code !== target.code);
          const shuffledOthers = [...others].sort(() => 0.5 - Math.random());
          const distractors = shuffledOthers.slice(0, 3).map(c => c.name);
          const choices = [...distractors, target.name].sort(() => 0.5 - Math.random());
          setOptions(choices);
        }
      }

      // Record matchmaking histories and trophy awards reactively on finished matches
      if (updatedMatch.status === "completed") {
        const curProfile = profileRef.current;
        const isHost = updatedMatch.hostId === curProfile.uid;
        const exists = curProfile.matchHistory?.some(m => m.matchId === updatedMatch.id);
        if (!exists) {
          const opponentName = isHost 
            ? (updatedMatch.guestName || "Opponent") 
            : updatedMatch.hostName;
          const opponentAvatar = isHost 
            ? (updatedMatch.guestAvatar || AVATARS[1]) 
            : updatedMatch.hostAvatar;
          
          let outcome: "victory" | "defeat" | "draw" = "draw";
          if (updatedMatch.winnerId === curProfile.uid) {
            outcome = "victory";
          } else if (updatedMatch.winnerId) {
            outcome = "defeat";
          }

          const entry: MatchHistoryEntry = {
            matchId: updatedMatch.id,
            opponentName,
            opponentAvatar,
            outcome,
            yourScore: isHost ? updatedMatch.hostScore : updatedMatch.guestScore,
            opponentScore: isHost ? updatedMatch.guestScore : updatedMatch.hostScore,
            playedAt: new Date().toISOString()
          };

          const clone = { ...curProfile };
          clone.gamesPlayed = (clone.gamesPlayed || 0) + 1;
          clone.matchHistory = [entry, ...(clone.matchHistory || [])].slice(0, 15);

          // Add rewards if you are the winner!
          if (updatedMatch.winnerId === curProfile.uid) {
            clone.xp += 200;
            clone.coins += 50;

            const matchBadges = [...clone.badges];
            if (!matchBadges.some(b => b.id === "gladiator")) {
              matchBadges.push({
                id: "gladiator",
                name: "Flag Gladiator ⚔️",
                description: "Won a high-stakes head-to-head multiplayer duel!",
                icon: "⚔️",
                unlockedAt: new Date().toISOString()
              });
            }
            clone.badges = matchBadges;
          }

          onSaveProfile(clone);
        }
      }
    });

    return () => unsub();
  }, [matchId]);

  // Keyboard shortcut listeners for active turn answers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!match || match.status !== "active" || !isOurTurn() || verdict) return;
      
      if (e.key === "1") {
        e.preventDefault();
        if (options[0]) handleMultipeChoice(options[0]);
      } else if (e.key === "2") {
        e.preventDefault();
        if (options[1]) handleMultipeChoice(options[1]);
      } else if (e.key === "3") {
        e.preventDefault();
        if (options[2]) handleMultipeChoice(options[2]);
      } else if (e.key === "4") {
        e.preventDefault();
        if (options[3]) handleMultipeChoice(options[3]);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [match, options, verdict]);

  // Turn timer loop
  useEffect(() => {
    if (!match || match.status !== "active") return;

    setTimer(15);
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleTimeOut();
          return 0;
        }

        // Play countdown sound effects for intense gameplay!
        if (soundIsOurs()) {
          if (prev <= 5) {
            sounds.playHurry();
          } else {
            sounds.playTick();
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [match?.currentTurn, match?.currentCountryCode, match?.roundNumber]);

  const soundIsOurs = (): boolean => {
    if (!match) return false;
    const isHost = match.hostId === profile.uid;
    const isOurTurn = (isHost && match.currentTurn === "host") || (!isHost && match.currentTurn === "guest");
    return isOurTurn;
  };

  const isOurTurn = (): boolean => {
    if (!match) return false;
    const isHost = match.hostId === profile.uid;
    return (isHost && match.currentTurn === "host") || (!isHost && match.currentTurn === "guest");
  };

  const handleTimeOut = async () => {
    if (!match || !isOurTurn()) return;

    sounds.playIncorrect();
    setShaking(true);
    setTimeout(() => setShaking(false), 560);

    const isHost = match.hostId === profile.uid;
    const updated = { ...match };

    if (isHost) {
      updated.hostLives = Math.max(0, updated.hostLives - 1);
    } else {
      updated.guestLives = Math.max(0, updated.guestLives - 1);
    }

    updated.lastActionMessage = `⏰ ${isHost ? match.hostName : match.guestName} timed out on their turn!`;

    checkGameOver(updated);
  };

  const createLobby = async () => {
    const freshId = await hostMultiplayerLobby(profile);
    setMatchId(freshId);
  };

  const joinLobby = async (targetId: string) => {
    try {
      const joined = await joinMultiplayerMatch(targetId, profile);
      setMatchId(targetId);
      setMatch(joined);
      sounds.playJoined();
    } catch (e) {
      alert("Match session might have expired or is filled!");
    }
  };

  const activateMatchSeed = async (liveMatch: MultiplayerMatch) => {
    const updated = { ...liveMatch };
    const randCountry = countries[Math.floor(Math.random() * countries.length)];
    updated.currentCountryCode = randCountry.code;
    updated.status = "active";
    updated.roundNumber = 1;
    await postMatchStateUpdate(updated);
  };

  const copyInviteLink = () => {
    if (!matchId) return;
    const dynamicLink = `${window.location.origin}${window.location.pathname}?matchId=${matchId}`;
    navigator.clipboard.writeText(dynamicLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMultipeChoice = async (guess: string) => {
    if (!match || !isOurTurn() || verdict) return;

    const target = countries.find(c => c.code === match.currentCountryCode);
    if (!target) return;

    const correct = guess.toLowerCase() === target.name.toLowerCase();
    const isHost = match.hostId === profile.uid;
    const opponentName = isHost ? (match.guestName || "Opponent") : match.hostName;
    const selfName = isHost ? match.hostName : (match.guestName || "You");

    const updated = { ...match };

    if (correct) {
      sounds.playCorrect();
      setVerdict({ isCorrect: true, ans: target.name });
      
      if (isHost) {
        updated.hostScore += 1;
      } else {
        updated.guestScore += 1;
      }
      updated.lastActionMessage = `🔥 Perfect! ${selfName} correctly solved ${target.name}!`;

      // Gain small instant game booster XP
      const boostedProfile = { ...profile };
      boostedProfile.xp += 10;
      onSaveProfile(boostedProfile);
    } else {
      sounds.playIncorrect();
      setShaking(true);
      setTimeout(() => setShaking(false), 560);
      setVerdict({ isCorrect: false, ans: target.name });

      if (isHost) {
        updated.hostLives = Math.max(0, updated.hostLives - 1);
      } else {
        updated.guestLives = Math.max(0, updated.guestLives - 1);
      }
      updated.lastActionMessage = `❌ Incorrect! ${selfName} guessed wrong on the flag!`;
    }

    setTimeout(async () => {
      setVerdict(null);
      // Turn swap index
      updated.currentTurn = isHost ? "guest" : "host";
      updated.roundNumber += 1;
      
      // Randomize next country flag
      const nextArr = countries.filter(c => c.code !== match.currentCountryCode);
      const nextTar = nextArr[Math.floor(Math.random() * nextArr.length)];
      updated.currentCountryCode = nextTar.code;

      checkGameOver(updated);
    }, 2400);
  };

  const checkGameOver = async (game: MultiplayerMatch) => {
    if (game.hostLives <= 0 || game.guestLives <= 0) {
      game.status = "completed";
      const hostIsLoser = game.hostLives <= 0;
      game.winnerId = hostIsLoser ? game.guestId : game.hostId;
      const winnerName = hostIsLoser ? game.guestName : game.hostName;
      game.lastActionMessage = `👑 GAME OVER! ${winnerName} takes absolute flag victory!`;

      // Reward matches champion profile (handled in subscription listener instead)
    }
    await postMatchStateUpdate(game);
  };

  const inviteStandardBot = () => {
    if (!match) return;
    makeMultiplayerOpponentBot(match, "Duo Bot 🦉");
    // Start match game selection
    setTimeout(() => {
      if (match) activateMatchSeed(match);
    }, 1200);
  };

  const handleBotAutoTurn = () => {
    if (!match || match.status !== "active" || isOurTurn() || verdict) return;

    // Simulate opponent action within 3.5 seconds
    const timeout = setTimeout(async () => {
      const target = countries.find(c => c.code === match.currentCountryCode);
      if (!target) return;

      const botAccuracy = match.guestName?.includes("🦉") ? 0.78 : 0.65;
      const selectCorrect = Math.random() < botAccuracy;
      const isBotHost = match.hostId === "bot_duo_1"; // Bot usually Guest/Opponent

      const updated = { ...match };
      const selfName = match.guestName || "Opponent Bot";

      if (selectCorrect) {
        sounds.playCorrect();
        if (isBotHost) {
          updated.hostScore += 1;
        } else {
          updated.guestScore += 1;
        }
        updated.lastActionMessage = `🤖 ${selfName} identified ${target.name} with robotic precision!`;
      } else {
        sounds.playIncorrect();
        if (isBotHost) {
          updated.hostLives = Math.max(0, updated.hostLives - 1);
        } else {
          updated.guestLives = Math.max(0, updated.guestLives - 1);
        }
        updated.lastActionMessage = `❌ ${selfName} failed to recognize the flag!`;
      }

      // Turn transition
      updated.currentTurn = isBotHost ? "guest" : "host";
      updated.roundNumber += 1;

      const nextArr = countries.filter(c => c.code !== match.currentCountryCode);
      const nextTar = nextArr[Math.floor(Math.random() * nextArr.length)];
      updated.currentCountryCode = nextTar.code;

      checkGameOver(updated);
    }, 4500);

    return () => clearTimeout(timeout);
  };

  // Bot trigger runner loop
  useEffect(() => {
    const opponentIsBot = match?.guestId === "bot_duo_1" || match?.hostId === "bot_duo_1";
    if (opponentIsBot) {
      return handleBotAutoTurn();
    }
  }, [match?.currentTurn, match?.status]);

  return (
    <div className="max-w-xl mx-auto space-y-6" id="multiplayer_battle_chamber">
      {!matchId && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border-4 border-amber-400 rounded-3xl p-6 shadow-md text-center space-y-6"
        >
          <div className="mx-auto w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center animate-bounce">
            <Swords className="w-10 h-10" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl font-black text-gray-800">Multiplayer Match Arena</h2>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              Real-time flag-solving duels against active players. Fast paces, 3 lives each, dynamic clock ticks.
            </p>
          </div>

          {/* Quick instructions panel */}
          <div className="bg-amber-50 rounded-2xl p-4 text-left border border-amber-100 space-y-2 text-xs font-semibold text-amber-900">
            <div className="flex items-center gap-1">⚡️ How to Duel:</div>
            <ul className="list-disc pl-4 space-y-0.5">
              <li>Create a Match Lobby and share the link, or join an active live room below!</li>
              <li>When they join the duel space, the battle instantly launches.</li>
              <li>You can also practice instantly by inviting the AI Duo Bot.</li>
            </ul>
          </div>

          {/* Online Matchmaking Board */}
          <div className="space-y-3 text-left">
            <div className="flex justify-between items-center bg-gray-50 p-2.5 rounded-2xl border border-gray-100">
              <span className="text-[10px] font-black tracking-widest text-amber-800 uppercase flex items-center gap-1">
                ⚔️ Live Matchmaking Board
              </span>
              <button
                onClick={refreshLobbies}
                disabled={loadingLobbies}
                className="text-[9px] font-black text-gray-500 hover:text-gray-850 bg-white shadow-sm border border-gray-200 py-1 px-2.5 rounded-lg flex items-center gap-1 cursor-pointer transition-all"
              >
                <RefreshCcw className={`w-2.5 h-2.5 ${loadingLobbies ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>

            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {waitingLabs.length > 0 ? (
                waitingLabs.map((l) => (
                  <div
                    key={l.id}
                    className="p-3 bg-amber-50/20 border border-amber-200/50 hover:border-amber-300 rounded-2xl flex items-center justify-between gap-3 transition-all shadow-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={l.hostAvatar || AVATARS[0]}
                        alt={l.hostName}
                        className="w-9 h-9 rounded-xl object-cover bg-white border border-gray-150 shadow-sm"
                      />
                      <div>
                        <div className="text-xs font-black text-gray-800 truncate max-w-44">{l.hostName}</div>
                        <span className="text-[9px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-black uppercase mt-0.5 inline-block">OPEN DUEL</span>
                      </div>
                    </div>

                    <button
                      onClick={() => joinLobby(l.id)}
                      className="bg-amber-500 hover:bg-amber-600 text-amber-950 font-black px-3.5 py-1.5 text-[10px] rounded-xl uppercase shadow-sm cursor-pointer border-b-2 border-amber-700 active:border-b-0 active:translate-y-0.5 transition-all"
                    >
                      ⚔️ Duel
                    </button>
                  </div>
                ))
              ) : (
                <div className="text-center py-5 text-[11px] text-gray-400 font-bold bg-gray-50/30 rounded-2xl border border-dashed border-gray-150 leading-relaxed px-4">
                  No active waiting rooms. Host a match below to list your game, or play against the practice AI bot!
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <button
              onClick={onExit}
              className="flex-1 border-3 border-gray-150 py-3 rounded-2xl font-bold hover:border-gray-200 text-xs uppercase"
            >
              Back to Lounge
            </button>
            <button
              onClick={createLobby}
              className="flex-1 bg-amber-500 border-b-4 border-amber-700 hover:bg-amber-600 text-amber-950 font-black py-3 rounded-2xl text-xs uppercase shadow-sm flex items-center justify-center gap-1.5 transform active:translate-y-0.5 active:border-b-0 transition-all"
            >
              🎮 Host New Match
            </button>
          </div>
        </motion.div>
      )}

      {matchId && match?.status === "waiting" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white border-4 border-dashed border-amber-300 rounded-3xl p-6 text-center space-y-6"
        >
          <div className="space-y-1">
            <h2 className="text-xl font-black text-gray-850">Waiting for Opponent...</h2>
            <p className="text-xs text-gray-400 font-bold">Your lobby is live. Invite someone to challenge!</p>
          </div>

          {/* Share mechanics card */}
          <div className="bg-gray-50 p-4 rounded-2xl border border-gray-150 space-y-3">
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">Copy Duel Invite Link</span>
            <div className="flex gap-2 bg-white p-2 rounded-xl border border-gray-100 items-center justify-between">
              <span className="text-[10px] font-bold text-gray-400 select-all truncate pl-1 max-w-xs">
                {`${window.location.origin}${window.location.pathname}?matchId=${matchId}`}
              </span>
              <button
                onClick={copyInviteLink}
                className="bg-amber-400 hover:bg-amber-500 text-amber-950 text-[10px] font-extrabold px-3 py-1.5 rounded-lg flex items-center gap-1 shrink-0"
              >
                {copied ? "Copied! ✓" : "Copy Link"}
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={inviteStandardBot}
              className="flex-1 bg-amber-100 hover:bg-amber-200 text-amber-950 font-black py-3 rounded-2xl text-xs uppercase"
            >
              🤖 Practice Against Bot
            </button>
            <button
              onClick={() => { setMatchId(null); setMatch(null); }}
              className="flex-1 border-3 border-gray-150 py-3 rounded-2xl font-bold hover:border-gray-200 text-xs uppercase text-gray-500"
            >
              Cancel Lobby
            </button>
          </div>
        </motion.div>
      )}

      {matchId && match && match.status === "active" && (
        <div className={`space-y-4 ${shaking ? "animate-shake" : ""}`}>
          
          {/* Real-time Head-To-Head HUD */}
          <div className="bg-white border-3 border-gray-100 rounded-3xl p-4 shadow flex justify-between items-center relative">
            {/* Host Section */}
            <div className="flex items-center gap-3 w-5/12">
              <img
                src={match.hostAvatar}
                alt={match.hostName}
                className={`w-11 h-11 rounded-xl object-cover border-2 ${match.currentTurn === "host" ? "border-amber-400 scale-102" : "border-transparent"}`}
              />
              <div className="truncate">
                <div className="text-xs font-black text-gray-805 truncate">{match.hostName}</div>
                <div className="flex gap-0.5 mt-0.5">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < match.hostLives ? "fill-red-500 text-red-500" : "text-gray-200 fill-gray-200"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[9px] text-gray-400 font-bold block mt-0.5">Solved: {match.hostScore}</span>
              </div>
            </div>

            {/* Duel Indicator & Timer */}
            <div className="w-2/12 flex flex-col items-center justify-center text-center">
              <span className="bg-yellow-50 text-amber-900 border border-yellow-200 px-2 py-0.5 rounded text-[8px] font-extrabold uppercase animate-pulse">
                ROUND {match.roundNumber}
              </span>
              <div className={`text-xl font-extrabold mt-1 font-mono tracking-tighter ${timer <= 5 ? "text-rose-600 scale-105" : "text-gray-700"}`}>
                ⏱️ {timer}s
              </div>
            </div>

            {/* Guest Section */}
            <div className="flex items-center gap-3 w-5/12 justify-end text-right">
              <div className="truncate text-right">
                <div className="text-xs font-black text-gray-850 truncate">{match.guestName || "Opponent"}</div>
                <div className="flex gap-0.5 justify-end mt-0.5">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < match.guestLives ? "fill-red-500 text-red-500" : "text-gray-200 fill-gray-200"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[9px] text-gray-400 font-bold block mt-0.5">Solved: {match.guestScore}</span>
              </div>
              <img
                src={match.guestAvatar || AVATARS[1]}
                alt={match.guestName}
                className={`w-11 h-11 rounded-xl object-cover border-2 ${match.currentTurn === "guest" ? "border-amber-400 scale-102" : "border-transparent"}`}
              />
            </div>
          </div>

          {/* Action announcement feed message */}
          <div className="bg-gray-900 text-gray-200 text-center py-2 px-4 rounded-xl text-[10px] font-bold tracking-wider uppercase shadow-inner">
            💬 {match.lastActionMessage}
          </div>

          {/* Flag Challenge Field */}
          <div className="bg-white border-3 border-gray-100 rounded-3xl p-5 shadow text-center space-y-4">
            <div className="flex justify-between items-center text-[10px] font-black uppercase text-gray-400">
              <span>BATTLEBOARD</span>
              <span className="text-amber-500">
                {isOurTurn() ? "👉 YOUR TURN TO ACTION" : "⏳ OPPO'S TURN TO ACTION"}
              </span>
            </div>

            {/* High-res Flag challenge image */}
            <div className="mx-auto max-w-xs rounded-xl overflow-hidden shadow-md border-3 border-gray-150">
              <img
                src={`https://flagcdn.com/w640/${match.currentCountryCode}.png`}
                alt="Active Battle Flag"
                referrerPolicy="no-referrer"
                className="w-full h-36 md:h-44 object-cover"
              />
            </div>

            {/* Answer Options Multi-choice Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              {options.map((option, idx) => {
                const isSelected = verdict && option === verdict.ans;
                let optStyle = "border-gray-150 hover:bg-gray-50 active:translate-y-0.5 disabled:bg-gray-50/50";
                
                if (verdict) {
                  if (isSelected) {
                    optStyle = verdict.isCorrect
                      ? "bg-emerald-100 border-emerald-400 text-emerald-950 font-black"
                      : "bg-rose-100 border-rose-400 text-rose-950 font-black scale-98";
                  } else {
                    optStyle = "opacity-40 border-gray-100";
                  }
                } else if (!isOurTurn()) {
                  optStyle = "opacity-60 border-gray-100 cursor-not-allowed";
                }

                return (
                  <button
                    key={idx}
                    disabled={!isOurTurn() || !!verdict}
                    onClick={() => handleMultipeChoice(option)}
                    className={`border-3 bg-white p-3 text-xs font-black rounded-xl text-gray-750 transition-all text-left ${optStyle}`}
                  >
                    <span className="text-[10px] text-gray-400 mr-1 font-bold">{idx + 1}.</span> {option}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {matchId && match && match.status === "completed" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative overflow-visible bg-white border-4 border-emerald-400 rounded-3xl p-6 shadow-md text-center space-y-6"
        >
          {/* Confetti burst explosion visual */}
          <ConfettiExplosion />

          <div className="mx-auto w-16 h-16 bg-yellow-100 text-yellow-600 rounded-2xl flex items-center justify-center relative z-10">
            <Star className="w-10 h-10 fill-current" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-2xl font-black text-gray-805">Gladiator Game Over!</h2>
            <p className="text-sm text-gray-500 font-semibold leading-relaxed">
              Whichever player stood strong taking 3 lives has claimed the match throne!
            </p>
          </div>

          <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl text-left space-y-2">
            <div className="text-[10px] text-gray-400 uppercase font-black">Score Outcomes</div>
            <div className="text-xs font-black text-gray-700 flex justify-between">
              <span>{match.hostName} Score:</span>
              <span>{match.hostScore} correct</span>
            </div>
            <div className="text-xs font-black text-gray-700 flex justify-between">
              <span>{match.guestName || "Opponent"} Score:</span>
              <span>{match.guestScore} correct</span>
            </div>
          </div>

          {match.winnerId === profile.uid && (
            <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-3 text-left flex items-center gap-3">
              <Zap className="text-yellow-500 w-5 h-5 fill-current shrink-0" />
              <div>
                <div className="text-[9px] font-black text-yellow-850 uppercase leading-none">Victory Reward!</div>
                <div className="text-xs font-black text-yellow-950 mt-1">Gladiator Trophy • +200 XP • +50 coins</div>
              </div>
            </div>
          )}

          <div className="pt-2 flex gap-4">
            <button
              onClick={() => { setMatchId(null); setMatch(null); }}
              className="flex-1 bg-emerald-400 border-b-4 border-emerald-600 hover:bg-emerald-500 text-white font-black py-3 rounded-xl text-xs uppercase"
            >
              Play Another Arena
            </button>
            <button
              onClick={onExit}
              className="flex-1 border-3 border-gray-150 py-3 rounded-xl font-bold hover:border-gray-200 text-xs"
            >
              Exit Arena
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
