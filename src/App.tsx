/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Heart, 
  Lock, 
  ChevronRight, 
  ChevronLeft, 
  Stars, 
  Music, 
  Camera, 
  Calendar, 
  Smile,
  HeartOff,
  UserCheck,
  Download,
  Loader2
} from "lucide-react";

// --- Types ---
type SlideStatus = "locked" | "unfolding" | "playing" | "finished";

interface SlideContent {
  id: number;
  title: string;
  description: string;
  image: string;
  icon: React.ReactNode;
}

// --- Synthesizer for Ambient Music Box (No external assets required, 100% reliable) ---
const NOTES_SEQ = [
  // Beautiful tranquil music box sequence (Canon in D Lullaby)
  { note: "F#5", dur: 2 }, { note: "A5", dur: 2 }, { note: "D6", dur: 4 },
  { note: "E5", dur: 2 }, { note: "G5", dur: 2 }, { note: "C#6", dur: 4 },
  { note: "D5", dur: 2 }, { note: "F#5", dur: 2 }, { note: "B5", dur: 4 },
  { note: "A4", dur: 2 }, { note: "C#5", dur: 2 }, { note: "F#5", dur: 4 },
  { note: "G4", dur: 2 }, { note: "B4", dur: 2 }, { note: "E5", dur: 4 },
  { note: "F#4", dur: 2 }, { note: "A4", dur: 2 }, { note: "D5", dur: 4 },
  { note: "G4", dur: 2 }, { note: "B4", dur: 2 }, { note: "E5", dur: 4 },
  { note: "A4", dur: 2 }, { note: "C#5", dur: 2 }, { note: "E5", dur: 4 },
  
  // Serene falling bells
  { note: "F#5", dur: 2 }, { note: "A5", dur: 2 }, { note: "D6", dur: 4 },
  { note: "C#6", dur: 2 }, { note: "B5", dur: 2 }, { note: "A5", dur: 4 },
  { note: "B5", dur: 2 }, { note: "G5", dur: 2 }, { note: "E5", dur: 4 },
  { note: "A5", dur: 2 }, { note: "F#5", dur: 2 }, { note: "D5", dur: 4 }
];

const FREQUENCIES: { [key: string]: number } = {
  "G4": 392.00, "A4": 440.00, "A#4": 466.16, "B4": 493.88,
  "C5": 523.25, "C#5": 554.37, "D5": 587.33, "D#5": 622.25, "E5": 659.25, "F5": 698.46, "F#5": 739.99, "G5": 783.99, "G#5": 830.61, "A5": 880.00, "A#5": 932.33, "B5": 987.77,
  "C6": 1046.50, "C#6": 1108.73, "D6": 1174.66, "D#6": 1244.51, "E6": 1318.51, "F6": 1396.91, "F#6": 1479.98, "G6": 1567.98, "A6": 1760.00
};

class MusicBoxSynthesizer {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private intervalId: any = null;
  private onBeat: (() => void) | null = null;
  
  isActive() {
    return this.isPlaying;
  }

  start(onBeatCallback: () => void) {
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.onBeat = onBeatCallback;
    
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    let noteIdx = 0;
    const tempo = 750; // ms per beat (slower, calmer, more ambient)

    const playNext = () => {
      if (!this.isPlaying || !this.ctx) return;
      
      const current = NOTES_SEQ[noteIdx];
      const freq = FREQUENCIES[current.note];
      
      if (freq) {
        this.playPluck(freq, current.dur * (tempo / 1000));
        if (this.onBeat) this.onBeat();
      }
      
      const delay = current.dur * tempo;
      noteIdx = (noteIdx + 1) % NOTES_SEQ.length;
      this.intervalId = setTimeout(playNext, delay);
    };

    playNext();
  }

  private playPluck(frequency: number, duration: number) {
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    
    // Triangle wave for pleasant hollow music box tine tone
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(frequency, now);

    // High sine overtone to synthesize metal chime pluck strike
    const osc2 = this.ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(frequency * 2, now);
    
    const gainNode1 = this.ctx.createGain();
    const gainNode2 = this.ctx.createGain();
    
    // Soften highs using warm filter
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(0.8, now);
    
    // Ambient feedback delay
    const delayNode = this.ctx.createDelay();
    delayNode.delayTime.setValueAtTime(0.38, now);
    const delayGain = this.ctx.createGain();
    delayGain.gain.setValueAtTime(0.28, now);
    
    // Volume envelopes
    gainNode1.gain.setValueAtTime(0.001, now);
    gainNode1.gain.linearRampToValueAtTime(0.16, now + 0.015);
    gainNode1.gain.exponentialRampToValueAtTime(0.0001, now + duration * 3.0);
    
    gainNode2.gain.setValueAtTime(0.001, now);
    gainNode2.gain.linearRampToValueAtTime(0.06, now + 0.008);
    gainNode2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 1.6);
    
    osc.connect(gainNode1);
    gainNode1.connect(filter);
    
    osc2.connect(gainNode2);
    gainNode2.connect(filter);
    
    // Echo paths
    filter.connect(delayNode);
    delayNode.connect(delayGain);
    delayGain.connect(delayNode);
    delayGain.connect(this.ctx.destination);
    
    filter.connect(this.ctx.destination);
    
