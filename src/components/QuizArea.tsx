import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Brain, Check, X, Award, HelpCircle, ArrowLeft, RotateCcw, AlertCircle, Coins, Sparkles } from "lucide-react";
import { UserProfile, Badge, QuizQuestion } from "../types";
import { quizQuestions } from "../data/quizzes";
import sounds from "../lib/audio";

interface QuizAreaProps {
  profile: UserProfile;
  onSaveProfile: (profile: UserProfile) => void;
  onExit: () => void;
}

export default function QuizArea({ profile, onSaveProfile, onExit }: QuizAreaProps) {
  const [sessionQuestions, setSessionQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streakMultiplier, setStreakMultiplier] = useState(1);
  const [gameState, setGameState] = useState<"lobby" | "playing" | "results">("lobby");

  // Timer loop for time bonuses
  const [timer, setTimer] = useState(15);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    let interval: any = null;
    if (isActive && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            handleTimeOut();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isActive, timer]);

  // Keyboard navigation shortcuts for Solo Quiz Crusade!
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== "playing") return;

      if (!isAnswered) {
        if (e.key === "1") { e.preventDefault(); selectOption(0); }
        else if (e.key === "2") { e.preventDefault(); selectOption(1); }
        else if (e.key === "3") { e.preventDefault(); selectOption(2); }
        else if (e.key === "4") { e.preventDefault(); selectOption(3); }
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
  }, [gameState, isAnswered, currentIdx, sessionQuestions]);

  const startQuiz = () => {
    // Shuffle and pick 8 questions
    const shuffled = [...quizQuestions].sort(() => 0.5 - Math.random()).slice(0, 8);
    setSessionQuestions(shuffled);
    setCurrentIdx(0);
    setScore(0);
    setCorrectCount(0);
    setStreakMultiplier(1);
    setSelectedIdx(null);
    setIsAnswered(false);
    setGameState("playing");
    resetTimer();
  };

  const resetTimer = () => {
    setTimer(15);
    setIsActive(true);
  };

  const handleTimeOut = () => {
    if (isAnswered) return;
    setIsAnswered(true);
    sounds.playIncorrect();
    setStreakMultiplier(1);
  };

  const selectOption = (optIdx: number) => {
    if (isAnswered) return;
    setSelectedIdx(optIdx);
    setIsAnswered(true);
    setIsActive(false);

    const question = sessionQuestions[currentIdx];
    const correct = optIdx === question.answerIndex;

    if (correct) {
      sounds.playCorrect();
      setCorrectCount((prev) => prev + 1);
      
      // Calculate specialized gamified scoring system:
      // Base: 100 pts. Streak Multiplier multiplier. Time bonus: timer * 5 pts!
      const basePoint = 100;
      const timeBonus = timer * 5;
      const finalGain = Math.round((basePoint + timeBonus) * streakMultiplier);
      
      setScore((prev) => prev + finalGain);
      setStreakMultiplier((prev) => Math.min(3, prev + 0.25));
    } else {
      sounds.playIncorrect();
      setStreakMultiplier(1);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 < sessionQuestions.length) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedIdx(null);
      setIsAnswered(false);
      resetTimer();
    } else {
      // Quiz complete! Calculate total outcomes and badges
      setIsActive(false);
      setGameState("results");
      updateProfileStats();
    }
  };

  const updateProfileStats = () => {
    const updated = { ...profile };
    updated.xp += 100; // standard completion bonus
    updated.coins += Math.floor(score / 15);

    // Update High Score if beaten
    if (score > updated.quizHighScore) {
      updated.quizHighScore = score;
    }

    // Add quiz history attempt record
    const attempt = {
      id: "quiz_" + Math.random().toString(36).substring(2, 9),
      score,
      correctAnswers: correctCount,
      totalQuestions: sessionQuestions.length || 8,
      playedAt: new Date().toISOString()
    };
    updated.quizHistory = [attempt, ...(updated.quizHistory || [])].slice(0, 15);

    // Badge Unlock: High Score Badge
    const freshBadges = [...updated.badges];
    if (score >= 750 && !freshBadges.some(b => b.id === "cultural_diplomat")) {
      freshBadges.push({
        id: "cultural_diplomat",
        name: "Cultural Diplomat 🏅",
        description: "Scored over 750 points in a high stakes Quiz!",
        icon: "🏅",
        unlockedAt: new Date().toISOString()
      });
    }

    // Badge Unlock: Perfect Score Badge!
    const wasPerfect = score >= 1000;
    if (wasPerfect && !freshBadges.some(b => b.id === "geoguessr_pro")) {
      freshBadges.push({
        id: "geoguessr_pro",
        name: "GeoSavant Expert 🔮",
        description: "Achieved a perfect multiplier quiz run",
        icon: "🔮",
        unlockedAt: new Date().toISOString()
      });
    }

    updated.badges = freshBadges;
    onSaveProfile(updated);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6" id="quiz_panel_container">
      {gameState === "lobby" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border-4 border-purple-400 rounded-3xl p-6 shadow-md text-center space-y-6"
        >
          <div className="mx-auto w-16 h-16 bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center">
            <Brain className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black text-gray-800">Culture & Geography Quiz</h2>
            <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
              Test your cultural awareness, regional structures, and landmarks background. Complete quizzes to unlock elite profile badges showing on global dashboards.
            </p>
          </div>

          <div className="p-4 bg-purple-50 rounded-2xl text-left border border-purple-100 space-y-2 text-xs font-semibold text-purple-950">
            <div>💡 <strong>Interactive Rules:</strong></div>
            <ul className="list-disc pl-4 space-y-1">
              <li>8 unique trivia questions with 15s timer per turn</li>
              <li>Faster answers award higher point boosts!</li>
              <li>Streak modifiers: Consecutive corrects multiply scores up to 3x!</li>
            </ul>
          </div>

          <div className="pt-2 flex gap-4">
            <button
              onClick={onExit}
              className="flex-1 border-3 border-gray-100 font-bold hover:border-gray-200 py-3 rounded-2xl text-xs uppercase"
            >
              Back to Dashboard
            </button>
            <button
              onClick={startQuiz}
              className="flex-1 bg-purple-500 border-b-4 border-purple-700 hover:bg-purple-600 text-white font-black py-3 rounded-2xl text-xs uppercase shadow transform active:translate-y-0.5 tracking-wide"
            >
              Start Crusade
            </button>
          </div>
        </motion.div>
      )}

      {gameState === "playing" && (
        <div className="space-y-4">
          {/* Header Card with Progress and Timer */}
          <div className="bg-white px-5 py-4 border-b border-gray-100 rounded-3xl shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[10px] text-gray-400 uppercase font-black tracking-widest">
                Question {currentIdx + 1} of {sessionQuestions.length}
              </span>
              <div className="text-sm font-black text-gray-800">Score: {score}</div>
            </div>

            {/* Timer circle with pulsing feedback */}
            <div className={`w-12 h-12 rounded-full border-4 flex items-center justify-center font-black transition-colors ${
              timer > 5 ? "border-purple-300 text-purple-700 bg-purple-50" : "border-rose-400 text-rose-700 bg-rose-50 animate-pulse"
            }`}>
              {timer}s
            </div>
          </div>

          {/* Core Quest card */}
          <motion.div
            key={currentIdx}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border-3 border-gray-100 rounded-3xl p-6 shadow-sm space-y-5"
          >
            <div className="space-y-2">
              <span className="bg-purple-100 border border-purple-200 text-purple-700 px-2.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wide">
                Category: {sessionQuestions[currentIdx].category}
              </span>
              <h3 className="text-lg font-black text-gray-850 leading-snug">
                {sessionQuestions[currentIdx].question}
              </h3>
            </div>

            {/* Answer Options */}
            <div className="space-y-3 pt-2">
              {sessionQuestions[currentIdx].options.map((option, idx) => {
                const isSelected = selectedIdx === idx;
                const isCorrectChoice = idx === sessionQuestions[currentIdx].answerIndex;
                const showSuccess = isAnswered && isCorrectChoice;
                const showFail = isAnswered && isSelected && !isCorrectChoice;

                let style = "border-gray-150 hover:bg-gray-50 active:translate-y-0.5";
                if (isAnswered) {
                  if (showSuccess) style = "bg-green-105 border-green-500 text-green-950 font-black";
                  else if (showFail) style = "bg-rose-100 border-rose-500 text-rose-950 font-black";
                  else style = "opacity-45 border-gray-100";
                }

                return (
                  <button
                    key={idx}
                    disabled={isAnswered}
                    onClick={() => selectOption(idx)}
                    className={`w-full text-left font-semibold border-3 bg-white p-4 text-xs rounded-2xl shadow-sm text-gray-700 transition-all flex items-center justify-between ${style}`}
                  >
                    <span>{option}</span>
                    {isAnswered && isCorrectChoice && <Check className="w-4 h-4 text-green-600 stroke-[3]" />}
                    {isAnswered && isSelected && !isCorrectChoice && <X className="w-4 h-4 text-rose-600 stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Explanatory visual popup */}
          <AnimatePresence>
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 15 }}
                className="bg-gray-900 text-white rounded-3xl p-5 border-3 border-gray-850 shadow-lg space-y-3.5"
              >
                <div className="flex gap-2.5">
                  <div className={`p-1.5 rounded-lg text-white ${selectedIdx === sessionQuestions[currentIdx].answerIndex ? "bg-green-500" : "bg-rose-500"}`}>
                    {selectedIdx === sessionQuestions[currentIdx].answerIndex ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wide text-gray-450">Explanation Details</h4>
                    <p className="text-xs leading-relaxed text-gray-200 mt-1">
                      {sessionQuestions[currentIdx].explanation}
                    </p>
                  </div>
                </div>

                <div className="flex justify-between items-center bg-white/5 p-2 rounded-xl text-[10px] font-bold">
                  <span className="text-purple-300">Streak Multiplier: {streakMultiplier.toFixed(2)}x</span>
                  <button
                    onClick={handleNext}
                    className="bg-purple-500 hover:bg-purple-600 text-white py-1.5 px-4 rounded-lg font-black uppercase transition-colors"
                  >
                    {currentIdx + 1 === sessionQuestions.length ? "Finish Quiz ➡️" : "Next Question ➡️"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {gameState === "results" && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white border-4 border-green-400 rounded-3xl p-6 shadow-md text-center space-y-6"
        >
          <div className="mx-auto w-16 h-16 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center">
            <Award className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black text-gray-800">Crusade Complete!</h2>
            <p className="text-sm text-gray-500 leading-snug">
              Excellent job! You finished the Geography and Culture Trivia Quiz!
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl">
              <div className="text-[10px] font-bold text-gray-400 uppercase">Score Earned</div>
              <div className="text-2xl font-black text-purple-600">{score} pts</div>
            </div>
            <div className="bg-gray-50 border border-gray-100 p-4 rounded-2xl">
              <div className="text-[10px] font-bold text-gray-400 uppercase">Est. Coins Collected</div>
              <div className="text-2xl font-black text-yellow-500">+{Math.floor(score / 15)}</div>
            </div>
          </div>

          {score >= 750 && (
            <div className="bg-yellow-50 border-2 border-yellow-300 rounded-2xl p-4 flex items-center gap-3 text-left">
              <div className="p-2.5 bg-yellow-400 text-amber-950 rounded-xl">
                <Sparkles className="w-5 h-5 fill-current animate-spin" />
              </div>
              <div>
                <div className="text-xs font-black text-yellow-800 uppercase tracking-widest leading-none">BADGE UNLOCKED!</div>
                <div className="text-sm font-black text-gray-800 mt-1">Cultural Diplomat 🏅</div>
                <p className="text-[10px] text-gray-500">Unlocked for achieving a high quiz score!</p>
              </div>
            </div>
          )}

          <div className="pt-2 flex gap-4">
            <button
              onClick={() => setGameState("lobby")}
              className="flex-1 border-3 border-gray-100 font-bold hover:border-gray-200 py-3 rounded-2xl text-xs uppercase"
            >
              Retry Quiz
            </button>
            <button
              onClick={onExit}
              className="flex-1 bg-green-400 border-b-4 border-green-600 hover:bg-green-500 text-white font-black py-3 rounded-2xl text-xs uppercase shadow transform active:translate-y-0.5 tracking-wide"
            >
              Exit to Lounge
            </button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
