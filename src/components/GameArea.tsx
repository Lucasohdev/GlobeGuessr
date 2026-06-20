import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, X, ArrowLeft, RotateCw, Sparkles, Volume2, HelpCircle, Flame, Award } from "lucide-react";
import { Country, UserProfile, Badge } from "../types";
import { countries } from "../data/countries";
import sounds from "../lib/audio";

interface GameAreaProps {
  profile: UserProfile;
  initialDifficulty?: "easy" | "medium" | "hard" | "mixed";
  onSaveProfile: (profile: UserProfile) => void;
  onExit: () => void;
}

export default function GameArea({
  profile,
  initialDifficulty = "easy",
  onSaveProfile,
  onExit
}: GameAreaProps) {
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard" | "mixed">(initialDifficulty);
  const [gameMode, setGameMode] = useState<"choice" | "type">("choice");
  const [activeCountry, setActiveCountry] = useState<Country | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  const [typedGuess, setTypedGuess] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Score loop variables
  const [round, setRound] = useState(1);
  const [roundScore, setRoundScore] = useState(0);
  const [earnedXpTotal, setEarnedXpTotal] = useState(0);

  // Setup round
  useEffect(() => {
    generateNewRound();
  }, [difficulty]);

  // Keyboard navigation shortcuts for Quest gameplay!
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture keys if we are in text-typing guess mode and writing guess!
      const isTyping = gameMode === "type" && !submitted;
      if (isTyping) return;

      if (!submitted) {
        if (gameMode === "choice") {
          if (e.key === "1") { e.preventDefault(); setTypedGuess(options[0]); handleGuess(options[0]); }
          else if (e.key === "2") { e.preventDefault(); setTypedGuess(options[1]); handleGuess(options[1]); }
          else if (e.key === "3") { e.preventDefault(); setTypedGuess(options[2]); handleGuess(options[2]); }
          else if (e.key === "4") { e.preventDefault(); setTypedGuess(options[3]); handleGuess(options[3]); }
        }
      } else {
        if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
          e.preventDefault();
          handleNext();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [submitted, gameMode, options, activeCountry]);

  const generateNewRound = () => {
    setSubmitted(false);
    setTypedGuess("");
    setErrorMessage("");
    
    // Filter countries based on difficulty
    let pool = countries;
    if (difficulty !== "mixed") {
      pool = countries.filter((c) => c.difficulty === difficulty);
    }
    
    if (pool.length === 0) pool = countries;

    // Pick target country
    const target = pool[Math.floor(Math.random() * pool.length)];
    setActiveCountry(target);

    // Pick 3 distractor choices
    const others = countries.filter((c) => c.code !== target.code);
    const shuffledOthers = [...others].sort(() => 0.5 - Math.random());
    const distractors = shuffledOthers.slice(0, 3).map((c) => c.name);

    // Mix in targeting choice
    const finalChoices = [...distractors, target.name].sort(() => 0.5 - Math.random());
    setOptions(finalChoices);
  };

  const checkBadgeUnlocks = (currentProfile: UserProfile): Badge[] => {
    const freshBadges = [...currentProfile.badges];
    
    // Level Badge
    if (currentProfile.level >= 3 && !freshBadges.some(b => b.id === "lv3")) {
      freshBadges.push({
        id: "lv3",
        name: "Skilled Navigator 🧭",
        description: "Reached Level 3",
        icon: "🧭",
        unlockedAt: new Date().toISOString()
      });
    }

    if (currentProfile.level >= 5 && !freshBadges.some(b => b.id === "lv5")) {
      freshBadges.push({
        id: "lv5",
        name: "World Conqueror 👑",
        description: "Reached Level 5",
        icon: "👑",
        unlockedAt: new Date().toISOString()
      });
    }

    // Points Badges
    if (currentProfile.correctGuesses >= 15 && !freshBadges.some(b => b.id === "gu15")) {
      freshBadges.push({
        id: "gu15",
        name: "Flag Enthusiast 🏳️‍🌈",
        description: "Successfully solved 15 flags",
        icon: "🏳️‍🌈",
        unlockedAt: new Date().toISOString()
      });
    }

    return freshBadges;
  };

  const handleGuess = (guess: string) => {
    if (submitted || !activeCountry) return;

    let correct = false;
    
    if (gameMode === "choice") {
      correct = guess.toLowerCase() === activeCountry.name.toLowerCase();
    } else {
      // Type in spelling matching
      const userSpelling = guess.trim().toLowerCase();
      const targetSpelling = activeCountry.name.toLowerCase();
      const spellingsPool = [targetSpelling, ...(activeCountry.alternatives?.map(a => a.toLowerCase()) || [])];
      correct = spellingsPool.includes(userSpelling);
    }

    setIsCorrect(correct);
    setSubmitted(true);

    if (soundEnabled) {
      if (correct) {
        sounds.playCorrect();
      } else {
        sounds.playIncorrect();
      }
    }

    // Update Profile Metrics
    const xpPerMatch = difficulty === "easy" ? 15 : difficulty === "medium" ? 25 : 40;
    const coinsEarned = correct ? (difficulty === "easy" ? 5 : difficulty === "medium" ? 10 : 20) : 1;
    const finalXpGain = correct ? xpPerMatch : 2;

    if (correct) {
      setRoundScore((prev) => prev + 1);
      setEarnedXpTotal((prev) => prev + finalXpGain);
    } else {
      setEarnedXpTotal((prev) => prev + finalXpGain);
    }

    // Save back profile metrics
    const updatedModel: UserProfile = { ...profile };
    updatedModel.gamesPlayed += 1;
    if (correct) {
      updatedModel.correctGuesses += 1;
      updatedModel.coins += coinsEarned;
    }
    updatedModel.xp += finalXpGain;
    
    // Level progression
    updatedModel.level = Math.floor(updatedModel.xp / 1000) + 1;
    updatedModel.badges = checkBadgeUnlocks(updatedModel);

    onSaveProfile(updatedModel);
  };

  const handleNext = () => {
    setRound((prev) => prev + 1);
    generateNewRound();
  };

  if (!activeCountry) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6" id="game_arena_panel">
      {/* Top action header bar */}
      <div className="flex items-center justify-between bg-white px-5 py-4 border-b border-gray-100 rounded-3xl shadow-sm">
        <button
          onClick={onExit}
          className="flex items-center gap-1.5 text-xs font-black text-gray-500 hover:text-gray-800 transition-colors uppercase"
        >
          <ArrowLeft className="w-4 h-4" /> Quit Quest
        </button>

        <div className="flex items-center gap-3">
          {/* Difficulty badge selection */}
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as any)}
            className="border-3 border-gray-150 focus:border-green-300 outline-none rounded-xl px-2.5 py-1.5 text-xs font-black text-gray-600 bg-white"
          >
            <option value="easy">🟢 Easy Mode</option>
            <option value="medium">🟡 Medium Mode</option>
            <option value="hard">🔴 Hard Mode</option>
            <option value="mixed">🌀 Mixed</option>
          </select>

          {/* Input style choice */}
          <div className="bg-gray-100 p-1 rounded-xl flex">
            <button
              onClick={() => { setGameMode("choice"); generateNewRound(); }}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                gameMode === "choice" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500"
              }`}
            >
              ABCD
            </button>
            <button
              onClick={() => { setGameMode("type"); generateNewRound(); }}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                gameMode === "type" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500"
              }`}
            >
              ⌨️ ABC
            </button>
          </div>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-xl transition-colors ${soundEnabled ? "text-green-500 bg-green-50" : "text-gray-400 bg-gray-50"}`}
            title="Toggle Synthesizer Audios"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Flag Panel Display Card */}
      <motion.div
        key={activeCountry.code}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0 }}
        className="bg-white border-4 border-gray-100 rounded-3xl p-6 shadow-md text-center space-y-6"
      >
        <div className="flex justify-between items-center text-xs font-black text-gray-400">
          <span>QUEST ROUND {round}</span>
          <span className="text-emerald-500">CORRECT: {roundScore}</span>
        </div>

        {/* The Flag Graphic */}
        <div className="relative group mx-auto max-w-sm rounded-2xl overflow-hidden shadow-lg border-4 border-gray-150 bg-gray-50 transition-transform duration-300 hover:scale-102">
          <img
            src={`https://flagcdn.com/w640/${activeCountry.code}.png`}
            alt="National Flag Challenge"
            aria-label="Mystery national flag challenge. Think about capital, geography to solve."
            referrerPolicy="no-referrer"
            className="w-full h-48 md:h-56 object-cover object-center"
          />
          {/* Subtle overlay accent */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/25 to-transparent h-12"></div>
        </div>

        <div className="space-y-1">
          <h3 className="text-xl font-black text-gray-850">Which country owns this flag?</h3>
          <p className="text-xs text-gray-400">
            Clue: Located in the <span className="font-extrabold text-gray-500">{activeCountry.region}</span> continent
          </p>
        </div>

        {/* Input Interface */}
        <div className="pt-2">
          {gameMode === "choice" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {options.map((option, idx) => {
                const choiceChecked = submitted && option.toLowerCase() === activeCountry.name.toLowerCase();
                const choiceFailed = submitted && typedGuess === option && option.toLowerCase() !== activeCountry.name.toLowerCase();

                let style = "border-gray-150 hover:bg-gray-50 active:translate-y-0.5";
                if (submitted) {
                  if (choiceChecked) style = "bg-green-100 border-green-500 text-green-950 scale-102";
                  else if (choiceFailed) style = "bg-red-100 border-red-500 text-red-950";
                  else style = "opacity-45 border-gray-100";
                }

                return (
                  <motion.button
                    key={idx}
                    disabled={submitted}
                    onClick={() => {
                      setTypedGuess(option);
                      handleGuess(option);
                    }}
                    className={`border-3 bg-white p-4 text-sm font-black rounded-2xl text-gray-700 font-sans shadow-sm transition-all text-left flex items-center justify-between ${style}`}
                  >
                    <span>
                      <span className="text-xs text-gray-400 mr-2 uppercase">Option {String.fromCharCode(65 + idx)}:</span>
                      {option}
                    </span>
                    {submitted && choiceChecked && <Check className="w-4.5 h-4.5 text-green-600" />}
                    {submitted && choiceFailed && <X className="w-4.5 h-4.5 text-red-600" />}
                  </motion.button>
                );
              })}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleGuess(typedGuess);
              }}
              className="space-y-3"
            >
              <div className="flex gap-2.5">
                <input
                  type="text"
                  disabled={submitted}
                  value={typedGuess}
                  onChange={(e) => setTypedGuess(e.target.value)}
                  placeholder="Enter full country name..."
                  autoFocus
                  required
                  className="flex-1 text-sm border-3 border-gray-150 focus:border-green-400 outline-none rounded-2xl px-4 py-3.5 font-bold transition-all disabled:bg-gray-50 disabled:border-gray-100"
                />
                <button
                  type="submit"
                  disabled={submitted}
                  className="bg-green-400 border-b-4 border-green-600 hover:bg-green-500 active:border-b-0 text-white px-6 font-black rounded-2xl text-sm uppercase transform auto active:translate-y-1 transition-all disabled:opacity-50"
                >
                  Confirm Input
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>

      {/* Answer Verdict Animation Box */}
      <AnimatePresence>
        {submitted && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className={`rounded-3xl p-5 border-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg ${
              isCorrect
                ? "bg-emerald-50 border-emerald-400 text-emerald-950 shadow-emerald-100"
                : "bg-rose-50 border-rose-400 text-rose-950 shadow-rose-100"
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className={`p-2.5 rounded-full ${isCorrect ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"}`}>
                {isCorrect ? <Check className="w-6 h-6 stroke-[3]" /> : <X className="w-6 h-6 stroke-[3]" />}
              </div>
              <div className="space-y-0.5">
                <h4 className="text-lg font-black tracking-tight font-sans">
                  {isCorrect ? "Incredible Answer! Well Done!" : "Oh no! Incorrect Choice"}
                </h4>
                <p className="text-xs opacity-90 max-w-md leading-relaxed">
                  The correct country is <strong>{activeCountry.name}</strong> (Capital: {activeCountry.capital}).
                  <br />
                  <span className="font-semibold italic font-mono text-[11px] mt-1 block">
                    Did you know? {activeCountry.funFact}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end md:self-center">
              <div className="text-right mr-1.5">
                <span className="bg-yellow-400 text-yellow-950 font-black px-2.5 py-1 text-[10px] rounded-lg tracking-wider block uppercase shadow-sm">
                  +{isCorrect ? (difficulty === "easy" ? 15 : difficulty === "medium" ? 25 : 40) : 2} XP
                </span>
              </div>
              <button
                onClick={handleNext}
                className="bg-gray-850 hover:bg-gray-950 text-white font-extrabold py-3 px-6 rounded-2xl text-xs uppercase shadow-md flex items-center gap-1.5"
              >
                Continue Guessing <ArrowLeft className="w-4.5 h-4.5 rotate-180" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
