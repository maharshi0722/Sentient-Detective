"use client";

import { useEffect, useState } from "react";

export default function Home() {
  const [stage, setStage] = useState("setup");
  const [cases, setCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [caseDesc, setCaseDesc] = useState(""); // store case description
  const [story, setStory] = useState("");
  const [desc, setDesc] = useState("");
  const [choices, setChoices] = useState([]);
  const [loading, setLoading] = useState(false); // used for story continuation & story panel spinner
  const [loadingCases, setLoadingCases] = useState(false); // used specifically for "Generate Cases" loading
  const [autoMode, setAutoMode] = useState(false);
  const [settings, setSettings] = useState({ type: "random", tone: "witty" });

  const ensureOptionsClient = (options) => {
    const result = Array.isArray(options) ? options.slice(0, 4) : [];
    while (result.length < 4) result.push(`Continue investigation`);
    return result;
  };

  const extractDescFromText = (text) => {
    if (!text) return "";
    const lines = text
      .trim()
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length) {
      const first = lines[0];
      const firstSentence = first.split(/(?<=[.!?])\s+/)[0];
      return firstSentence.length <= 140
        ? firstSentence
        : firstSentence.slice(0, 140) + "…";
    }
    return "";
  };

  const handleResponse = (data) => {
    if (!data) {
      setStory("Dobby is puzzled and says nothing useful yet.");
      setDesc("");
      setChoices(ensureOptionsClient([]));
      return;
    }

    if (data.desc || data.options) {
      setStory(data.reply || "");
      setChoices(ensureOptionsClient(data.options));
      setDesc(data.desc || extractDescFromText(data.reply));
    } else if (typeof data.reply === "string") {
      parseStory(data.reply);
    } else {
      setStory("Dobby is puzzled and says nothing useful yet.");
      setDesc("");
      setChoices(ensureOptionsClient([]));
    }
  };

  // Fetch case list, showing a loading indicator on the setup card until
  // the model fetch + parsing (try { const jsonMatch ... } catch { ... }) completes.
  const fetchCases = async () => {
    setLoadingCases(true);
    setCases([]); // clear previous while loading
    try {
      const res = await fetch("/api/dobby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `Invent 3 detective/scifi/fantasy/mystery cases in JSON array:
[ { "title": "Title", "desc": "Short description" } ]`,
        }),
      });
      const data = await res.json();
      let parsed = [];
      try {
        const jsonMatch = data.reply.match(/\[[\s\S]*\]/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
      } catch {
        parsed = [
          {
            title: "The Quantum Heist",
            desc:
              "A string of burglaries hits Silicon Valley, with thieves stealing cutting-edge tech. Clues point to an inside job, but how did they bypass the biometric security?",
          },
          {
            title: "The Lost City of Echoes",
            desc:
              "An ancient city hidden deep in the jungle is discovered, but its entrance is sealed by a mysterious energy field. Legends say only those who solve the city’s cryptic trials can gain entry.",
          },
          {
            title: "The Memory Thief",
            desc:
              "A figure known only as ‘The Forgetter’ is erasing people’s memories, leaving them with no past. The only clue is a small, intricately carved stone left at each scene. Uncover The Forgetter’s true identity and motive.",
          },
        ];
      }
      setCases(parsed);
      // switch to menu only after parsing completes
      setStage("menu");
    } catch (err) {
      setCases([]);
      // remain on setup (or optionally set an error state)
    } finally {
      // small delay to avoid spinner flicker on very fast responses
      setTimeout(() => setLoadingCases(false), 250);
    }
  };

  const startCase = async (caseItem) => {
    setSelectedCase(caseItem);
    setCaseDesc(caseItem.desc || ""); // set the case description here
    setStage("story");
    setStory("");
    setChoices([]);
    setDesc("");
    setLoading(true);

    const prompt = `Start story titled "${caseItem.title}".
Detective Dobby narrates (~100 words) and ends with 3–4 numbered options.
No curse words.
Format:
Scene: <story>
1) <choice>
2) <choice>
3) <choice>`;

    try {
      const res = await fetch("/api/dobby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt }),
      });
      const data = await res.json();
      handleResponse(data);
    } finally {
      setTimeout(() => setLoading(false), 350);
    }
  };

  const continueStory = async (choice) => {
    setLoading(true);
    setChoices([]);
    const prompt = `Continue Dobby's story based on "${choice}".
End with 3–4 numbered options.`;
    try {
      const res = await fetch("/api/dobby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: prompt }),
      });
      const data = await res.json();
      handleResponse(data);
    } finally {
      setTimeout(() => setLoading(false), 350);
    }
  };

  const parseStory = (text) => {
    const options = text.match(/\d+\)\s*.+/g) || [];
    const scene = text.split(options[0] || "1)")[0].trim();
    const cleanOptions = options.map((line) => line.replace(/^\d+\)\s*/, "").trim());
    while (cleanOptions.length < 4) cleanOptions.push(`Continue investigation`);
    const potentialDesc = scene.split(/\r?\n/)[0].trim();
    const sceneWithoutFirstLine = scene.split(/\r?\n/).slice(1).join("\n").trim();
    setDesc(potentialDesc && potentialDesc.length < 240 ? potentialDesc : extractDescFromText(scene));
    setStory(sceneWithoutFirstLine || scene);
    setChoices(cleanOptions);
  };

  useEffect(() => {
    if (autoMode && choices.length && !loading) {
      const randomChoice = choices[Math.floor(Math.random() * choices.length)];
      const timer = setTimeout(() => continueStory(randomChoice), 2000);
      return () => clearTimeout(timer);
    }
  }, [choices, loading, autoMode]);

const bgStyle = {
  backgroundImage: " url('/agi.png')",
  backgroundSize: "cover",
  backgroundPosition: "center",
  backgroundRepeat: "no-repeat",
  backgroundAttachment: "fixed", // subtle parallax
  minHeight: "100vh",
};

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 text-gray-100 font-sans"
      style={bgStyle}
    >
      <div className="backdrop-blur-md bg-gradient-to-br from-black/55 to-neutral-900/60 p-6 md:p-8 rounded-3xl w-full max-w-4xl shadow-2xl border border-white/5 relative">
        <header className="flex flex-col md:flex-row items-center justify-between mb-6 gap-4">
          <div className="flex flex-col">
            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">
              <span className="mr-2">🕵️</span>
              <span className="text-yellow-300">Detective</span>
              <span className="ml-2 text-white font-bold">Dobby</span>
            </h1>
            <p className="text-xs md:text-sm text-gray-300 mt-1">Interactive Case Lab - observant and slightly dramatic</p>
          </div>

          <div className="hidden md:flex items-center gap-3">
            <div className="text-xs text-gray-400 px-3 py-1 rounded-full bg-white/3">Case Lab</div>
          </div>
        </header>

        {/* SETUP */}
        {stage === "setup" && (
          <div className="bg-gradient-to-br from-gray-900/70 to-gray-800/50 p-6 md:p-8 rounded-2xl max-w-md mx-auto space-y-4 border border-white/6 relative">
            <h2 className="text-lg font-semibold">⚙️ Customize Case</h2>
<select
  className="w-full bg-gray-800 text-gray-100 rounded-lg p-3 text-sm font-medium outline-none ring-2 ring-yellow-400 focus:ring-yellow-500 transition"
  value={settings.type}
  onChange={(e) => setSettings({ ...settings, type: e.target.value })}
  disabled={loadingCases}
>
  <option value="random">🎲 Random</option>
  <option value="crime">🔪 Crime</option>
  <option value="paranormal">👻 Paranormal</option>
  <option value="sci-fi">🚀 Sci-Fi</option>
</select>

<select
  className="w-full bg-gray-800 text-gray-100 rounded-lg p-3 text-sm font-medium outline-none ring-2 ring-yellow-400 focus:ring-yellow-500 transition"
  value={settings.tone}
  onChange={(e) => setSettings({ ...settings, tone: e.target.value })}
  disabled={loadingCases}
>
  <option value="serious">🧠 Serious</option>
  <option value="witty">😏 Witty</option>
  <option value="chaotic">🔥 Chaotic</option>
</select>


          

            <button
              onClick={fetchCases}
              className={`w-full py-3 rounded-lg font-bold shadow-lg transition-all flex items-center justify-center gap-3 ${
                loadingCases
                  ? "bg-white/6 text-gray-200 cursor-not-allowed"
                  : "bg-gradient-to-r from-yellow-400 to-pink-400 text-black hover:scale-[1.02]"
              }`}
              disabled={loadingCases}
              aria-busy={loadingCases}
            >
              {loadingCases ? (
                <>
                  <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
                    <circle cx="12" cy="12" r="10" stroke="rgba(0,0,0,0.08)" strokeWidth="3" />
                    <path d="M22 12a10 10 0 00-10-10" stroke="#FFF6C2" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  Generating...
                </>
              ) : (
                "Generate Cases"
              )}
            </button>

            {/* setup overlay spinner for extra emphasis (mobile friendly) */}
            {loadingCases && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 rounded-2xl pointer-events-none">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                  <div className="text-xs text-gray-200">Creating cases…</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CASE MENU */}
        {stage === "menu" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mt-4">
            {cases.map((c, i) => (
              <div
                key={i}
                onClick={() => startCase(c)}
                role="button"
                className="relative p-5 rounded-xl overflow-hidden cursor-pointer transition-transform transform hover:-translate-y-1 hover:scale-[1.02] bg-gradient-to-br from-neutral-800/70 to-neutral-700/40 border border-white/6 shadow-xl"
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent pointer-events-none" />
                <h2 className="text-lg font-semibold mb-2">{c.title}</h2>
                <p className="text-sm text-gray-300 line-clamp-6">{c.desc}</p>
                <div className="mt-4 flex items-center justify-between text-yellow-300 font-semibold">
                  <span>Start</span>
                  <span className="text-gray-400">➡</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* STORY VIEW */}
        {stage === "story" && (
          <div className="w-full bg-gradient-to-br from-neutral-900/70 to-neutral-800/50 p-6 md:p-8 rounded-2xl relative mt-4 border border-white/6">
            {/* Spinner overlay when loading */}
            {loading && (
              <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50 rounded-2xl">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                  <div className="text-sm text-gray-200">Dobby is analyzing the case…</div>
                </div>
              </div>
            )}

            {/* Case description */}
            {caseDesc && <div className="text-sm text-gray-300 italic mb-3">{caseDesc}</div>}

            {/* Story */}
            <div className="text-yellow-300 text-base leading-relaxed mb-4 min-h-[120px]">
              {!loading ? story || "Awaiting Dobby’s narration..." : " "}
            </div>

            {/* Story desc */}
            {desc && <div className="text-sm text-gray-400 italic mb-3">{desc}</div>}

            {/* Choices */}
            {!autoMode && (
              <div className="grid gap-3">
                {choices.map((c, i) => (
                  <button
                    key={i}
                    onClick={() => continueStory(c)}
                    disabled={loading}
                    className="flex items-center justify-between bg-gradient-to-r from-gray-800/80 to-gray-700/60 hover:from-yellow-500 hover:to-yellow-400 border border-yellow-400 text-yellow-300 px-4 py-3 rounded-md text-sm text-left transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <span className="font-medium">{i + 1}.</span>
                    <span className="ml-3 flex-1 text-left">{c}</span>
                    <span className="ml-2 text-xs text-white/80">→</span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-col md:flex-row items-center justify-between mt-6 text-sm text-gray-400 gap-3">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={autoMode} onChange={() => setAutoMode(!autoMode)} /> Auto Mode
              </label>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => {
                    setStage("menu");
                    setSelectedCase(null);
                  }}
                  className="text-gray-300 hover:text-yellow-300"
                >
                  ← Back
                </button>
                <button onClick={() => window.location.reload()} className="hover:text-yellow-400">
                  🔄 New Game
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}