    osc.start(now);
    osc.stop(now + duration * 4.0);
    osc2.start(now);
    osc2.stop(now + duration * 2.2);
  }

  stop() {
    this.isPlaying = false;
    if (this.intervalId) {
      clearTimeout(this.intervalId);
      this.intervalId = null;
    }
  }
}

const synthInstance = new MusicBoxSynthesizer();

// --- Constants ---
const PASSWORD = "PASSWORD";

const ALL_PHOTOS = [
  "/CHIKA1.jpeg", "/CHIKA1.jpeg", "/CHIKA1.jpeg",
  "/CHIKA1.jpeg", "/CHIKA1.jpeg", "/CHIKA1.jpeg",
  "/CHIKA1.jpeg", "/CHIKA1.jpeg", "/CHIKA1.jpeg",
  "/CHIKA1.jpeg"
];

const SLIDES: SlideContent[] = [
  {
    id: 1,
    title: "Hey my_love",
    description: "I've been thinking about this for a while and finally decided to just tell you. I hope you don't mind me sharing this.",
    image: "/CHIKA1.jpeg",
    icon: <Stars className="w-8 h-8 text-yellow-400" />
  },
  {
    id: 2,
    title: "Just being honest",
    description: "I'll be honest, I keep an eye on your updates more than I should. I hope it doesn't sound weird, I just really like everything about you.",
    image: "/CHIKA1.jpeg",
    icon: <Smile className="w-8 h-8 text-blue-400" />
  },
  {
    id: 3,
    title: "From the very beginning",
    description: "Believe it or not, I've had feelings for you since the moment we first crossed paths. It's beautiful how time flies, and seeing you now, I still feel that exact same spark.",
    image: "/CHIKA1.jpeg",
    icon: <Calendar className="w-8 h-8 text-orange-400" />
  },
  {
    id: 4,
    title: "Watching from afar",
    description: "Even when life gets busy and we are apart, I keep up with your world. I haven't always been there to see you laugh or succeed in person, but I've always cherished you from afar.",
    image: "/CHIKA1.jpeg",
    icon: <Camera className="w-8 h-8 text-purple-400" />
  },
  {
    id: 5,
    title: "A presence that stays",
    description: "Time goes by, but for some reason, you are always there in my heart. Even without seeing you every day, you're the one person who stayed on my mind.",
    image: "/CHIKA1.jpeg",
    icon: <Heart className="w-8 h-8 text-pink-400" />
  },
  {
    id: 6,
    title: "A silent well-wisher",
    description: "I know I haven't been part of your journey lately, but honestly, I've always silently hoped everything was going great for you. I've always been rooting for you, even if you didn't know it.",
    image: "/CHIKA1.jpeg",
    icon: <Stars className="w-8 h-8 text-yellow-300" />
  },
  {
    id: 7,
    title: "Bridging the gap",
    description: "I've spent so much time just thinking of you as someone from my past. I'd really love the chance to finally be someone in your present—someone who's actually there for you.",
    image: "/CHIKA1.jpeg",
    icon: <UserCheck className="w-8 h-8 text-emerald-500" />
  },
  {
    id: 8,
    title: "A beautiful future",
    description: "I often think about our journey. I keep wondering if we could finally reconnect and see where 'us' could actually go after all these years.",
    image: "/CHIKA1.jpeg",
    icon: <Music className="w-8 h-8 text-blue-500" />
  },
  {
    id: 9,
    title: "So, what do you think?",
    description: "I'm just going to be direct—would you ever consider giving us a chance? I'd really love to show you how much you mean to me.",
    image: "/CHIKA1.jpeg",
    icon: <Heart className="w-8 h-8 text-red-500" />
  },
  {
    id: 10,
    title: "The Final Verdict",
    description: "I don't want anything from you. I just want you to know that in this world of population of 8.2 Billion+, there is a person who thinks of you, who adores you, and who secretly loves you.\n\n— Your Secret Admirer",
    image: "/CHIKA1.jpeg",
    icon: <Heart className="w-8 h-8 text-pink-500" fill="currentColor" />
  },
  {
    id: 11, // Special type slide
    title: "",
    description: "",
    image: "/CHIKA1.jpeg", // Placeholder for logic
    icon: <Stars className="w-8 h-8 text-pink-400" />,
    type: "bubbles"
  } as any
];

// --- Components ---

