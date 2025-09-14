/*
NEO BOUNDARY — MVP Prototype (single-file React component)

What this file is:
- A single-file React component + small app that demonstrates the core MVP:
  1) Diary input (stores entries locally)
  2) Mirroring Personality (MP) avatar: a simple SVG avatar whose expression & aura change
     based on diary "mood" (keyword-based sentiment heuristic)
  3) Gift Cyclone: 3D double-helix visualization (react-three-fiber / three.js) showing
     "gifts" as spheres along the helix; gifts accumulate as entries are added.
- Local persistence via localStorage so you can prototype quickly without backend.

Tech stack & dependencies (for local dev / GitHub):
- React (18+)
- Vite or Create React App
- Tailwind CSS (optional but design uses Tailwind classes)
- three, @react-three/fiber, @react-three/drei (for 3D helix visualization)

Quick setup (Vite + npm):
1) npm create vite@latest neo-boundary --template react
2) cd neo-boundary
3) npm install
4) npm install three @react-three/fiber @react-three/drei
5) npm install -D tailwindcss postcss autoprefixer && npx tailwindcss init -p
6) configure Tailwind per docs (or remove Tailwind usage in this file)
7) Replace src/App.jsx with this file, run npm run dev

Notes:
- This is an MVP scaffold: it simulates MP behaviour with simple heuristics.
- For production: move state to backend, secure auth, add AI/NLP for diary -> MP mapping,
  add blockchain integration for NFT/SBT, and expert moderation flows.

*/

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";

// -------------------------
// Utility: simple sentiment mapping (heuristic)
// -------------------------
function analyzeMood(text) {
  if (!text || text.trim() === "") return { mood: "neutral", score: 0 };
  const lo = text.toLowerCase();
  const positive = ["happy", "good", "楽しい", "うれ", "ありがとう", "安心", "楽"];
  const negative = ["つら", "悲しい", "苦しい", "怒", "怖", "疲", "しんど"];
  let score = 0;
  positive.forEach((k) => lo.includes(k) && score++);
  negative.forEach((k) => lo.includes(k) && score--);
  if (score > 0) return { mood: "happy", score };
  if (score < 0) return { mood: "sad", score };
  return { mood: "neutral", score };
}

// -------------------------
// MP Avatar component (SVG)
// - aura color and facial expression change by mood
// -------------------------
function MPAvatar({ mood }) {
  const auraColor = mood === "happy" ? "#88CCFF" : mood === "sad" ? "#9BB7D5" : "#BFDFFF"; // soft blues
  const eyePath = mood === "happy" ? "M20 22 q8 8 16 0" : mood === "sad" ? "M20 26 q8 -8 16 0" : "M20 24 q8 0 16 0";
  const mouth = mood === "happy" ? "M28 34 q8 8 16 0" : mood === "sad" ? "M28 36 q8 -4 16 0" : "M28 35 q8 0 16 0";

  return (
    <div className="w-full flex flex-col items-center gap-2">
      <svg width="160" height="160" viewBox="0 0 80 80">
        {/* aura */}
        <circle cx="40" cy="32" r="30" fill={auraColor} opacity="0.45" />
        {/* head */}
        <circle cx="40" cy="28" r="16" fill="#FFFFFF" stroke="#2B6CB0" strokeWidth="1.5" />
        {/* eyes */}
        <path d={eyePath} stroke="#0B3D91" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d={`M40 20`} stroke="none" />
        {/* mouth */}
        <path d={mouth} stroke="#0B3D91" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
      <div className="text-sm text-slate-600">MP (あなたの鏡) — {mood}</div>
    </div>
  );
}

// -------------------------
// Gift Cyclone (three.js via @react-three/fiber)
// - two helices of points that slowly rotate
// - spheres represent gifts; length builds as gifts are added
// -------------------------
function HelixPoints({ gifts = [], radius = 1.6, turns = 4, height = 6 }) {
  const groupRef = useRef();
  useFrame(({ clock }) => {
    if (groupRef.current) groupRef.current.rotation.y = clock.getElapsedTime() * 0.12;
  });

  // Arrange gifts along a double helix
  const positions = useMemo(() => {
    const pts = [];
    const n = Math.max(8, gifts.length);
    for (let i = 0; i < gifts.length; i++) {
      const t = (i / Math.max(1, gifts.length - 1)) * Math.PI * 2 * turns;
      const y = (-height / 2) + (i / Math.max(1, gifts.length - 1)) * height;
      const x1 = Math.cos(t) * radius;
      const z1 = Math.sin(t) * radius;
      const x2 = Math.cos(t + Math.PI) * radius;
      const z2 = Math.sin(t + Math.PI) * radius;
      // alternate assignment to two strands
      if (i % 2 === 0) pts.push({ pos: [x1, y, z1], color: gifts[i].color || "#80b7ff" , scale: 0.14});
      else pts.push({ pos: [x2, y, z2], color: gifts[i].color || "#CDE8FF", scale: 0.12});
    }
    return pts;
  }, [gifts, radius, turns, height]);

  return (
    <group ref={groupRef}>
      {positions.map((p, idx) => (
        <mesh key={idx} position={p.pos}>
          <sphereGeometry args={[p.scale, 16, 16]} />
          <meshStandardMaterial color={p.color} emissive={p.color} emissiveIntensity={0.25} />
        </mesh>
      ))}
    </group>
  );
}

