import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Compass, BookOpen, Globe, Award, HelpCircle, ChevronRight, Bookmark } from "lucide-react";
import { Country } from "../types";
import { countries } from "../data/countries";

export default function PracticeArea() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<Country>(countries[0]);
  const [activeTab, setActiveTab] = useState<"details" | "flashcard">("details");

  // Flashcards session state
  const [flashIndex, setFlashIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Keyboard controls for Practice Swiping Flashcards!
  useEffect(() => {
    if (activeTab !== "flashcard") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === " " || e.key.toLowerCase() === "f") {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key === "Enter" || e.key === "ArrowRight") {
        e.preventDefault();
        handleNextFlash();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeTab, flashIndex]);

  const filteredCountries = countries.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.capital.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.region.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleNextFlash = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setFlashIndex((prev) => (prev + 1) % countries.length);
    }, 150);
  };

  return (
    <div className="space-y-6" id="practice_area_panel">
      {/* View Header with Mode Selector */}
      <div className="bg-white p-5 border-b border-gray-100 rounded-3xl shadow-sm flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-800 flex items-center gap-2">
            🧭 Global Study Lounge
          </h2>
          <p className="text-xs text-gray-400 font-semibold mt-1">
            Dive into high-resolution collections, cultural backdrops, and geographic trivia.
          </p>
        </div>

        <div className="bg-gray-100 p-1.5 rounded-2xl flex shadow-inner">
          <button
            onClick={() => setActiveTab("details")}
            className={`px-4 py-2 font-black text-xs rounded-xl transition-all ${
              activeTab === "details" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            🗺️ Country Fact Sheet
          </button>
          <button
            onClick={() => setActiveTab("flashcard")}
            className={`px-4 py-2 font-black text-xs rounded-xl transition-all ${
              activeTab === "flashcard" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            🃏 Swiping Flashcards
          </button>
        </div>
      </div>

      {activeTab === "details" ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left search pane */}
          <div className="md:col-span-1 bg-white border-3 border-gray-100 rounded-3xl p-4 flex flex-col h-[520px]">
            <div className="relative mb-3">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search name, capital..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs font-semibold bg-gray-50 focus:bg-white border-3 border-gray-50 focus:border-green-300 outline-none rounded-xl transition-all"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {filteredCountries.map((c) => (
                <button
                  key={c.code}
                  onClick={() => {
                    setSelectedCountry(c);
                    setIsFlipped(false);
                  }}
                  className={`w-full text-left p-3 rounded-2xl transition-all border flex items-center justify-between ${
                    selectedCountry.code === c.code
                      ? "bg-green-50 border-green-300 shadow-sm"
                      : "bg-white border-gray-50 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={`https://flagcdn.com/w80/${c.code}.png`}
                      alt={c.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-7 object-cover rounded shadow-sm border border-gray-100"
                    />
                    <div>
                      <div className="text-xs font-black text-gray-800 leading-tight">{c.name}</div>
                      <div className="text-[10px] text-gray-400 font-bold">{c.capital}</div>
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 ${selectedCountry.code === c.code ? "text-green-500" : "text-gray-300"}`} />
                </button>
              ))}
            </div>
          </div>

          {/* Right Fact Card Detail Pane */}
          <div className="md:col-span-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedCountry.code}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white border-3 border-gray-100 rounded-3xl p-6 space-y-6 shadow-sm"
              >
                {/* Header Flag visual */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 border-b border-gray-100 pb-5">
                  <img
                    src={`https://flagcdn.com/w320/${selectedCountry.code}.png`}
                    alt={`${selectedCountry.name} Flag`}
                    aria-label={`Flag representation of ${selectedCountry.name}`}
                    referrerPolicy="no-referrer"
                    className="w-36 h-24 object-cover rounded-xl shadow border border-gray-200"
                  />
                  <div className="text-center sm:text-left space-y-2">
                    <div className="flex flex-wrap gap-1.5 justify-center sm:justify-start">
                      <span className="px-2.5 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-extrabold uppercase rounded-md tracking-wider">
                        {selectedCountry.region}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                        selectedCountry.difficulty === "easy"
                          ? "bg-emerald-100 text-emerald-800"
                          : selectedCountry.difficulty === "medium"
                          ? "bg-yellow-105 text-yellow-850"
                          : "bg-red-100 text-red-800"
                      }`}>
                        {selectedCountry.difficulty} Pool
                      </span>
                    </div>

                    <h3 className="text-2xl font-black text-gray-800 leading-tight">{selectedCountry.name}</h3>
                    <div className="text-sm font-bold text-gray-500">
                      🏛️ Capital: <span className="text-gray-700 font-extrabold">{selectedCountry.capital}</span>
                    </div>
                  </div>
                </div>

                {/* Core country facts subsections */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Trivia Column */}
                  <div className="p-4 bg-teal-50/50 rounded-2xl border border-teal-100 space-y-2">
                    <div className="flex items-center gap-1.5 text-teal-800">
                      <Bookmark className="w-4 h-4 fill-current" />
                      <span className="font-black text-xs uppercase tracking-wide">Fun Trivia Fact</span>
                    </div>
                    <p className="text-xs text-teal-950 font-medium leading-relaxed">
                      {selectedCountry.funFact}
                    </p>
                  </div>

                  {/* Geography Specification */}
                  <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-2">
                    <div className="flex items-center gap-1.5 text-blue-800">
                      <Globe className="w-4 h-4" />
                      <span className="font-black text-xs uppercase tracking-wide">Geography</span>
                    </div>
                    <p className="text-xs text-blue-950 font-medium leading-relaxed">
                      {selectedCountry.geography}
                    </p>
                  </div>

                  {/* Cultural Background */}
                  <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-2">
                    <div className="flex items-center gap-1.5 text-indigo-800">
                      <Compass className="w-4 h-4" />
                      <span className="font-black text-xs uppercase tracking-wide">Culture & Heritage</span>
                    </div>
                    <p className="text-xs text-indigo-950 font-medium leading-relaxed">
                      {selectedCountry.culture}
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      ) : (
        /* Interactive swiper card area */
        <div className="max-w-md mx-auto" id="practice_flashcards">
          <div className="text-center mb-4 space-y-1">
            <h3 className="font-black text-lg text-gray-800">Practice Flashcard Session</h3>
            <p className="text-xs text-gray-400 font-semibold">
              Card {flashIndex + 1} of {countries.length}. Tap the card to flip and learn facts!
            </p>
          </div>

          <div
            onClick={() => setIsFlipped(!isFlipped)}
            className="perspective-1000 w-full h-80 cursor-pointer"
          >
            <motion.div
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className="relative w-full h-full transform-style-3d duration-500"
            >
              {/* Front Side: Large Flag */}
              <div className="absolute inset-0 backface-hidden bg-white border-4 border-gray-150 rounded-3xl p-6 flex flex-col justify-between items-center shadow-md">
                <div className="text-[10px] font-black text-gray-400 tracking-widest uppercase">
                  🌍 Guess This Country
                </div>

                <img
                  src={`https://flagcdn.com/w640/${countries[flashIndex].code}.png`}
                  alt="Mystery Flag"
                  referrerPolicy="no-referrer"
                  className="w-full h-40 object-cover rounded-xl shadow-inner border border-gray-200"
                />

                <div className="text-xs font-black text-green-500 bg-green-50 px-3 py-1 rounded-full uppercase tracking-wider">
                  Tap to Reveal Facts
                </div>
              </div>

              {/* Back Side: Explanations */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-4 border-emerald-400 rounded-3xl p-6 flex flex-col justify-between shadow-md">
                <div className="space-y-3">
                  <div className="text-[10px] font-bold text-emerald-100 uppercase tracking-widest">
                    Fact sheet unlocked
                  </div>
                  <h4 className="text-2xl font-black">{countries[flashIndex].name}</h4>
                  <p className="text-xs text-emerald-55 font-extrabold">🏛️ Capital: {countries[flashIndex].capital}</p>

                  <p className="text-xs leading-relaxed text-green-50 line-clamp-4">
                    🔍 <strong>Did you know?</strong> {countries[flashIndex].funFact}
                    <br />
                    🗺️ <strong>Geography:</strong> {countries[flashIndex].geography}
                  </p>
                </div>

                <div className="text-xs font-black bg-white/20 text-white py-1 px-3 rounded-full uppercase text-center backdrop-blur-sm self-center">
                  Tap to flip flag
                </div>
              </div>
            </motion.div>
          </div>

          <div className="mt-5 flex gap-3">
            <button
              onClick={() => setIsFlipped(!isFlipped)}
              className="flex-1 bg-white border-3 border-gray-100 hover:border-gray-200 py-3 rounded-xl font-bold text-xs uppercase"
            >
              Flip Card
            </button>
            <button
              onClick={handleNextFlash}
              className="flex-1 bg-green-400 border-b-4 border-green-600 active:border-b-0 hover:bg-green-500 text-white font-black py-3 rounded-xl text-xs uppercase transform tracking-wide active:translate-y-0.5"
            >
              Next Flag ➡️
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
