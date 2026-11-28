import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { audioEngine } from './audio/AudioEngine';

// ═══════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════
type GhostInfo = { name: string; story: string; color: string };
type CursorType = 'default' | 'hand' | 'terrified' | 'eye' | 'book';
type RoomId = 'attic' | 'master' | 'nursery' | 'hallway' | 'library' | 'dining' | 'kitchen' | 'basement';

type Room = {
  id: RoomId;
  name: string;
  x: number; y: number; w: number; h: number;
  activity: number;
  description: string;
  ghosts: GhostInfo[];
  icon: string;
  temperature: string;
  emf: string;
  dangerLevel: string;
  bgImage?: string;
  particleType: 'dust' | 'fire' | 'water' | 'blood' | 'chains' | 'books';
  lighting: 'moonlight' | 'candles' | 'dim' | 'dark';
};

// ═══════════════════════════════════════════
// SALLES
// ═══════════════════════════════════════════
const ROOMS: Room[] = [
  { id: 'attic', name: "Le Grenier", x: 3, y: 0, w: 2, h: 1, activity: 92,
    description: "Des poussières dansent dans les rais de lune. Un rocking chair bouge tout seul. Des murmures glissent entre les poutres apparentes. Un enfant joue avec des balles de laine pourpre.",
    icon: '🕯️', temperature: '-4°C', emf: '9.7 mG', dangerLevel: 'Classe IV',
    bgImage: './images/attic-scene.jpg', particleType: 'dust', lighting: 'moonlight',
    ghosts: [
      { name: 'La Veuve en Blanc', story: "Elle attend son mari, perdu en mer en 1897. Ses larmes laissent des traces de sel sur les planchers.", color: '#bfe3ff' },
      { name: 'Le Petit Thomas', story: "Des rires d'enfant résonnent. Une petite empreinte apparaît sur la fenêtre.", color: '#ffd6e8' },
    ]},
  { id: 'master', name: "La Chambre Maîtresse", x: 2, y: 1, w: 2, h: 1, activity: 78,
    description: "Le lit à baldaquin est parfaitement fait, mais les draps sont glacials. Une boîte à musique s'ouvre seule à 3h du matin. Le portrait en face du lit vous suit.",
    icon: '🛏️', temperature: '-2°C', emf: '7.2 mG', dangerLevel: 'Classe III',
    bgImage: './images/ghost-portrait.jpg', particleType: 'fire', lighting: 'candles',
    ghosts: [ { name: 'Lord Ashcroft', story: "Empoisonné par sa troisième épouse. Il fixe depuis le tableau à huile, ses yeux suivant vos moindres mouvements.", color: '#c9b8ff' } ]},
  { id: 'nursery', name: "La Chambre d'Enfant", x: 4, y: 1, w: 1, h: 1, activity: 65,
    description: "Des toiles d'araignées pendent d'un berceau. Une poupée de porcelaine tourne la tête. Les jouets bougent la nuit.",
    icon: '🧸', temperature: '-1°C', emf: '5.8 mG', dangerLevel: 'Classe III',
    bgImage: './images/mirror-ghost.jpg', particleType: 'dust', lighting: 'moonlight',
    ghosts: [ { name: "La Fille du Fabricant", story: "Son père faisait des poupées avec de vrais cheveux. Maintenant, les yeux des poupées suivent les visiteurs.", color: '#ffc9c9' } ]},
  { id: 'hallway', name: 'Le Grand Couloir', x: 0, y: 1, w: 2, h: 1, activity: 55,
    description: "Le couloir craque à chaque pas. Des chandelles vacillent sans vent. Des traces humides apparaissent sur le parquet.",
    icon: '🚪', temperature: '+1°C', emf: '4.3 mG', dangerLevel: 'Classe II',
    bgImage: './images/crypt-door.jpg', particleType: 'dust', lighting: 'candles',
    ghosts: [ { name: 'Le Majordome', story: "Il redresse les tableaux à 2h du matin, quarante ans après son décès. Vous entendez ses pas derrière vous.", color: '#d9d9d9' } ]},
  { id: 'library', name: 'La Bibliothèque', x: 0, y: 2, w: 2, h: 1, activity: 71,
    description: "Les pages tournent seules. Un grimoire ancien s'ouvre sur un sortilège interdit. Un courant d'air glacé suinte d'un mur secret.",
    icon: '📚', temperature: '-3°C', emf: '6.5 mG', dangerLevel: 'Classe III',
    bgImage: './images/spooky-library.jpg', particleType: 'books', lighting: 'candles',
    ghosts: [ { name: 'Professeur Darkwood', story: "Il s'est enterré dans l'occultisme. Ses notes avertissent de « celui qui répond ». Le grimoire tourne ses propres pages.", color: '#b0ffd6' } ]},
  { id: 'dining', name: 'La Salle à Manger', x: 2, y: 2, w: 2, h: 1, activity: 84,
    description: "Table dressée pour douze depuis un siècle. La vaisselle vibre. Les assiettes tournent. Des couverts se lèvent et tombent.",
    icon: '🍽️', temperature: '-5°C', emf: '8.4 mG', dangerLevel: 'Classe IV',
    bgImage: './images/dining-haunt.jpg', particleType: 'fire', lighting: 'candles',
    ghosts: [ { name: 'Les Invités Affamés', story: "Douze convives empoisonnés à Noël 1889. Ils attendent toujours leur dessert, qui n'arrivera jamais.", color: '#ffe0a8' } ]},
  { id: 'kitchen', name: 'La Cuisine', x: 4, y: 2, w: 1, h: 1, activity: 48,
    description: "Des casseroles rouillées pendent. L'odeur de pain brûlé persiste. Les couteaux vibrent sur le billot ensanglanté.",
    icon: '🔪', temperature: '0°C', emf: '3.1 mG', dangerLevel: 'Classe II',
    bgImage: './images/haunted-bg.jpg', particleType: 'blood', lighting: 'dim',
    ghosts: [ { name: 'Marguerite la Cuisinière', story: "Elle jurait que la maison l'avait poussée. Le livre de recettes garde son secret.", color: '#ffb380' } ]},
  { id: 'basement', name: 'La Cave', x: 1, y: 3, w: 3, h: 1, activity: 98,
    description: "Les marches craquent dangereusement. Quelque chose dégoutte du plafond. Des chaînes pendent aux crochets de fer. Vous êtes observé.",
    icon: '⛓️', temperature: '-8°C', emf: '9.9 mG', dangerLevel: 'CLASSE V ⛧',
    bgImage: './images/cellar-dark.jpg', particleType: 'chains', lighting: 'dark',
    ghosts: [
      { name: 'La Chose dans le Coin', story: "Elle n'a pas de nom. Ne la regardez pas directement. Elle vous voit quand même.", color: '#8a2be2' },
      { name: 'La Voix qui Murmure', story: "Elle connaît votre nom. Elle l'a toujours connu. Elle chuchote vos secrets.", color: '#ff3333' },
    ]},
];

// ═══════════════════════════════════════════
// HOOKS
// ═══════════════════════════════════════════
function useTypewriter(text: string, speed = 35, startDelay = 0) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);
  useEffect(() => {
    setDisplayed(''); setDone(false);
    let i = 0;
    const tid = setTimeout(() => {
      const iv = setInterval(() => {
        if (i < text.length) { setDisplayed(text.slice(0, i + 1)); i++; }
        else { setDone(true); clearInterval(iv); }
      }, speed);
    }, startDelay);
    return () => clearTimeout(tid);
  }, [text, speed, startDelay]);
  return { displayed, done };
}