function SparkleTrail() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
      alpha: number;
      decay: number;
      type: "heart" | "star";
    }> = [];

    const colors = [
      "rgba(244, 63, 94, 0.45)",  // pink-500
      "rgba(251, 113, 133, 0.5)",  // pink-400
      "rgba(244, 114, 182, 0.45)", // pink-300
      "rgba(192, 132, 252, 0.4)",  // purple-400
      "rgba(253, 186, 116, 0.45)", // orange-300
    ];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const handlePointerMove = (e: MouseEvent | TouchEvent) => {
      let x = 0;
      let y = 0;
      if (e instanceof MouseEvent) {
        x = e.clientX;
        y = e.clientY;
      } else if (e.touches && e.touches.length > 0) {
        x = e.touches[0].clientX;
        y = e.touches[0].clientY;
      } else {
        return;
      }

      // Spawn particles
      for (let i = 0; i < 2; i++) {
        particles.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5 - 1.2, // Sway upwards
          size: 4 + Math.random() * 10,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: 1,
          decay: 0.012 + Math.random() * 0.015,
          type: Math.random() > 0.4 ? "heart" : "star"
        });
      }
    };

    window.addEventListener("mousemove", handlePointerMove);
    window.addEventListener("touchmove", handlePointerMove, { passive: true });

    let animationFrame: number;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;

        if (p.type === "heart") {
          // Draw a stylized heart path
          ctx.beginPath();
          const d = p.size;
          ctx.translate(p.x, p.y);
          ctx.moveTo(0, -d / 4);
          ctx.bezierCurveTo(-d / 2, -d / 2, -d, -d / 4, -d, d * 0.3);
          ctx.bezierCurveTo(-d, d * 0.65, -d / 5, d * 0.8, 0, d);
          ctx.bezierCurveTo(d / 5, d * 0.8, d, d * 0.65, d, d * 0.3);
          ctx.bezierCurveTo(d, -d / 4, d / 2, -d / 2, 0, -d / 4);
          ctx.closePath();
          ctx.fill();
        } else {
          // Star flower shape
          ctx.beginPath();
          const r = p.size / 2;
          ctx.translate(p.x, p.y);
          ctx.moveTo(0, -r);
          ctx.quadraticCurveTo(0, 0, r, 0);
          ctx.quadraticCurveTo(0, 0, 0, r);
          ctx.quadraticCurveTo(0, 0, -r, 0);
          ctx.quadraticCurveTo(0, 0, 0, -r);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
      }

      animationFrame = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("touchmove", handlePointerMove);
      cancelAnimationFrame(animationFrame);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-[100]" />;
}

interface MusicPlayerProps {
  synthesizer: MusicBoxSynthesizer;
}

