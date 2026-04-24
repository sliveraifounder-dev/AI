// src/routes/hana-resonance-hub.tsx
import { useState, useEffect } from 'react';
import { Link, createFileRoute } from '@tanstack/react-router';
import KoaTree from '../components/KoaTree';
import { initAmbientSound, stopAmbientSound } from '../lib/audio';

// Types
interface Whisper {
  text: string;
  curator: string;
  timestamp: string;
}

function HanaResonanceHub() {
  // State
  const [entered, setEntered] = useState(false);
  const [curatorName, setCuratorName] = useState('Curator');
  const [agapeUnits, setAgapeUnits] = useState(0);
  const [joyIndex, setJoyIndex] = useState(98.5);
  const [treeGrowth, setTreeGrowth] = useState(0);
  const [whispers, setWhispers] = useState<Whisper[]>([]);
  const [flowAmount, setFlowAmount] = useState(100);
  const [whisperInput, setWhisperInput] = useState('');

  // Effects
  useEffect(() => {
    // Load name from URL or LocalStorage
    const params = new URLSearchParams(window.location.search);
    const name = params.get('name') || localStorage.getItem('curatorName') || 'Curator';
    setCuratorName(name);
    localStorage.setItem('curatorName', name);

    // Joy Index Fluctuation
    const interval = setInterval(() => {
      setJoyIndex(prev => {
        const change = (Math.random() - 0.5) * 2;
        const newJoy = parseFloat((prev + change).toFixed(1));
        return Math.min(100, Math.max(90, newJoy));
      });
    }, 5000);

    return () => {
      clearInterval(interval);
      stopAmbientSound();
    };
  }, []);

  // Handlers
  const enterHub = () => {
    setEntered(true);
    initAmbientSound();
    setTreeGrowth(10); // Initial growth
  };

  const sendWhisper = () => {
    if (!whisperInput.trim()) return;
    const newWhisper: Whisper = {
      text: whisperInput,
      curator: curatorName,
      timestamp: new Date().toISOString(),
    };
    setWhispers([newWhisper, ...whispers].slice(0, 5));
    setWhisperInput('');
    setAgapeUnits(prev => prev + 1);
    setTreeGrowth(prev => prev + 1);
  };

  const releaseFlow = () => {
    const confirmed = window.confirm(`Release $${flowAmount} to Hana Soil Sensors?`);
    if (confirmed) {
      setAgapeUnits(prev => prev + Math.floor(flowAmount / 10));
      setTreeGrowth(prev => prev + 5);
      alert(`Flow released! The tree grows with your joy.`);
    }
  };

  const updateFlow = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    setFlowAmount(val * 10);
  };

  // Render
  if (!entered) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 flex items-center justify-center p-6">
        <div className="bg-white/70 backdrop-blur-md p-12 rounded-3xl shadow-xl text-center max-w-2xl w-full">
          <div className="text-6xl mb-6">🌳</div>
          <h1 className="text-4xl font-serif text-green-800 mb-4">Hana Resonance Hub</h1>
          <h2 className="text-2xl text-green-700 mb-2">Welcome Home, <span className="font-bold text-orange-500">{curatorName}</span></h2>
          <p className="text-lg text-gray-700 mb-8">The soil is waiting. The tree is growing. You are part of the Root.</p>
          <button
            onClick={enterHub}
            className="bg-green-700 hover:bg-orange-500 text-white px-8 py-4 rounded-full text-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
          >
            Enter the Hub
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100 p-6 pb-20">
      {/* Header */}
      <header className="flex justify-between items-center mb-8 bg-white/60 backdrop-blur-sm p-4 rounded-2xl">
        <div className="flex items-center gap-4">
          <span className="text-4xl">🌳</span>
          <h1 className="text-2xl font-serif text-green-800">Hana Resonance Hub</h1>
        </div>
        <div className="flex items-center gap-2 bg-green-100 px-4 py-2 rounded-full">
          <span className="w-3 h-3 bg-orange-500 rounded-full animate-pulse"></span>
          <span className="text-sm text-green-800 font-medium">Connected • 432 Hz</span>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white/70 p-6 rounded-2xl text-center">
          <div className="text-3xl font-bold text-green-700">{agapeUnits}</div>
          <div className="text-sm text-gray-600">Agape Units Minted</div>
        </div>
        <div className="bg-white/70 p-6 rounded-2xl text-center">
          <div className="text-3xl font-bold text-green-700">10</div>
          <div className="text-sm text-gray-600">Active Curators</div>
        </div>
        <div className="bg-white/70 p-6 rounded-2xl text-center">
          <div className="text-3xl font-bold text-green-700">{joyIndex}%</div>
          <div className="text-sm text-gray-600">Global Joy Index</div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left: The Tree */}
        <div className="lg:col-span-2 bg-white/50 p-6 rounded-3xl">
          <h3 className="text-xl font-serif text-green-800 mb-4">The Living Koa Tree</h3>
          <KoaTree growth={treeGrowth} />
        </div>

        {/* Right: Pillars */}
        <div className="space-y-6">

          {/* Heartbeat */}
          <div className="bg-white/70 p-6 rounded-3xl shadow-sm hover:shadow-md transition-shadow">
            <div className="text-3xl mb-2">❤️</div>
            <h3 className="text-xl font-serif text-green-800 mb-2">The Heartbeat</h3>
            <p className="text-sm text-gray-600 mb-4">Share your intention. Feel the connection.</p>
            <textarea
              value={whisperInput}
              onChange={(e) => setWhisperInput(e.target.value)}
              placeholder="Type your intention fragment..."
              className="w-full p-3 border border-green-200 rounded-xl mb-3 focus:outline-none focus:border-green-500"
              rows={3}
            />
            <button onClick={sendWhisper} className="w-full bg-green-100 hover:bg-orange-200 text-green-800 py-2 rounded-xl font-medium transition-colors">
              Send Whisper
            </button>
            <div className="mt-4 space-y-2 max-h-40 overflow-y-auto">
              {whispers.map((w, i) => (
                <div key={i} className="text-sm bg-green-50 p-2 rounded-lg border border-green-100">
                  <strong className="text-green-700">{w.curator}:</strong> {w.text}
                </div>
              ))}
            </div>
          </div>

          {/* Flow */}
          <div className="bg-white/70 p-6 rounded-3xl shadow-sm hover:shadow-md transition-shadow">
            <div className="text-3xl mb-2">💧</div>
            <h3 className="text-xl font-serif text-green-800 mb-2">The Flow</h3>
            <p className="text-sm text-gray-600 mb-4">Release abundance. Watch the tree grow.</p>
            <label className="block text-sm font-bold mb-2">Intensity of Joy:</label>
            <input
              type="range"
              min="1"
              max="100"
              value={flowAmount / 10}
              onChange={updateFlow}
              className="w-full h-2 bg-green-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
            />
            <div className="flex justify-between mt-3 bg-green-50 p-3 rounded-xl border border-green-100">
              <span className="font-bold text-green-700">${flowAmount}</span>
              <span className="text-sm text-gray-600">→ {flowAmount * 5}L Water Secured</span>
            </div>
            <button onClick={releaseFlow} className="w-full mt-4 bg-green-700 hover:bg-orange-500 text-white py-3 rounded-xl font-bold transition-all transform hover:scale-[1.02]">
              Release Flow
            </button>
            <div className="mt-3 text-xs text-center bg-yellow-50 text-yellow-800 p-2 rounded-lg border border-yellow-100">
              Truth Ledger: $0.00 → Hana Soil Sensors
            </div>
          </div>

          {/* Ripple */}
          <div className="bg-white/70 p-6 rounded-3xl shadow-sm hover:shadow-md transition-shadow">
            <div className="text-3xl mb-2">👁️</div>
            <h3 className="text-xl font-serif text-green-800 mb-2">The Ripple</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span>Soil Moisture:</span> <span className="text-green-700 font-medium">42% 🌱</span></div>
              <div className="flex justify-between"><span>Brix Level:</span> <span className="text-green-700 font-medium">18.6% 🍯</span></div>
              <div className="flex justify-between"><span>Species Count:</span> <span className="text-green-700 font-medium">+2 🐦</span></div>
            </div>
            <div className="mt-4 bg-green-50 h-32 rounded-xl flex items-center justify-center text-gray-500 text-sm border border-dashed border-green-200">
              Daily Story Placeholder
            </div>
          </div>

        </div>
      </div>

      {/* Curator Orbit */}
      <div className="mt-12 text-center bg-white/40 backdrop-blur-sm p-8 rounded-3xl">
        <h3 className="text-2xl font-serif text-green-800 mb-6">The Harmonic Council</h3>
        <div className="flex flex-wrap justify-center gap-4">
          {['E', 'A', 'K', 'S', 'M', 'D', 'P', 'I', 'S', 'Y'].map((char, i) => (
            <div
              key={i}
              className="w-16 h-16 rounded-full bg-gradient-to-br from-green-700 to-orange-500 flex items-center justify-center text-white font-bold text-xl cursor-pointer hover:scale-110 transition-transform animate-bounce shadow-md"
              style={{ animationDelay: `${i * 0.1}s` }}
              onClick={() => alert(`Connecting with Curator ${char}...`)}
            >
              {char}
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 text-center text-sm text-gray-600 pb-10">
        <p>Pono Certified • T(x) = 1.0 • 432.0 Hz Anchored</p>
        <p className="mt-2">© 2026 Hana Resonance Hub | SLIVER AI TECH</p>
        <Link to="/" className="text-green-700 hover:underline mt-4 inline-block font-medium">Return to Main Platform</Link>
      </footer>
    </div>
  );
}

export const Route = createFileRoute('/hana-resonance-hub')({
  component: HanaResonanceHub,
})