function useMousePosition() {
  const [pos, setPos] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  useEffect(() => {
    const h = (e: MouseEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener('mousemove', h);
    return () => window.removeEventListener('mousemove', h);
  }, []);
  return pos;
}

// ═══════════════════════════════════════════
// PARTICULES PAR SALLE
// ═══════════════════════════════════════════
function RoomParticles({ type, intensity }: { type: Room['particleType']; intensity: number }) {
  const count = Math.min(40, 15 + Math.floor(intensity / 3));

  const particles = useMemo(() => {
    return Array.from({ length: count }).map((_, i) => {
      const speed = 8 + Math.random() * 20;
      let color = '#c8b898', size = 1 + Math.random() * 3;
      if (type === 'fire') { color = Math.random() > 0.5 ? '#ff8833' : '#ff4400'; size = 2 + Math.random() * 4; }
      else if (type === 'water') { color = '#4488ff'; size = 2 + Math.random() * 3; }
      else if (type === 'blood') { color = Math.random() > 0.3 ? '#991b1b' : '#450a0a'; size = 1 + Math.random() * 2; }
      else if (type === 'chains') { color = '#666'; size = 3 + Math.random() * 5; }
      else if (type === 'books') { color = Math.random() > 0.5 ? '#e8d4a0' : '#b09060'; size = 1 + Math.random() * 2; }
      return { id: i, left: Math.random() * 100, size, color, duration: speed, delay: Math.random() * 15, opacity: 0.3 + Math.random() * 0.4 };
    });
  }, [type, count]);

  if (type === 'fire') {
    return (
      <div className="fixed inset-0 pointer-events-none z-[6]">
        {particles.map(p => (
          <div key={p.id} className="absolute rounded-full" style={{
            left: `${p.left}%`, bottom: '-5%', width: p.size, height: p.size,
            background: `radial-gradient(circle, ${p.color}, transparent)`,
            boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            animation: `fireRise${p.id} ${p.duration}s linear infinite`,
            animationDelay: `${p.delay}s`,
            opacity: p.opacity * (intensity / 100),
          }} />
        ))}
        <style>{particles.map(p => `
          @keyframes fireRise${p.id} {
            0% { transform: translateY(0) translateX(0) scale(1); opacity: 0; }
            10% { opacity: 1; }
            50% { transform: translateY(-50vh) translateX(${Math.random() * 20 - 10}px) scale(0.5); }
            100% { transform: translateY(-100vh) translateX(${Math.random() * 30 - 15}px) scale(0); opacity: 0; }
          }`).join('\n')}</style>
      </div>
    );
  }

  if (type === 'blood') return (
    <div className="fixed inset-0 pointer-events-none z-[6]">
      {particles.map(p => (
        <div key={p.id} className="absolute rounded-full" style={{
          left: `${p.left}%`, top: `-${Math.random() * 10}%`, width: p.size, height: p.size * 2,
          background: p.color,
          animation: `bloodDrop ${p.duration * 0.8}s ease-in infinite`, animationDelay: `${p.delay}s`,
          opacity: p.opacity * 0.6,
        }} />
      ))}
      <style>{`
        @keyframes bloodDrop {
          0% { transform: translateY(0); opacity: 0; }
          10% { opacity: 0.8; }
          100% { transform: translateY(105vh); opacity: 0; }
        }
      `}</style>
    </div>
  );

  if (type === 'chains') return (
    <div className="fixed inset-0 pointer-events-none z-[6]">
      {particles.slice(0, 20).map(p => (
        <div key={p.id} className="absolute" style={{
          left: `${p.left}%`, top: `${Math.random() * 80}%`, width: p.size * 2, height: p.size * 0.6,
          background: `linear-gradient(90deg, transparent, ${p.color}, transparent)`,
          animation: `chainSwing ${p.duration}s ease-in-out infinite`, animationDelay: `${p.delay}s`,
          opacity: 0.4 * (intensity / 100),
        }} />
      ))}
      <style>{`
        @keyframes chainSwing {
          0%, 100% { transform: translateX(0) rotate(0deg); }
          25% { transform: translateX(10px) rotate(5deg); }
          75% { transform: translateX(-10px) rotate(-5deg); }
        }
      `}</style>
    </div>
  );

  if (type === 'water') return (
    <div className="fixed inset-0 pointer-events-none z-[6]">
      {particles.map(p => (
        <div key={p.id} className="absolute rounded-full" style={{
          left: `${p.left}%`, top: `-5%`, width: p.size, height: p.size,
          background: `radial-gradient(circle at 30% 30%, #aaccff, ${p.color})`,
          animation: `waterDrop ${p.duration}s ease-in infinite`, animationDelay: `${p.delay}s`,
          opacity: p.opacity,
        }} />
      ))}
      <style>{`
        @keyframes waterDrop {
          0% { transform: translateY(0); opacity: 0; }
          10% { opacity: 0.8; }
          100% { transform: translateY(105vh); opacity: 0; }
        }
      `}</style>
    </div>
  );

  // Default: dust / books / general
  return (
    <div className="fixed inset-0 pointer-events-none z-[5]">
      {particles.map(p => (
        <div key={p.id} className="dust absolute rounded-full" style={{
          left: `${p.left}%`, width: p.size, height: p.size,
          opacity: p.opacity * (intensity / 200),
          animationDuration: `${p.duration}s`, animationDelay: `${p.delay}s`,
          background: type === 'books'
            ? `radial-gradient(circle, ${p.color}, transparent)`
            : 'radial-gradient(circle, rgba(220,200,180,0.7), transparent)',
        }} />
      ))}
    </div>
  );
}

function SceneMoodLayer({ room, level, surge }: { room: Room | null; level: number; surge: boolean }) {
  const accent = !room ? '#7f1d1d'
    : room.id === 'basement' ? '#7c3aed'
    : room.id === 'library' ? '#34d399'
    : room.id === 'dining' ? '#f59e0b'
    : room.id === 'nursery' ? '#f9a8d4'
    : room.id === 'attic' ? '#93c5fd'
    : '#ef4444';
  const power = Math.min(1, level / 100);

  return (
    <div className="fixed inset-0 pointer-events-none z-[2] overflow-hidden">
      <div className="absolute inset-0 mood-gradient" style={{
        background: `radial-gradient(circle at 20% 18%, ${accent}${Math.round(28 + power * 36).toString(16)} 0%, transparent 34%), radial-gradient(circle at 82% 70%, rgba(255,80,40,${0.06 + power * 0.08}) 0%, transparent 30%)`,
      }} />
      <div className={`absolute inset-0 spectral-surge ${surge ? 'spectral-surge-on' : ''}`} style={{ '--surge-color': accent } as React.CSSProperties} />
      <div className="absolute -top-24 left-1/2 w-[40vw] h-[140vh] -translate-x-1/2 rotate-12 light-column" style={{
        background: `linear-gradient(to bottom, ${accent}22, transparent 55%)`,
        opacity: room?.lighting === 'moonlight' ? 0.35 : room?.lighting === 'candles' ? 0.18 : 0.1,
      }} />
      {level > 75 && (
        <div className="absolute inset-0 danger-pulse" style={{ boxShadow: `inset 0 0 ${80 + level}px ${accent}22` }} />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════
// COMPOSANTS
// ═══════════════════════════════════════════

// ── Curseur contextuel ──
function CustomCursor({ type, x, y }: { type: CursorType; x: number; y: number }) {
  const content = useMemo(() => {
    switch (type) {
      case 'hand':
        return <svg width="36" height="36" viewBox="0 0 36 36" className="drop-shadow-lg"><circle cx="18" cy="18" r="16" fill="rgba(255,80,80,0.1)" stroke="#ff4444" strokeWidth="1.5" opacity="0.8" /><text x="18" y="23" textAnchor="middle" fontSize="18">👆</text></svg>;
      case 'terrified':
        return <svg width="40" height="40" viewBox="0 0 40 40" className="drop-shadow-lg"><circle cx="20" cy="20" r="18" fill="rgba(180,0,0,0.2)" stroke="#ff0000" strokeWidth="2" /><text x="20" y="26" textAnchor="middle" fontSize="20">😱</text></svg>;
      case 'eye':
        return <svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="none" stroke="#88aaff" strokeWidth="1.5" opacity="0.6" /><text x="16" y="22" textAnchor="middle" fontSize="14">👁️</text></svg>;
      case 'book':
        return <svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="none" stroke="#b09060" strokeWidth="1.5" opacity="0.6" /><text x="16" y="22" textAnchor="middle" fontSize="16">📖</text></svg>;
      default:
        return <svg width="28" height="28" viewBox="0 0 28 28" className="drop-shadow-lg"><circle cx="14" cy="14" r="12" fill="rgba(255,220,100,0.12)" stroke="#ffcc66" strokeWidth="1.2" /><circle cx="14" cy="14" r="3" fill="#ffdd88" opacity="0.7" /></svg>;
    }
  }, [type]);
  return <div className="custom-cursor fixed pointer-events-none z-[10000]" style={{ left: x, top: y }}>{content}</div>;
}

// ── Boussole ──
function ParanormalMeter({ level }: { level: number }) {
  const angle = (level / 100) * 120 - 60;
  const [needle, setNeedle] = useState(angle);
  const [flicker, setFlicker] = useState(false);

  useEffect(() => {
    const iv = setInterval(() => {
      const jitter = (Math.random() - 0.5) * (level > 70 ? 30 : level > 40 ? 15 : 8);
      setNeedle(angle + jitter);
      setFlicker(level > 75 && Math.random() > 0.55);
    }, 90);
    return () => clearInterval(iv);
  }, [angle, level]);

  const polar = (deg: number, r: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return [150 + Math.cos(rad) * r, 150 + Math.sin(rad) * r];
  };
  const arcPath = (from: number, to: number, r: number) => {
    const [x1, y1] = polar(from, r); const [x2, y2] = polar(to, r);
    return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
  };

  const status = level < 20 ? { t: '✦ Calme plat', c: '#4ade80' }
    : level < 40 ? { t: '⚠ Points froids', c: '#facc15' }
    : level < 60 ? { t: '👻 Activité', c: '#f97316' }
    : level < 80 ? { t: '☠ Haute activité', c: '#ef4444' }
    : { t: '⛧ DANGER CRITIQUE', c: '#ff0000' };

  return (
    <div className={`relative bg-gradient-to-b from-[#0a0608] to-[#120a0c] border-2 border-[#3a1a1a] rounded-2xl p-4 overflow-hidden ${flicker ? 'shake' : ''}`}
      style={{ boxShadow: `0 0 50px rgba(153,27,27,${level / 500})` }}>
      <div className="absolute inset-0 scanlines opacity-20" />
      <div className="relative z-10">
        <div className="text-center">
          <div className="font-creepy text-xl text-red-400 tracking-[0.15em]">BOUSSOLE PARANORMALE</div>
          <div className="text-[8px] text-stone-600 font-ui uppercase tracking-[0.2em]">Scanner Ectoplasmique Pro v3.7</div>
        </div>
        <svg viewBox="0 0 300 200" className="w-full max-w-sm mx-auto">
          <circle cx="150" cy="150" r="118" fill="none" stroke="#0a0508" strokeWidth="10" />
          <circle cx="150" cy="150" r="112" fill="#080406" stroke="#1a0c0e" strokeWidth="2" />
          <path d={`${arcPath(-60, -20, 98)} L ${polar(-20, 72).join(' ')} A 72 72 0 0 0 ${polar(-60, 72).join(' ')} Z`} fill="#4ade80" opacity="0.18" />
          <path d={`${arcPath(-20, 20, 98)} L ${polar(20, 72).join(' ')} A 72 72 0 0 0 ${polar(-20, 72).join(' ')} Z`} fill="#facc15" opacity="0.18" />
          <path d={`${arcPath(20, 60, 98)} L ${polar(60, 72).join(' ')} A 72 72 0 0 0 ${polar(20, 72).join(' ')} Z`} fill="#ef4444" opacity="0.28" />
          {Array.from({ length: 25 }).map((_, i) => {
            const deg = -60 + i * 5;
            const [x1, y1] = polar(deg, 72); const [x2, y2] = polar(deg, i % 5 === 0 ? 85 : 78);
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i % 5 === 0 ? '#8a6a5a' : '#3a2a1a'} strokeWidth={i % 5 === 0 ? 1.5 : 0.5} />;
          })}
          {[['CALME', '#4ade80', -40], ['PRUDENCE', '#facc15', 0], ['DANGER', '#ef4444', 40]].map(([l, c, d], i) => {
            const [x, y] = polar(d as number, 92);
            return <text key={i} x={x} y={y} textAnchor="middle" fill={c as string} fontSize="8" fontFamily="Inter" fontWeight="600" opacity="0.7">{l as string}</text>;
          })}
          <circle cx="150" cy="150" r="68" fill="none" stroke="#1a0c0e" strokeWidth="1" />
          <circle cx="150" cy="150" r="18" fill="#0a0508" stroke="#3a1818" strokeWidth="2" />
          <circle cx="150" cy="150" r="9" fill="#ff2222" className="candle" />
          <circle cx="150" cy="150" r="4" fill="#ff6666" opacity="0.8" />
          <g style={{ transform: `rotate(${needle}deg)`, transformOrigin: '150px 150px' }} className="needle">
            <path d="M150,150 L147,78 L150,64 L153,78 Z" fill="url(#ng)" stroke="#660000" strokeWidth="0.5" />
            <defs><linearGradient id="ng" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff0000" /><stop offset="100%" stopColor="#880000" /></linearGradient></defs>
          </g>
          <rect x="102" y="162" width="96" height="28" rx="4" fill="#050208" stroke="#2a1414" strokeWidth="1.5" />
          <text x="150" y="181" textAnchor="middle" fill="#ff3333" fontFamily="Special Elite" fontSize="15" letterSpacing="2">{level.toFixed(1)} %</text>
        </svg>
        <div className="text-center mt-1 font-ui text-sm" style={{ color: status.c, textShadow: `0 0 10px ${status.c}` }}>{status.t}</div>
      </div>
    </div>
  );
}

// ── Oeil ──
function TrackingEye({ x, y, size = 48 }: { x: number; y: number; size?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const angle = Math.atan2(y - (r.top + r.height / 2), x - (r.left + r.width / 2));
    const dist = Math.min(Math.sqrt(Math.pow(x - r.left - r.width / 2, 2) + Math.pow(y - r.top - r.height / 2, 2)) / 20, 7);
    const pupil = ref.current.querySelector('.p') as HTMLElement;
    if (pupil) pupil.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px)`;
  }, [x, y]);

  const bk = Math.floor(6 + Math.random() * 4);
  return (
    <div ref={ref} style={{ width: size, height: size * 0.65, position: 'relative' }}>
      <style>{`@keyframes eb${bk}{0%,${85 + bk}%,100%{transform:scaleY(1)}${90 + bk}{transform:scaleY(0.05)}}`}</style>
      <div className="w-full h-full rounded-full bg-stone-800 border-2 border-stone-600 overflow-hidden relative">
        <div className="p absolute w-3/5 h-3/5 rounded-full bg-gradient-to-br from-amber-700 to-amber-900 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-transform duration-100">
          <div className="absolute w-1/3 h-1/3 bg-black rounded-full top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          <div className="absolute w-1/5 h-1/5 bg-white/40 rounded-full top-1/4 left-1/4" />
        </div>
      </div>
      <div className="absolute inset-0 bg-black rounded-full" style={{ animation: `eb${bk} ${6 + Math.random() * 5}s ease-in-out infinite` }} />
    </div>
  );
}

// ── Porte ──
function SlammingDoor({ active }: { active: boolean }) {
  return (
    <div className="relative w-36 h-44" style={{ perspective: '600px' }}>
      <div className="absolute inset-0 bg-stone-900 border-4 border-stone-800 rounded-t" />
      <div className="absolute inset-1 bg-black" />
      <div className={`absolute inset-1 origin-left ${active ? 'door-slam' : ''}`} style={{
        background: 'linear-gradient(90deg, #3d2817, #5c3a20 50%, #3d2817)',
      }}>
        <div className="absolute top-4 left-3 right-3 h-14 border-2 border-stone-700/30 rounded" />
        <div className="absolute top-20 left-3 right-3 h-14 border-2 border-stone-700/30 rounded" />
        <div className="absolute top-1/2 right-3 w-3 h-7 rounded-full bg-gradient-to-r from-amber-600 to-amber-800 -translate-y-1/2" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-7 h-9 border-3 border-amber-700 rounded-full" />
      </div>
    </div>
  );
}

// ── Livre ──
function OldBook({ active }: { active: boolean }) {
  const [page, setPage] = useState(0);
  useEffect(() => {
    if (!active) return;
    const iv = setInterval(() => setPage(p => (p + 1) % 6), 2800);
    return () => clearInterval(iv);
  }, [active]);
  return (
    <div className="relative w-44 h-32" style={{ perspective: '500px' }}>
      <div className="absolute left-0 top-0 bottom-0 w-3 bg-gradient-to-r from-stone-800 to-stone-700 rounded-l" />
      {[0, 1, 2].map(i => (
        <div key={i} className="absolute left-3 top-0 bottom-0 right-0 rounded-r-lg overflow-hidden" style={{
          background: 'linear-gradient(to right, #f5f0e8, #e8e0d0)',
          boxShadow: '2px 2px 15px rgba(0,0,0,0.3)',
          transformOrigin: 'left', transform: i === page % 3 ? 'rotateY(-180deg)' : 'rotateY(0deg)',
          transition: 'transform 0.9s ease-in-out', backfaceVisibility: 'hidden',
        }}>
          <div className="p-3 space-y-2">
            {Array.from({ length: 7 }).map((_, j) => (
              <div key={j} className="h-1 bg-stone-400/40 rounded" style={{ width: `${40 + Math.random() * 50}%` }} />
            ))}
          </div>
          {i === 2 && <div className="absolute bottom-3 right-3 text-red-800/60 text-2xl">⛧</div>}
          {i === 0 && <div className="absolute bottom-3 left-3 text-red-700/40 text-xl">✦ ☽ ✦</div>}
        </div>
      ))}
    </div>
  );
}

// ── Fenêtre avec éclairs ──
function LightningWindow({ active }: { active: boolean }) {
  return (
    <div className="relative h-full w-full">
      <div className="absolute inset-0 bg-stone-800 border-4 border-stone-700 rounded-lg overflow-hidden">
        <div className="absolute inset-1 grid grid-cols-2 grid-rows-2"><div className="border-r-2 border-b-2 border-stone-600" /><div className="border-b-2 border-stone-600" /><div className="border-r-2 border-stone-600" /><div /></div>
      </div>
      <div className="absolute inset-2 bg-gradient-to-b from-indigo-950 via-slate-900 to-black rounded" />
      <div className={`absolute inset-2 rounded bg-white/80 lightning-shadow pointer-events-none`} style={{ opacity: active ? 0.9 : 0, transition: 'opacity 0.05s' }} />
    </div>
  );
}

// ── Traces de pas ──
function Footsteps({ active }: { active: boolean }) {
  const [steps, setSteps] = useState<{ x: number; y: number; rot: number; opacity: number }[]>([]);
  useEffect(() => {
    if (!active) return;
    const iv = setInterval(() => {
      setSteps(prev => {
        const last = prev[prev.length - 1];
        const nx = last ? last.x + (Math.random() - 0.5) * 50 : 15;
        const ny = last ? last.y - 20 - Math.random() * 15 : 160;
        const nr = last ? last.rot + (Math.random() - 0.5) * 20 : (Math.random() - 0.5) * 15;
        const next = [...prev, { x: Math.max(5, Math.min(95, nx)), y: Math.max(5, ny), rot: nr, opacity: 1 }];
        return next.slice(-8);
      });
      audioEngine.playFootstep();
    }, 2000);
    return () => clearInterval(iv);
  }, [active]);
  return (
    <div className="relative w-full h-36 overflow-hidden">
      {steps.map((s, i) => (
        <div key={i} className="absolute transition-all duration-1000" style={{
          left: `${s.x}%`, top: `${s.y}%`, transform: `rotate(${s.rot}deg)`, opacity: 0.35,
        }}>
          <svg width="18" height="28" viewBox="0 0 20 32"><ellipse cx="10" cy="22" rx="6" ry="5" fill="#050204" opacity="0.7" /><ellipse cx="8" cy="13" rx="2.5" ry="3.5" fill="#050204" opacity="0.6" /><ellipse cx="5" cy="8" rx="2" ry="2.5" fill="#050204" opacity="0.5" /><ellipse cx="9" cy="5" rx="1.8" ry="2.2" fill="#050204" opacity="0.5" /><ellipse cx="13" cy="4" rx="1.5" ry="2" fill="#050204" opacity="0.5" /></svg>
        </div>
      ))}
    </div>
  );
}

// ── Scène de salle ──
function RoomScene({ room, mousePos }: { room: Room; mousePos: { x: number; y: number } }) {
  const [doorActive, setDoorActive] = useState(false);
  const [lightningActive, setLightningActive] = useState(false);
  const [bookActive, setBookActive] = useState(false);
  const [bloodParticles, setBloodParticles] = useState(false);
  const [showEye, setShowEye] = useState(false);

  useEffect(() => {
    setLightningActive(false); setDoorActive(false); setBookActive(false); setBloodParticles(false); setShowEye(false);

    const timers: any[] = [];
    if (room.id === 'hallway') {
      const t = window.setInterval(() => { setDoorActive(d => !d); audioEngine.playDoorSlam(); window.setTimeout(() => setDoorActive(false), 2200); }, 9000);
      timers.push(t);
    }
    if (room.id === 'library') {
      const t = window.setInterval(() => { setBookActive(true); audioEngine.playPageTurn(); window.setTimeout(() => setBookActive(false), 2500); }, 5000);
      timers.push(t);
    }
    if (room.activity > 50) {
      const t = window.setInterval(() => { setLightningActive(true); audioEngine.playThunder(); window.setTimeout(() => setLightningActive(false), 200); }, 14000 + Math.random() * 12000);
      timers.push(t);
    }
    if (room.activity > 60) {
      const t = window.setTimeout(() => setShowEye(true), 1500);
      timers.push(t);
    }
    if (room.activity > 70 && ['kitchen', 'basement'].includes(room.id)) {
      const t = window.setInterval(() => { setBloodParticles(true); window.setTimeout(() => setBloodParticles(false), 3000); }, 8000);
      timers.push(t);
    }
    return () => timers.forEach(t => window.clearInterval(t));
  }, [room.id, room.activity]);

  return (
    <div className="relative h-80 rounded-xl overflow-hidden border border-red-950/50 bg-black">
      {room.bgImage && <div className="absolute inset-0 bg-cover bg-center opacity-35" style={{ backgroundImage: `url(${room.bgImage})` }} />}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/70" />
      <div className="absolute inset-0 scanlines opacity-15" />

      {/* Window with lightning */}
      {['attic', 'master', 'dining', 'hallway'].includes(room.id) && (
        <div className="absolute top-3 right-3 w-24 h-32">
          <LightningWindow active={lightningActive} />
        </div>
      )}

      {/* Moonlight beam */}
      {room.lighting === 'moonlight' && (
        <div className="absolute top-0 right-16 h-full w-24 window-light pointer-events-none" style={{
          background: 'linear-gradient(to bottom, rgba(150,180,220,0.15), transparent 65%)',
          clipPath: 'polygon(20% 0, 80% 0, 140% 100%, -40% 100%)',
        }} />
      )}

      {/* Tracking eye */}
      {showEye && room.activity > 60 && (
        <div className="absolute top-3 left-3 fade-in">
          <TrackingEye x={mousePos.x} y={mousePos.y} size={52} />
          <div className="text-[9px] text-stone-600 font-ui mt-1 italic text-center">ça vous observe...</div>
        </div>
      )}

      {/* Door in hallway */}
      {room.id === 'hallway' && (
        <div className="absolute bottom-2 right-2">
          <SlammingDoor active={doorActive} />
        </div>
      )}

      {/* Book in library */}
      {room.id === 'library' && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2">
          <OldBook active={bookActive} />
        </div>
      )}

      {/* Footsteps in hallway */}
      {room.id === 'hallway' && (
        <div className="absolute bottom-0 left-0 right-0">
          <Footsteps active={!doorActive} />
        </div>
      )}

      {/* Candles for candle-lit rooms */}
      {room.lighting === 'candles' && [8, 38, 68].map((x, i) => (
        <div key={i} className="absolute bottom-14" style={{ left: `${x}%` }}>
          <div className="w-2 h-12 bg-gradient-to-t from-amber-900/80 to-amber-700/60 mx-auto rounded-t-sm" />
          <div className="candle w-5 h-8 rounded-full mx-auto -mt-4" style={{
            background: 'radial-gradient(ellipse at 50% 60%, #fff3a0, #ff8800 50%, #ff4400 75%, transparent 85%)',
            boxShadow: '0 0 30px #ff8800, 0 -15px 50px rgba(255,170,50,0.35)',
          }} />
        </div>
      ))}

      {/* Blood drip for high activity rooms */}
      {(bloodParticles || room.activity > 75) && [5, 22, 48, 72, 90].map((x, i) => (
        <div key={i} className="drip absolute top-0 w-1 rounded-b-full" style={{
          left: `${x}%`, animationDelay: `${i * 0.4}s`, opacity: room.activity > 80 ? 0.7 : 0.4,
          background: 'linear-gradient(to bottom, #450a0a, #991b1b)',
          boxShadow: '0 0 8px rgba(127,29,29,0.5)',
        }} />
      ))}

      {/* Ghosts */}
      {room.ghosts.map((g, i) => (
        <div key={i} className="absolute ghost-appear" style={{
          left: `${10 + i * 38}%`, bottom: `${18 + (i % 2) * 28}%`,
          animationDelay: `${i * 1.8}s`,
        }}>
          <div style={{ '--glow-color': g.color } as React.CSSProperties}>
            <GhostSVG color={g.color} size={95} delay={i * 1.5} className="ghost-glow" />
          </div>
          <div className="text-center text-[10px] mt-1 font-creepy" style={{ color: g.color, textShadow: `0 0 10px ${g.color}` }}>{g.name}</div>
        </div>
      ))}

      {/* Recording indicator */}
      {room.activity > 80 && (
        <div className="absolute top-3 right-3 flex items-center gap-2 bg-black/70 rounded-full px-3 py-1 backdrop-blur-sm">
          <div className="w-2 h-2 rounded-full bg-red-500 candle" />
          <span className="text-[9px] text-red-400 font-ui uppercase tracking-widest">REC</span>
        </div>
      )}
    </div>
  );
}

// ── SVG Fantôme ──
function GhostSVG({ color, size = 80, delay = 0, className = '' }: { color: string; size?: number; delay?: number; className?: string }) {
  const cid = color.replace('#', '');
  return (
    <svg width={size} height={size} viewBox="0 0 100 120" className={`ghost ${className}`} style={{ animationDelay: `${delay}s`, '--glow-color': color } as React.CSSProperties}>
      <defs>
        <radialGradient id={`g${cid}`}><stop offset="0%" stopColor={color} stopOpacity="0.8" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient>
        <filter id={`b${cid}`}><feGaussianBlur in="SourceGraphic" stdDeviation="1.5" /></filter>
      </defs>
      <circle cx="50" cy="60" r="55" fill={`url(#g${cid})`} opacity="0.4" />
      <path d="M20,48 Q20,10 50,10 Q80,10 80,48 L80,108 Q75,94 70,108 Q65,94 60,108 Q55,94 50,108 Q45,94 40,108 Q35,94 30,108 Q25,94 20,108 Z" fill={color} opacity="0.85" filter={`url(#b${cid})`} />
      <path d="M22,46 Q22,12 50,12 Q78,12 78,46 L78,106 Q73,92 68,106 Q63,92 58,106 Q53,92 48,106 Q43,92 38,106 Q33,92 28,106 Q23,92 22,106 Z" fill={color} opacity="0.9" />
      <ellipse cx="40" cy="46" rx="5.5" ry="7.5" fill="#020104" />
      <ellipse cx="60" cy="46" rx="5.5" ry="7.5" fill="#020104" />
      <ellipse cx="38.5" cy="44" rx="2" ry="2.5" fill="#fff" opacity="0.85" />
      <ellipse cx="58.5" cy="44" rx="2" ry="2.5" fill="#fff" opacity="0.85" />
      <ellipse cx="42" cy="48" rx="1" ry="0.7" fill="#fff" opacity="0.35" />
      <ellipse cx="62" cy="48" rx="1" ry="0.7" fill="#fff" opacity="0.35" />
      <path d="M43,63 Q50,71 57,63" stroke="#020104" strokeWidth="1.5" fill="none" opacity="0.5" />
    </svg>
  );
}

// ── Carte ──
function FloorMap({
  rooms,
  activeId,
  onSelect,
  onHover,
}: {
  rooms: Room[];
  activeId: string | null;
  onSelect: (id: RoomId) => void;
  onHover?: (id: RoomId) => void;
}) {
  const cols = 5, rows = 4, cellSize = 130, gap = 10;
  const width = cols * cellSize + (cols - 1) * gap;
  const height = rows * cellSize + (rows - 1) * gap;
  return (
    <div className="relative" style={{ width, height, minWidth: width }}>
      <div className="absolute inset-0 rounded-xl border-4 border-stone-800/80" style={{
        background: 'linear-gradient(180deg, #0d0809 0%, #120a0c 50%, #0a0608 100%)',
        boxShadow: 'inset 0 0 100px rgba(80,15,15,0.12), 0 15px 60px rgba(0,0,0,0.9)',
      }} />
      {rooms.map(room => {
        const left = room.x * (cellSize + gap), top = room.y * (cellSize + gap);
        const w = room.w * cellSize + (room.w - 1) * gap, h = room.h * cellSize + (room.h - 1) * gap;
        const isActive = activeId === room.id;
        const intensity = room.activity / 100;
        return (
          <div key={room.id} role="button" tabIndex={0} aria-label={`${room.name}, activité ${room.activity}%`}
            onClick={() => onSelect(room.id)} onMouseEnter={() => onHover?.(room.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect(room.id);
              }
            }}
            className={`room-tile room-card absolute rounded-lg border-2 overflow-hidden group cursor-pointer ${isActive ? 'active-room border-red-500' : 'border-stone-700/50 hover:border-red-800'}`}
            style={{
              left, top, width: w, height: h,
              background: '#050204',
              boxShadow: isActive ? `0 0 ${20 + room.activity / 2}px rgba(220,38,38,0.35)` : undefined,
            }}>
            <div className="room-bitmap absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${room.bgImage})` }} />
            <div className="absolute inset-0 room-bitmap-grade" />
            <div className="absolute inset-0 room-bitmap-noise opacity-40" />
            <div className="absolute inset-0 pointer-events-none" style={{
              background: `radial-gradient(circle at 50% 40%, transparent 20%, rgba(0,0,0,${0.45 + intensity * 0.2}) 100%)`,
            }} />
            {room.activity > 70 && <div className="anomaly-ring absolute inset-2 rounded-md pointer-events-none" />}

            <div className="relative z-10 h-full w-full p-3 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div className="text-2xl md:text-3xl transition-transform group-hover:scale-110" style={{ filter: `drop-shadow(0 0 ${8 + intensity * 14}px rgba(255,80,80,0.9))` }}>{room.icon}</div>
                <div className="font-ui text-[9px] px-2 py-1 rounded-full bg-black/55 border border-red-950/70 text-red-200/80 backdrop-blur-sm">
                  {room.activity}%
                </div>
              </div>

              <div className="text-left">
                <div className="font-creepy text-red-200 text-sm md:text-base leading-tight drop-shadow-lg">{room.name}</div>
                <div className="text-[9px] text-stone-300/80 mt-0.5 font-ui">{room.emf} · {room.temperature}</div>
                <div className="w-full h-1.5 bg-black/70 rounded-full mt-2 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-1000" style={{
                    width: `${room.activity}%`,
                    background: `linear-gradient(90deg, ${room.activity > 70 ? '#ef4444' : room.activity > 40 ? '#facc15' : '#4ade80'}, ${room.activity > 70 ? '#dc2626' : room.activity > 40 ? '#eab308' : '#22c55e'})`,
                    boxShadow: `0 0 10px ${room.activity > 70 ? 'rgba(239,68,68,0.7)' : 'rgba(250,204,21,0.4)'}`,
                  }} />
                </div>
                <div className="text-[8px] text-stone-400/70 mt-1 font-ui uppercase tracking-wider">{room.dangerLevel}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Détail de salle ──
function RoomDetail({ room, mousePos }: { room: Room; mousePos: { x: number; y: number } }) {
  const [showGhosts, setShowGhosts] = useState(false);
  const { displayed: descText, done: descDone } = useTypewriter(room.description, 18, 400);
  useEffect(() => { setShowGhosts(false); const t = setTimeout(() => setShowGhosts(true), 1500); return () => clearTimeout(t); }, [room.id]);
  return (
    <div className="relative bg-gradient-to-b from-[#100810] to-[#050208] border-2 border-[#3a1818] rounded-2xl overflow-hidden" style={{ boxShadow: `0 0 80px rgba(80,15,15,${0.1 + room.activity / 500})` }}>
      <div className="bg-gradient-to-r from-[#1a0808] to-[#0a0508] px-5 py-3 border-b border-[#2a1414] flex items-center gap-3">
        <div className="text-4xl" style={{ filter: 'drop-shadow(0 0 15px rgba(255,80,80,0.5))' }}>{room.icon}</div>
        <div className="flex-1">
          <h2 className="font-creepy text-2xl text-red-400 flicker">{room.name}</h2>
          <div className="flex gap-2 mt-1 flex-wrap">
            <span className="text-[8px] text-stone-400 font-ui uppercase tracking-wider bg-red-950/40 px-2 py-0.5 rounded border border-red-950/60">{room.dangerLevel}</span>
            <span className="text-[8px] text-stone-500 font-ui">{room.emf}</span>
            <span className="text-[8px] text-stone-500 font-ui">{room.temperature}</span>
          </div>
        </div>
        <div className="text-right"><div className="font-creepy text-3xl text-red-500">{room.activity}%</div><div className="text-[7px] text-stone-600 font-ui uppercase">Activité</div></div>
      </div>
      <div className="p-4 space-y-4">
        <div className="bg-black/40 rounded-xl p-3 border border-stone-900/40">
          <p className="text-stone-300 italic leading-relaxed text-sm">« {descText}{!descDone && <span className="typewriter-cursor" />} »</p>
        </div>
        <RoomScene room={room} mousePos={mousePos} />
        <div>
          <h3 className="font-creepy text-lg text-red-400 mb-2">✦ Entités Détectées ✦</h3>
          <div className="space-y-2">
            {room.ghosts.map((g, i) => (
              <div key={i} className={`bg-black/50 border border-[#2a1414] rounded-xl p-3 flex gap-3 transition-all duration-700 ${showGhosts ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{ transitionDelay: `${i * 400}ms` }}>
                <GhostSVG color={g.color} size={50} delay={i * 0.8} />
                <div className="flex-1 min-w-0">
                  <div className="font-creepy text-base" style={{ color: g.color, textShadow: `0 0 8px ${g.color}` }}>{g.name}</div>
                  <div className="text-xs text-stone-400 italic mt-1 leading-relaxed">« {g.story} »</div>
                  <button onClick={() => audioEngine.playGhostWhisper()} className="mt-2 text-[9px] font-ui uppercase tracking-wider text-stone-600 hover:text-red-400 transition-colors bg-stone-900/50 px-2 py-1 rounded flex items-center gap-1.5">🔊 Écouter EVP</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Journal ──
function InvestigationLog() {
  const entries = [
    { time: '03:00', text: 'Boîte à musique : ouverture spontanée.', type: 'normal' },
    { time: '03:07', text: 'Point froid : mur secret, Bibliothèque.', type: 'normal' },
    { time: '03:12', text: 'Grimoire ouvert sur un sortilège inconnu.', type: 'warning' },
    { time: '03:14', text: 'Chute -12°C en 2 min : Cave.', type: 'warning' },
    { time: '03:19', text: 'EMF hors échelle. Chaînes en mouvement.', type: 'danger' },
    { time: '03:21', text: 'Traces de pas mouillées, Couloir.', type: 'danger' },
    { time: '03:22', text: 'PAS SEUL DANS LA CAVE.', type: 'danger' },
    { time: '03:23', text: '...elle connaît mon nom.', type: 'critical' },
  ];
  return (
    <div className="bg-gradient-to-b from-[#0a0608] to-[#120a0c] border-2 border-[#2a1414] rounded-2xl p-4 relative overflow-hidden">
      <div className="absolute inset-0 scanlines opacity-10" />
      <div className="relative z-10">
        <h3 className="font-creepy text-lg text-red-400 mb-2">📓 Journal d'Enquête</h3>
        <div className="space-y-1.5 max-h-44 overflow-y-auto scroll-shadow pr-1">
          {entries.map((e, i) => (
            <div key={i} className={`flex gap-2 text-[10px] font-ui leading-snug ${e.type === 'critical' ? 'text-red-400 flicker' : e.type === 'danger' ? 'text-red-400' : e.type === 'warning' ? 'text-amber-400' : 'text-stone-500'}`}>
              <span className="text-stone-600 font-mono flex-shrink-0 w-11">{e.time}</span>
              <span className="flex-shrink-0 w-3">{e.type === 'critical' ? '⛓' : e.type === 'danger' ? '☠' : e.type === 'warning' ? '⚠' : '▶'}</span>
              <span>{e.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Onboarding ──
function Onboarding({ onComplete, onStart }: { onComplete: () => void; onStart: () => void }) {
  const [step, setStep] = useState(0);
  const [mousePos, setMousePos] = useState({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  useEffect(() => { const h = (e: MouseEvent) => setMousePos({ x: e.clientX, y: e.clientY }); window.addEventListener('mousemove', h); return () => window.removeEventListener('mousemove', h); }, []);

  const steps = [
    { icon: '🏚️', title: 'Bienvenue, Investigateur', subtitle: 'Dossier n° 1847-∞', text: "Le manoir Blackwood est vide depuis un siècle. Ceux qui y passent la nuit n'en reviennent jamais tout à fait les mêmes, s'ils reviennent.", accent: '#dc2626' },
    { icon: '📡', title: 'Votre Équipement', subtitle: 'Kit complet d\'investigation', text: "La boussole mesure l'activité spectrale. Chaque salle a sa propre bande-son procédurale, ses effets de lumière, ses particules. Écoutez bien.", accent: '#f97316' },
    { icon: '👁️', title: 'Les Entités', subtitle: 'Elles vous observent', text: "Un oeil suit chacun de vos mouvements. Des enregistrements EVP répondent à vos clics. Des portes claquent. Des pages se tournent seules.", accent: '#a78bfa' },
    { icon: '🔦', title: 'Votre Lampe-Torche', subtitle: 'La lumière ne protège pas', text: "Une lampe-torche guide votre regard dans l'obscurité. Mais la pénombre cache des choses. Parfois, la lumière attire l'attention.", accent: '#facc15' },
    { icon: '⚠️', title: 'Protocole Final', subtitle: 'Dernier avertissement', text: "Ne taquez pas les entités. Évitez la Cave seule. Et surtout, ne regardez pas La Chose dans le Coin. Elle n'aimera pas ça.", accent: '#ef4444' },
  ];
  const current = steps[step];
  const { displayed, done } = useTypewriter(current.text, 18, 400);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/95 p-4">
      <div id="flashlight-overlay" style={{ '--mx': `${mousePos.x}px`, '--my': `${mousePos.y}px` } as React.CSSProperties} />
      <CustomCursor type="default" x={mousePos.x} y={mousePos.y} />
      <div className="max-w-xl w-full relative z-10">
        <div className="flex justify-center gap-2 mb-6">
          {steps.map((_, i) => (
            <div key={i} className="h-1 rounded-full transition-all duration-500" style={{ width: i <= step ? '3rem' : '2rem', background: i <= step ? current.accent : '#1f1f1f' }} />
          ))}
        </div>
        <div className="text-center scale-in" key={step}>
          <div className="text-7xl mb-4" style={{ filter: `drop-shadow(0 0 40px ${current.accent})` }}>{current.icon}</div>
          <h2 className="font-creepy text-2xl sm:text-3xl md:text-4xl mb-1 break-words px-2" style={{ color: current.accent, textShadow: `0 0 30px ${current.accent}50` }}>{current.title}</h2>
          <div className="text-[10px] text-stone-600 font-ui uppercase tracking-[0.25em] mb-6">{current.subtitle}</div>
          <div className="bg-black/70 border border-[#2a1414] rounded-xl p-6 mb-8 min-h-[230px] backdrop-blur-sm">
            <p className="text-stone-300 leading-relaxed text-sm md:text-base min-h-[10rem]">« {displayed}{!done && <span className="typewriter-cursor" />} »</p>
          </div>
          <div className="flex justify-center gap-4">
            {step > 0 && <button onClick={() => setStep(s => s - 1)} className="font-ui text-sm text-stone-500 hover:text-stone-300 px-6 py-2.5 rounded-lg border border-stone-800 hover:border-stone-600 transition-colors">← Précédent</button>}
            {step < steps.length - 1 ? (
              <button onClick={() => setStep(s => s + 1)} className="font-creepy text-lg px-8 py-2.5 rounded-lg border-2 transition-all hover:scale-105" style={{ background: `${current.accent}12`, borderColor: `${current.accent}50`, color: current.accent }}>Continuer →</button>
            ) : (
              <button onClick={() => { onComplete(); onStart(); }} className="font-creepy text-xl px-10 py-3 rounded-lg border-2 border-red-500 bg-red-950/30 text-red-300 hover:bg-red-900/40 hover:scale-105 transition-all heartbeat-border" style={{ boxShadow: '0 0 50px rgba(255,0,0,0.3)' }}>Entrer dans le manoir...</button>
            )}
          </div>
          <div className="mt-6 text-[10px] text-stone-700 font-ui">Étape {step + 1} / {steps.length}</div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════
// APP
// ═══════════════════════════════════════════
export default function App() {
  const [activeRoom, setActiveRoom] = useState<RoomId | null>(null);
  const [ambientLevel, setAmbientLevel] = useState(15);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [audioStarted, setAudioStarted] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [surge, setSurge] = useState(false);
  const mousePos = useMousePosition();
  const lastSurgeRef = useRef(0);

  const currentRoom = ROOMS.find(r => r.id === activeRoom) || null;

  // Ambient level jitter
  useEffect(() => {
    const iv = setInterval(() => {
      const base = currentRoom ? currentRoom.activity : 10;
      const jitter = (Math.random() - 0.5) * (currentRoom ? 25 : 6);
      setAmbientLevel(Math.max(0, Math.min(100, base + jitter)));
    }, 220);
    return () => clearInterval(iv);
  }, [currentRoom]);

  // Shake
  useEffect(() => {
    if (ambientLevel > 88 && currentRoom && Math.random() > 0.6) {
      setShaking(true);
      if (audioStarted && !isMuted) audioEngine.playHeartbeat();
      setTimeout(() => setShaking(false), 600);
    }

    if (ambientLevel > 82 && currentRoom && audioStarted && !isMuted) {
      const now = Date.now();
      if (now - lastSurgeRef.current > 5200 && Math.random() > 0.55) {
        lastSurgeRef.current = now;
        setSurge(true);
        audioEngine.playSpectralSurge(ambientLevel / 100);
        window.setTimeout(() => setSurge(false), 900);
      }
    }
  }, [ambientLevel, currentRoom, audioStarted, isMuted]);

  const handleSelect = useCallback((id: RoomId) => {
    setActiveRoom(id);
    setSurge(true);
    window.setTimeout(() => setSurge(false), 700);
    if (audioStarted && !isMuted) {
      audioEngine.start(id);
      audioEngine.playRoomTransition(ROOMS.find(r => r.id === id)?.activity || 50, id);
    }
  }, [audioStarted, isMuted]);

  const handleHover = useCallback((id: RoomId) => {
    if (audioStarted && !isMuted) audioEngine.playHoverTick(id);
  }, [audioStarted, isMuted]);

  const toggleMute = useCallback(() => {
    setIsMuted(m => {
      if (m) {
        setAudioStarted(true);
        if (currentRoom) audioEngine.start(currentRoom.id);
        return false;
      } else {
        audioEngine.stop();
        return true;
      }
    });
  }, [currentRoom]);

  const startAudio = useCallback(() => {
    if (!audioStarted) {
      setAudioStarted(true);
      setIsMuted(false);
      // The manor breathes even before the first room is selected.
      setTimeout(() => audioEngine.start(currentRoom?.id ?? 'hallway'), 500);
    }
  }, [audioStarted, currentRoom]);

  return (
    <div className={`relative min-h-screen cursor-flashlight ${shaking ? 'shake' : ''}`}>
      {/* Flashlight */}
      <div id="flashlight-overlay" className="focused" style={{ '--mx': `${mousePos.x}px`, '--my': `${mousePos.y}px` } as React.CSSProperties} />

      {/* Background */}
      <div className="fixed inset-0 z-0" style={{ background: 'radial-gradient(ellipse at 50% 15%, #150808 0%, #060406 35%, #010004 60%, #000 100%)' }} />

      <SceneMoodLayer room={currentRoom} level={ambientLevel} surge={surge} />

      {/* Mansion silhouette */}
      <svg className="fixed bottom-0 left-0 w-full z-[1] opacity-12 pointer-events-none" viewBox="0 0 1200 400" preserveAspectRatio="none" style={{ height: '28vh' }}>
        <path d="M0,400 L0,250 L80,250 L80,180 L120,180 L120,150 L140,150 L140,100 L160,80 L180,100 L180,150 L220,150 L220,120 L260,80 L280,60 L300,80 L340,120 L340,180 L400,180 L400,100 L420,80 L440,60 L460,80 L480,100 L480,180 L540,180 L540,140 L580,140 L580,100 L600,80 L620,100 L620,140 L660,140 L660,180 L720,180 L720,120 L760,80 L780,60 L800,80 L840,120 L840,180 L900,180 L900,150 L940,150 L940,100 L960,80 L980,100 L980,150 L1020,150 L1020,180 L1080,180 L1080,250 L1200,250 L1200,400 Z" fill="#010004" stroke="#0a0406" strokeWidth="1" />
        {Array.from({ length: 26 }).map((_, i) => (
          <rect key={i} x={48 + i * 47} y={168 + (i % 4) * 25} width="10" height="14" rx="1"
            fill={i % 8 === 0 ? '#ffaa33' : '#030104'} className={i % 8 === 0 ? 'candle' : ''}
            opacity={i % 8 === 0 ? 0.3 + Math.random() * 0.4 : 1} />
        ))}
      </svg>

      {/* Per-room particles */}
      {currentRoom && !showOnboarding && <RoomParticles type={currentRoom.particleType} intensity={currentRoom.activity} />}

      {/* Fog */}
      <div className="fixed inset-0 pointer-events-none z-[4] overflow-hidden">
        {[0, 18, 38, 58, 78].map((top, i) => (
          <div key={i} className="fog absolute h-52" style={{
            top: `${top}%`, width: '170%', left: '-35%',
            animationDuration: `${32 + i * 8}s`, animationDelay: `${-i * 9}s`,
            background: `radial-gradient(ellipse at ${25 + i * 12}% 50%, rgba(150,170,190,${0.08 - i * 0.007}), transparent 55%)`,
            filter: 'blur(18px)',
          }} />
        ))}
      </div>

      {/* Noise */}
      <div className="noise fixed inset-0 pointer-events-none z-[7] opacity-20" />

      {/* Custom cursor */}
      <CustomCursor type={currentRoom ? (ambientLevel > 80 ? 'terrified' : 'hand') : 'default'} x={mousePos.x} y={mousePos.y} />

      {/* Onboarding */}
      {showOnboarding && <Onboarding onComplete={() => setShowOnboarding(false)} onStart={startAudio} />}

      {/* Main */}
      <div className={`relative z-10 vignette min-h-screen transition-opacity duration-1000 ${showOnboarding ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <header className="pt-5 pb-2 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-center relative">
            <div className="text-center flex-1">
              <h1 className="font-creepy text-4xl md:text-5xl lg:text-6xl text-red-500 flicker">Manoir Blackwood</h1>
              <p className="text-stone-600 italic mt-0.5 text-[10px] md:text-xs font-ui">✦ Dossier n° 1847-∞ · Fondé en 1847 · N'y entrez pas après minuit ✦</p>
            </div>
            <button onClick={toggleMute}
              aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
              aria-pressed={isMuted}
              className="absolute right-2 top-1 w-9 h-9 rounded-full bg-black/60 border border-stone-800 flex items-center justify-center text-stone-500 hover:text-red-400 hover:border-red-900 transition-all"
              title={isMuted ? 'Activer' : 'Couper'}>
              {isMuted ? '🔇' : '🔊'}
            </button>
          </div>
        </header>

        <main className="max-w-[1400px] mx-auto px-4 pb-10 grid grid-cols-1 xl:grid-cols-5 gap-4">
          <div className="xl:col-span-3 flex flex-col items-center">
            <div className="mb-2 text-center">
              <h2 className="font-creepy text-lg text-red-400">✦ Plan des Étages ✦</h2>
              <p className="text-[9px] text-stone-700 font-ui">Survolez · Cliquez pour entrer</p>
            </div>
            <div className="overflow-auto max-w-full pb-2 scroll-shadow">
              <FloorMap rooms={ROOMS} activeId={activeRoom} onSelect={handleSelect} onHover={handleHover} />
            </div>
          </div>
          <div className="xl:col-span-2 space-y-4">
            <ParanormalMeter level={ambientLevel} />
            {currentRoom ? (
              <RoomDetail key={currentRoom.id} room={currentRoom} mousePos={mousePos} />
            ) : (
              <div className="bg-gradient-to-b from-[#0a0608] to-[#120a0c] border-2 border-stone-800/40 rounded-2xl p-8 text-center breathe-glow">
                <div className="text-5xl mb-3 opacity-50">👁️</div>
                <p className="text-stone-500 font-ui text-sm">Sélectionnez une salle pour lancer l'investigation.</p>
                <p className="text-stone-700 font-ui text-[10px] mt-2 italic">Les esprits attendent avec impatience...</p>
              </div>
            )}
            <InvestigationLog />
          </div>
        </main>

        <footer className="text-center pb-6 px-4 space-y-1">
          <div className="text-[9px] text-stone-800 font-ui">Division d'Investigation Paranormale · Dossier Blackwood #1847-∞</div>
          <div className="text-[10px] text-stone-600 font-ui">Créé par <span className="text-stone-400">Geoffroy Streit</span> avec <span className="text-red-800">IA</span></div>
        </footer>
      </div>
    </div>
  );
}