function MusicPlayer({ synthesizer }: MusicPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [pulse, setPulse] = useState(false);

  const togglePlay = () => {
    if (isPlaying) {
      synthesizer.stop();
      setIsPlaying(false);
    } else {
      synthesizer.start(() => {
        setPulse(true);
        setTimeout(() => setPulse(false), 150);
      });
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    const checkState = setInterval(() => {
      const active = synthesizer.isActive();
      if (active !== isPlaying) {
        setIsPlaying(active);
      }
    }, 250);
    return () => clearInterval(checkState);
  }, [isPlaying, synthesizer]);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.8, y: -20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className="fixed right-4 top-4 z-[90] flex items-center gap-2 bg-white/80 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-pink-100/60 shadow-[0_8px_20px_rgba(244,63,94,0.06)]"
    >
      {isPlaying && (
        <div className="flex items-end gap-[1.5px] h-2.5 w-3 overflow-hidden ml-0.5 mr-0.5">
          {[...Array(3)].map((_, i) => (
            <motion.div
              key={i}
              animate={{ height: ["20%", "100%", "20%"] }}
              transition={{
                duration: 0.45 + i * 0.12,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="w-[2px] bg-pink-500 rounded-full"
            />
          ))}
        </div>
      )}

      <button
        onClick={togglePlay}
        className="relative flex items-center justify-center p-1.5 bg-pink-50/50 hover:bg-pink-100/60 text-pink-500 rounded-full transition-transform active:scale-90"
        aria-label={isPlaying ? "Mute music" : "Play music"}
      >
        <motion.div
          animate={isPlaying ? { rotate: 360 } : {}}
          transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
          className="relative z-10"
        >
          <Music size={13} />
        </motion.div>
        
        {pulse && (
          <span className="absolute inset-0 bg-pink-400/20 rounded-full animate-ping pointer-events-none" />
        )}
      </button>
    </motion.div>
  );
}

function EnvelopeUnfoldingScreen({ onComplete }: { onComplete: () => void }) {
  const [stage, setStage] = useState<"enter" | "openFlap" | "liftLetter" | "fade">("enter");

  useEffect(() => {
    const timers = [
      setTimeout(() => setStage("openFlap"), 1000),
      setTimeout(() => setStage("liftLetter"), 2300),
      setTimeout(() => setStage("fade"), 4000),
      setTimeout(onComplete, 5000)
    ];
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-gradient-to-tr from-[#fff0f3] via-[#fffbfb] to-[#fdeef1] z-50 overflow-hidden p-6">
      <SparkleTrail />

      {/* Decorative ambient gradients */}
      <div className="absolute inset-0 pointer-events-none opacity-50">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-pink-200 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-purple-200 rounded-full blur-[120px]" />
      </div>

      <div className="relative flex flex-col items-center justify-center w-full max-w-lg">
        {/* Soft envelope shadow */}
        <motion.div 
          animate={{
            scale: stage === "liftLetter" ? 0.9 : 1,
            opacity: stage === "fade" ? 0 : 0.15
          }}
          className="absolute -bottom-10 w-[85%] h-6 bg-black/15 rounded-full blur-xl pointer-events-none"
        />

        {/* 3D Envelope Container */}
        <motion.div
          initial={{ y: 200, opacity: 0, scale: 0.82 }}
          animate={{ 
            y: stage === "fade" ? -80 : 0, 
            opacity: stage === "fade" ? 0 : 1, 
            scale: stage === "fade" ? 1.05 : 1 
          }}
          transition={{ duration: 1.2, ease: [0.34, 1.3, 0.64, 1] }}
          className="relative w-full aspect-[1.58/1] bg-rose-50 border border-rose-100 rounded-3xl shadow-[0_45px_100px_-20px_rgba(244,63,94,0.15),_0_20px_40px_-5px_rgba(0,0,0,0.06)] overflow-visible flex items-center justify-center flex-col z-20"
          style={{ perspective: 1200 }}
        >
          {/* Internal Cavity / Pocket */}
          <div className="absolute inset-0 bg-[#fdefef] rounded-3xl border-b-4 border-rose-200 overflow-hidden">
            {/* The letter paper sliding up */}
            <motion.div
              initial={{ y: 0, scale: 0.95 }}
              animate={
                stage === "liftLetter" || stage === "fade" 
                  ? { y: "-108%", scale: 1.05 } 
                  : { y: "4%", scale: 0.95 }
              }
              transition={{ duration: 1.6, ease: [0.34, 1.45, 0.64, 1] }}
              className="absolute left-[6%] right-[6%] top-[8%] h-[120%] bg-gradient-to-b from-white to-pink-50/15 rounded-2xl shadow-2xl p-6 md:p-8 flex flex-col items-center justify-center text-center border border-pink-100/50"
            >
              <div className="w-12 h-12 bg-pink-50 rounded-full flex items-center justify-center mb-4 shadow-inner">
                <Heart size={22} className="text-pink-500 fill-pink-400 animate-pulse" />
              </div>
              <h3 className="font-serif font-bold text-rose-950 text-xl tracking-tight mb-2">
                Unlocking a Secret
              </h3>
              <p className="font-serif italic text-gray-700 text-xs sm:text-sm leading-relaxed max-w-xs">
                "In a world of eight billion hearts, this is a message written for just one."
              </p>
              <div className="mt-5 flex items-center gap-1.5 bg-pink-50 px-3 py-1 rounded-full border border-pink-100">
                <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-ping" />
                <span className="text-[9px] text-pink-500 font-bold uppercase tracking-widest">Opening envelope...</span>
              </div>
            </motion.div>
          </div>

          {/* SVG flap rotating 180 degrees */}
          <motion.div
            initial={{ rotateX: 0 }}
            animate={
              stage === "openFlap" || stage === "liftLetter" || stage === "fade" 
                ? { rotateX: 180, zIndex: 5 } 
                : { rotateX: 0, zIndex: 25 }
            }
            transition={{ duration: 0.9, ease: [0.34, 1.1, 0.64, 1] }}
            style={{ transformOrigin: "top center" }}
            className="absolute top-0 left-0 right-0 h-1/2 bg-rose-100/95 border-b border-rose-200/30 rounded-t-3xl flex items-center justify-center"
          >
            {/* Flap shape aspect */}
            <div className="absolute inset-0 bg-gradient-to-b from-rose-100 to-rose-50 [clip-path:polygon(0_0,100%_0,50%_100%)] border-b-2 border-rose-200 rounded-t-3xl" />
            
            {/* Heart Lock seal wax wax effect */}
            {stage === "enter" && (
              <motion.div 
                exit={{ scale: 0, opacity: 0 }}
                className="absolute bottom-[-20px] left-[calc(50%-20px)] w-10 h-10 bg-pink-600 rounded-full flex items-center justify-center shadow-lg border border-pink-400 z-30"
              >
                <Lock size={16} className="text-white animate-pulse" />
              </motion.div>
            )}
          </motion.div>

          {/* Side & bottom diagonal flaps forming visual pocket pocket */}
          <div 
            className="absolute inset-0 z-10 [clip-path:polygon(0_35%,100%_35%,100%_100%,0_100%)] bg-[#fadfe2] opacity-95 rounded-b-3xl border-t border-rose-200 pointer-events-none" 
          />
          <div 
            className="absolute inset-0 z-15 [clip-path:polygon(0_40%,50%_75%,100%_40%,100%_100%,0_100%)] bg-[#fadfe2]/85 rounded-b-3xl pointer-events-none shadow-[inset_0_5px_20px_rgba(0,0,0,0.02)]" 
          />
        </motion.div>
        
        {/* Unsealing instructions */}
        <motion.p
          animate={{ opacity: stage === "fade" ? 0 : 0.6 }}
          className="text-pink-900/40 text-[10px] tracking-widest uppercase font-black mt-8 text-center px-4"
        >
          Unsealing with affection...
        </motion.p>
      </div>
    </div>
  );
}

function FloatingHearts() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {[...Array(12)].map((_, i) => (
        <motion.div
          key={i}
          initial={{ 
            opacity: 0, 
            y: "110vh", 
            x: `${Math.random() * 100}vw`,
            scale: 0.5 + Math.random() 
          }}
          animate={{ 
            opacity: [0, 0.4, 0], 
            y: "-10vh",
          }}
          transition={{ 
            duration: 10 + Math.random() * 10, 
            repeat: Infinity,
            delay: Math.random() * 20,
            ease: "linear"
          }}
          className="absolute text-pink-200"
        >
          <Heart fill="currentColor" size={20 + Math.random() * 40} />
        </motion.div>
      ))}
    </div>
  );
}

function PhotoBubbles({ onPhotoClick }: { onPhotoClick: (src: string) => void }) {
  const [bubbles, setBubbles] = useState(() => 
    ALL_PHOTOS.map((src, i) => ({
      id: i,
      src,
      x: 10 + Math.random() * 80,
      y: 10 + Math.random() * 80,
      vx: (Math.random() - 0.5) * 0.15,
      vy: (Math.random() - 0.5) * 0.15,
      size: 60 + Math.random() * 45,
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 0.5
    }))
  );

  useEffect(() => {
    let animationFrame: number;
    const update = () => {
      setBubbles(prev => prev.map(b => {
        let nextX = b.x + b.vx;
        let nextY = b.y + b.vy;
        let nextVx = b.vx;
        let nextVy = b.vy;
        let nextRotation = b.rotation + b.rotationSpeed;

        // Bouncing logic
        const margin = 5;
        if (nextX <= margin || nextX >= 100 - margin) {
          nextVx *= -1;
          nextX = Math.max(margin, Math.min(100 - margin, nextX));
        }
        if (nextY <= margin || nextY >= 100 - margin) {
          nextVy *= -1;
          nextY = Math.max(margin, Math.min(100 - margin, nextY));
        }

        // Very subtle drift for organic feel
        nextVx += (Math.random() - 0.5) * 0.002;
        nextVy += (Math.random() - 0.5) * 0.002;

        const maxSpeed = 0.2;
        nextVx = Math.max(-maxSpeed, Math.min(maxSpeed, nextVx));
        nextVy = Math.max(-maxSpeed, Math.min(maxSpeed, nextVy));

        return {
          ...b,
          x: nextX,
          y: nextY,
          vx: nextVx,
          vy: nextVy,
          rotation: nextRotation
        };
      }));
      animationFrame = requestAnimationFrame(update);
    };
    animationFrame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animationFrame);
  }, []);

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-pink-950/20 flex items-center justify-center">
      {/* Watermark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden">
        <div 
          className="text-pink-900/15 font-serif font-black text-5xl sm:text-7xl md:text-9xl text-center leading-[1.1] rotate-[-8deg] md:rotate-[-12deg] whitespace-nowrap"
        >
          I LOVE YOU<br />MY_LOVE ❤️
        </div>
      </div>

      {bubbles.map((b) => (
        <div
          key={b.id}
          className="absolute cursor-zoom-in group will-change-transform"
          style={{
            left: `${b.x}%`,
            top: `${b.y}%`,
            width: `${b.size}px`,
            height: `${b.size}px`,
            transform: `translate(-50%, -50%) rotate(${b.rotation}deg)`,
          }}
          onClick={(e) => {
            e.stopPropagation();
            onPhotoClick(b.src);
          }}
        >
          <div className="w-full h-full rounded-full overflow-hidden border-2 border-white/50 shadow-lg transition-transform duration-500 group-hover:scale-110 group-hover:shadow-pink-500/50">
            <img 
              src={b.src} 
              className="w-full h-full object-cover pointer-events-none"
              alt="Memory Bubble"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function ImagePreview({ src, onClose }: { src: string; onClose: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm cursor-zoom-out"
    >
      <motion.img 
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        exit={{ scale: 0.8 }}
        src={src}
        className="max-w-full max-h-full rounded-2xl shadow-2xl"
        alt="Preview"
        referrerPolicy="no-referrer"
      />
    </motion.div>
  );
}

function PasswordScreen({ onCorrectPassword }: { onCorrectPassword: () => void }) {
  const [input, setInput] = useState("");
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input === PASSWORD) {
      onCorrectPassword();
    } else {
      setError(true);
      setTimeout(() => setError(false), 1000);
    }
  };

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center p-6 bg-gradient-to-tr from-[#fff0f3] via-[#fffbfb] to-[#fdeef1] overflow-hidden">
      <SparkleTrail />

      {/* Ambient backgrounds */}
      <div className="absolute inset-0 pointer-events-none opacity-40">
        <div className="absolute top-0 right-0 w-[400px] md:w-[600px] h-[400px] md:h-[600px] bg-pink-100 rounded-full blur-[100px] md:blur-[130px] -translate-y-1/3 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-[400px] md:w-[600px] h-[400px] md:h-[600px] bg-purple-100 rounded-full blur-[100px] md:blur-[130px] translate-y-1/3 -translate-x-1/3" />
      </div>

      {/* Decorative background elements */}
      <motion.div 
        animate={{ scale: [1, 1.15, 1], rotate: [0, 8, 0] }}
        transition={{ duration: 6, repeat: Infinity }}
        className="absolute top-12 left-12 opacity-[0.14]"
      >
        <Heart size={90} fill="#ec4899" color="#ec4899" />
      </motion.div>
      <motion.div 
        animate={{ scale: [1, 1.1, 1], rotate: [0, -12, 0] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute bottom-12 right-12 opacity-[0.14]"
      >
        <Stars size={110} fill="#8b5cf6" color="#8b5cf6" />
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[90%] sm:max-w-md p-8 sm:p-11 bg-white/75 backdrop-blur-xl rounded-[2.75rem] shadow-[0_50px_100px_-20px_rgba(244,63,94,0.12),_0_15px_30px_-5px_rgba(0,0,0,0.04)] border border-white flex flex-col text-center"
      >
        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-pink-600 rounded-full flex items-center justify-center mx-auto mb-6 sm:mb-8 shadow-xl shadow-pink-200">
          <Lock className="text-white sm:size-8" />
        </div>
        <h1 className="text-2xl sm:text-4xl font-serif font-bold text-gray-800 mb-3 italic tracking-tight">A Message Awaits</h1>
        <p className="text-gray-500 mb-8 sm:mb-10 font-sans text-sm sm:text-base leading-relaxed">This is a private message for my_love.<br />Please enter the secret password.</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            id="password-field"
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type here..."
            className={`w-full px-6 py-4 bg-pink-50/50 border-2 rounded-2xl focus:outline-none transition-all duration-300 text-gray-800 ${
              error ? "border-red-400 shake bg-red-50/30" : "border-pink-50 focus:border-pink-300 focus:bg-white"
            } text-center text-xl tracking-widest placeholder:text-pink-200/80`}
          />
          <button
            id="enter-button"
            type="submit"
            className="w-full py-4 bg-pink-600 hover:bg-pink-700 text-white rounded-2xl font-bold shadow-lg shadow-pink-200 hover:shadow-pink-300 transition-all active:scale-95 hover:-translate-y-0.5 cursor-pointer"
          >
            Open with Love
          </button>
        </form>
        {error && <p className="text-red-500 mt-4 text-sm font-medium animate-pulse">Oops! That's not the right password.</p>}
      </motion.div>
      
      <style>{`
        .shake { animation: shake 0.5s ease-in-out; }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
      `}</style>
    </div>
  );
}

function FinalSlide() {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadClick = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      // 1. Try the server-side API first
      let response = await fetch("/api/download-pdf");
      
      // 2. If server API is not available (e.g., on Vercel static deployment), fetch the static asset directly
      if (!response.ok) {
        console.warn("API route not found or failed, falling back to static asset download...");
        response = await fetch("/A_Message_For_her_protected.pdf");
      }

      if (!response.ok) {
        throw new Error("Failed to retrieve the PDF from both the API and static fallback");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "A_Message_For_her_protected.pdf";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Secure download failed, triggering direct browser download fallback:", error);
      // Ultimate fallback: Standard top-level browser link download
      const a = document.createElement("a");
      a.href = "/A_Message_For_her_protected.pdf";
      a.download = "A_Message_For_her_protected.pdf";
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setIsDownloading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.2 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col items-center justify-center text-center p-6 md:p-14 space-y-6 md:space-y-10 w-full min-h-[450px] md:min-h-[500px]"
    >
      <motion.div variants={itemVariants} className="space-y-4 md:space-y-6 max-w-2xl mx-auto">
        <div className="w-16 h-16 md:w-20 md:h-20 bg-pink-100 rounded-full flex items-center justify-center mx-auto mb-2 md:mb-4 border border-pink-200 shadow-sm">
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Heart size={32} className="md:size-10 text-pink-500" fill="currentColor" />
          </motion.div>
        </div>
        
        <h2 className="text-3xl md:text-5xl font-serif font-bold text-gray-800 tracking-tight leading-tight">
          One Last Thought...
        </h2>
        
        <div className="space-y-4 md:space-y-6 py-2">
          <p className="text-gray-700 text-lg md:text-2xl font-serif italic leading-relaxed">
            "Whether you are interested in me, or if you already like someone else, please do not worry."
          </p>
          
          <p className="text-gray-500 text-base md:text-xl leading-relaxed">
            Your happiness is all that matters to me. I am truly happy just to see you happy, wherever life takes you and whatever path you choose.
          </p>
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="pt-4 md:pt-6 border-t border-pink-100 w-full max-w-md">
        <p className="text-pink-900/60 text-xs md:text-sm italic mb-6 md:mb-8">
          Thank you for taking the time to read my story.
        </p>
        
        <div className="flex flex-col items-center gap-6">
          <div className="flex flex-wrap items-center justify-center gap-2 md:gap-4">
            <div className="flex items-center gap-1.5 md:gap-2 px-4 md:px-6 py-2 md:py-3 bg-pink-50 text-pink-600 rounded-full border border-pink-100 text-[10px] md:text-sm font-medium">
              <Smile size={14} className="md:size-18" />
              <span>Always Supportive</span>
            </div>
            <div className="flex items-center gap-1.5 md:gap-2 px-4 md:px-6 py-2 md:py-3 bg-purple-50 text-purple-600 rounded-full border border-purple-100 text-[10px] md:text-sm font-medium">
              <Stars size={14} className="md:size-18" />
              <span>Always Kind</span>
            </div>
          </div>

          <button
            onClick={handleDownloadClick}
            disabled={isDownloading}
            className="flex items-center gap-3 px-8 py-4 bg-gray-900 text-white rounded-2xl font-bold shadow-xl shadow-gray-200 hover:bg-black transition-all active:scale-95 group select-none text-sm md:text-base border border-transparent hover:border-white/10 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDownloading ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                <span>Downloading...</span>
              </>
            ) : (
              <>
                <Download size={20} className="group-hover:-translate-y-0.5 transition-transform" />
                <span>Download Book</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function App() {
  const [status, setStatus] = useState<SlideStatus>("locked");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const nextSlide = () => {
    if (currentSlide < SLIDES.length - 1) {
      setCurrentSlide(s => s + 1);
    } else {
      setStatus("finished");
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(s => s - 1);
    }
  };

  if (status === "locked") {
    return (
      <PasswordScreen 
        onCorrectPassword={() => {
          setStatus("unfolding");
          // Safely initialize the sweet background chimes
          synthInstance.start(() => {});
        }} 
      />
    );
  }

  if (status === "unfolding") {
    return <EnvelopeUnfoldingScreen onComplete={() => setStatus("playing")} />;
  }

  const slide = SLIDES[currentSlide];

  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#fff0f3] via-[#fffbfb] to-[#fdeef1] font-sans selection:bg-pink-100 overflow-x-hidden pb-12 text-gray-800 relative">
      <SparkleTrail />
      <MusicPlayer synthesizer={synthInstance} />
      <FloatingHearts />
      <AnimatePresence>
        {previewImage && (
          <ImagePreview src={previewImage} onClose={() => setPreviewImage(null)} />
        )}
      </AnimatePresence>
      {/* Dynamic Background */}
      <div className="fixed inset-0 pointer-events-none opacity-40">
        <div className="absolute top-0 right-0 w-[400px] md:w-[700px] h-[400px] md:h-[700px] bg-pink-200 rounded-full blur-[100px] md:blur-[150px] -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-[400px] md:w-[700px] h-[400px] md:h-[700px] bg-purple-200 rounded-full blur-[100px] md:blur-[150px] translate-y-1/2 -translate-x-1/2" />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 md:py-20 flex flex-col items-center min-h-screen">
        
        {/* Elegant Top Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 md:mb-16 flex flex-col items-center gap-3"
        >
          <div className="flex items-center gap-3 px-5 py-2.5 bg-white/70 backdrop-blur-md rounded-full border border-pink-100 shadow-xl ring-1 ring-white/40">
            <motion.div
              animate={{ scale: [1, 1.25, 1], opacity: [0.8, 1, 0.8] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            >
              <Heart size={14} className="text-pink-500 fill-pink-500" />
            </motion.div>
            <span className="text-[11px] md:text-sm font-serif font-black tracking-[0.25em] text-pink-900 uppercase">
              my_love
            </span>
            <motion.div
              animate={{ scale: [1, 1.25, 1], opacity: [0.8, 1, 0.8] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 1.25 }}
            >
              <Heart size={14} className="text-pink-500 fill-pink-500" />
            </motion.div>
          </div>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="flex flex-col items-center gap-1.5"
          >
            <p className="text-[10px] md:text-xs text-pink-900/40 font-bold tracking-[0.35em] uppercase italic">
              A silent admiration since 2018
            </p>
            <div className="h-px w-8 bg-pink-200" />
          </motion.div>
        </motion.div>
        
        <main className="w-full max-w-4xl bg-white/80 backdrop-blur-3xl rounded-[30px] md:rounded-[40px] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] border border-white overflow-hidden flex flex-col min-h-[auto] md:min-h-[600px]">
          
          <div className="flex-1 flex flex-col md:flex-row">
            <AnimatePresence mode="wait">
              {status === "playing" ? (
                <motion.div 
                  key={slide.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col md:flex-row w-full h-full"
                >
                  {(slide as any).type === "bubbles" ? (
                    <div className="w-full h-full bg-pink-50/50 flex items-center justify-center relative overflow-hidden min-h-[500px]">
                      <PhotoBubbles onPhotoClick={setPreviewImage} />
                    </div>
                  ) : (
                    <>
                      {/* Image Side */}
                      <div 
                        className="md:w-1/2 h-56 md:h-auto relative overflow-hidden group cursor-zoom-in"
                        onClick={() => setPreviewImage(slide.image)}
                      >
                        <motion.img 
                          initial={{ scale: 1.15 }}
                          animate={{ scale: 1 }}
                          transition={{ duration: 1.8, ease: "easeOut" }}
                          src={slide.image}
                          alt={slide.title}
                          className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent md:bg-gradient-to-r md:from-black/20 md:to-transparent" />
                        <div className="absolute top-4 left-4 md:top-8 md:left-8 w-10 h-10 md:w-14 md:h-14 bg-white/30 backdrop-blur-md rounded-xl md:rounded-2xl flex items-center justify-center border border-white/40 group-hover:bg-pink-500/40 transition-all shadow-lg">
                          <div className="animate-pulse">
                            <Camera size={18} className="text-white md:hidden" />
                            <Camera size={24} className="text-white hidden md:block" />
                          </div>
                        </div>
                        <div className="absolute top-4 right-4 md:top-8 md:right-8 bg-white/30 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/40 text-[10px] text-white font-bold opacity-0 group-hover:opacity-100 transition-all tracking-widest shadow-lg">
                          TAP TO PREVIEW
                        </div>
                        
                        {/* Slide Counter (Mobile) */}
                        <div className="absolute bottom-4 left-5 md:hidden text-white/70 font-serif italic text-xs tracking-widest">
                          {String(currentSlide + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}
                        </div>
                      </div>

                      {/* Content Side */}
                      <div className="md:w-1/2 p-8 md:p-16 flex flex-col justify-center bg-gradient-to-br from-pink-50/40 via-white to-pink-50/10 border-l border-pink-100/30 text-gray-800 relative overflow-hidden">
                        {/* Decorative typographic backdrop */}
                        <div className="absolute right-4 bottom-0 opacity-[0.035] text-pink-750 pointer-events-none select-none font-serif font-black text-[12rem] leading-none mb-[-25px]">
                          ”
                        </div>
                        
                        <div className="space-y-8 md:space-y-12 relative z-10">
                          <div className="flex items-center justify-between">
                            <motion.div 
                              initial={{ scale: 0, rotate: -45 }}
                              animate={{ scale: 1, rotate: 0 }}
                              className="p-3 md:p-5 bg-pink-100 rounded-2xl md:rounded-3xl border border-pink-200 shadow-sm"
                            >
                              {slide.icon}
                            </motion.div>
                            <span className="hidden md:block text-pink-100 font-serif font-black italic text-5xl lg:text-7xl">
                              {String(currentSlide + 1).padStart(2, '0')}
                            </span>
                          </div>

                          <div className="space-y-5 md:space-y-8">
                            <motion.h2 
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="text-2xl sm:text-3xl lg:text-5xl font-serif font-bold text-gray-800 leading-[1.1] tracking-tighter animate-pulse-slow"
                            >
                              {slide.title}
                            </motion.h2>
                            <motion.p 
                              initial={{ opacity: 0, y: 15 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.25 }}
                              className="text-gray-650 text-base sm:text-lg lg:text-2xl lg:leading-relaxed font-sans italic whitespace-pre-line"
                            >
                              {slide.description}
                            </motion.p>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </motion.div>
              ) : (
                <div className="flex w-full">
                  <FinalSlide />
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Persistent Navigation Bar */}
          <div className="p-4 md:px-14 md:pb-14 md:pt-6 bg-white/40 border-t border-pink-50 flex items-center justify-between backdrop-blur-2xl">
            <button 
              onClick={() => {
                if (status === "finished") {
                  setStatus("playing");
                  setCurrentSlide(SLIDES.length - 1);
                } else {
                  prevSlide();
                }
              }}
              disabled={status === "playing" && currentSlide === 0}
              className={`flex items-center gap-2 p-3 md:p-5 rounded-2xl transition-all ${
                status === "playing" && currentSlide === 0 
                  ? 'text-gray-200 cursor-not-allowed opacity-30' 
                  : 'text-gray-400 hover:bg-pink-50 hover:text-pink-600 active:scale-95'
              }`}
            >
              <ChevronLeft size={24} className="md:size-32" />
              <span className="hidden md:inline font-bold tracking-widest text-xs uppercase opacity-60">Back</span>
            </button>

            <div className="flex items-center gap-2 md:gap-3.5">
              {SLIDES.map((_, i) => (
                <button 
                  key={i} 
                  onClick={() => {
                    setStatus("playing");
                    setCurrentSlide(i);
                  }}
                  className={`h-2 md:h-2.5 transition-all duration-700 cursor-pointer rounded-full relative group ${
                    status === "playing" && i === currentSlide ? 'w-10 md:w-16 bg-pink-500 shadow-lg shadow-pink-200' : 'w-2 md:w-2.5 bg-pink-100 hover:bg-pink-200'
                  }`}
                  aria-label={`Go to slide ${i + 1}`}
                >
                  <span className="absolute -inset-3" />
                  {/* Tooltip for desktop */}
                  <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity hidden md:block whitespace-nowrap">
                    Slide {i + 1}
                  </span>
                </button>
              ))}
              <button 
                onClick={() => setStatus("finished")}
                className={`h-2 md:h-2.5 transition-all duration-700 cursor-pointer rounded-full relative group ${
                  status === "finished" ? 'w-10 md:w-16 bg-purple-500 shadow-lg shadow-purple-200' : 'w-2 md:w-2.5 bg-purple-100 hover:bg-purple-200'
                }`}
                aria-label="Go to final slide"
              >
                <span className="absolute -inset-4" />
                <span className="absolute -top-12 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] px-3 py-1.5 rounded-full opacity-0 group-hover:opacity-100 pointer-events-none transition-all hidden md:block whitespace-nowrap shadow-2xl">
                  Conclusion
                </span>
              </button>
            </div>

            <button 
              onClick={nextSlide}
              disabled={status === "finished"}
              className={`group flex items-center gap-3 p-3.5 md:p-5 md:px-10 rounded-[1.25rem] font-bold transition-all active:scale-95 ${
                status === "finished"
                  ? 'bg-gray-100 text-gray-300 cursor-not-allowed opacity-30'
                  : 'bg-pink-600 text-white shadow-xl shadow-pink-200 hover:bg-pink-500 hover:-translate-y-1'
              }`}
            >
              <span className="md:inline text-xs md:text-sm tracking-[0.2em] uppercase">
                {status === "playing" && currentSlide === SLIDES.length - 1 ? 'Finish' : 'Next'}
              </span>
              <ChevronRight size={20} className="md:size-24 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </main>

        {/* Footer */}
        <footer className="mt-12 md:mt-16 text-center text-pink-900/30 text-[11px] md:text-sm max-w-xs md:max-w-md mx-auto leading-relaxed font-medium tracking-wide">
          Handcrafted with sincerity. 
          <br />
          Please cherish every word as much as I cherished writing them.
        </footer>
      </div>
    </div>
  );
}