function GiftCyclone({ gifts }) {
  return (
    <div className="w-full h-64 bg-white rounded-lg shadow-sm">
      <Canvas camera={{ position: [0, 0, 8], fov: 50 }}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[5, 5, 5]} intensity={0.6} />
        <HelixPoints gifts={gifts} />
        <OrbitControls enablePan={false} enableZoom={false} enableRotate={false} />
      </Canvas>
    </div>
  );
}

// -------------------------
// Main App
// -------------------------
export default function App() {
  const [diaryText, setDiaryText] = useState("");
  const [entries, setEntries] = useState(() => {
    try {
      const raw = localStorage.getItem("nb_entries_v1");
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  });

  const lastEntry = entries[entries.length - 1] || null;
  const mood = lastEntry ? analyzeMood(lastEntry.text).mood : "neutral";

  useEffect(() => {
    localStorage.setItem("nb_entries_v1", JSON.stringify(entries));
  }, [entries]);

  function addEntry(e) {
    e.preventDefault();
    const text = diaryText.trim();
    if (!text) return;
    const entry = { id: Date.now(), text, createdAt: new Date().toISOString(), color: pickColorFromText(text) };
    setEntries((s) => [...s, entry]);
    setDiaryText("");
  }

  function pickColorFromText(text) {
    const mood = analyzeMood(text).mood;
    if (mood === "happy") return "#66CCFF";
    if (mood === "sad") return "#8FB6D6";
    return "#BFDFFF";
  }

  function clearAll() {
    if (!confirm("全てのエントリを消しますか？")) return;
    setEntries([]);
    localStorage.removeItem("nb_entries_v1");
  }

  return (
    <div className="min-h-screen bg-sky-50 p-6 font-sans">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white font-bold">NB</div>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">NEO BOUNDARY</h1>
            <p className="text-sm text-slate-500">ミラーリングアバター（MP）とGift Cycloneで内面の旅を可視化</p>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Diary input & entries */}
          <section className="lg:col-span-2 bg-white p-4 rounded-lg shadow-sm">
            <h2 className="text-lg font-semibold mb-3">今日のダイアリー</h2>
            <form onSubmit={addEntry} className="flex flex-col gap-3">
              <textarea className="w-full p-3 rounded-md border border-slate-200" rows={4} value={diaryText} onChange={(e) => setDiaryText(e.target.value)} placeholder="今日の気持ちや出来事を自由に書いてみてください。" />
              <div className="flex items-center gap-2">
                <button className="px-4 py-2 bg-sky-600 text-white rounded-md">記録する</button>
                <button type="button" onClick={() => { setDiaryText(""); }} className="px-3 py-2 border rounded-md">クリア</button>
                <button type="button" onClick={clearAll} className="ml-auto text-sm text-red-500">全部消す</button>
              </div>
            </form>

            <div className="mt-4">
              <h3 className="text-sm font-medium text-slate-600">最近の記録</h3>
              <ul className="mt-3 space-y-2 max-h-40 overflow-y-auto">
                {entries.slice().reverse().map((en) => (
                  <li key={en.id} className="p-2 rounded-md border border-slate-100 bg-slate-50">
                    <div className="text-sm text-slate-700">{en.text}</div>
                    <div className="text-xs text-slate-400 mt-1">{new Date(en.createdAt).toLocaleString()}</div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Right: MP Avatar + Gift Cyclone */}
          <aside className="flex flex-col gap-4">
            <div className="bg-white p-4 rounded-lg shadow-sm flex flex-col items-center">
              <MPAvatar mood={mood} />
              <div className="mt-3 w-full text-xs text-slate-500 text-center">MPはあなたの日記を反映して変化します。日々の小さな気づきを記録してみてください。</div>
            </div>

            <div className="bg-white p-4 rounded-lg shadow-sm">
              <h3 className="text-sm font-medium mb-2">Gift Cyclone</h3>
              <GiftCyclone gifts={entries} />
              <div className="text-xs text-slate-500 mt-2">二重らせんはあなたのギフト蓄積を表します。長さを目標にしてみましょう。</div>
            </div>
          </aside>
        </main>

        <footer className="mt-6 text-xs text-slate-500">プロトタイプ — ローカルで動きます。バックエンド、認証、AI解析は未実装。</footer>
      </div>
    </div>
  );
}
