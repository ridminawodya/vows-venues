"use client";

import { motion } from "framer-motion";

interface Motif {
  id: number;
  emoji: string;
  x: number;
  y: number;
  size: number;
  duration: number;
  delay: number;
}

const EMOJIS = ["💍", "💕", "🌸", "✨", "🎀", "🕊️"];

const MOTIFS: Motif[] = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  emoji: EMOJIS[i % EMOJIS.length],
  x: (i * 37 + 5) % 100,
  y: (i * 53 + 8) % 100,
  size: 22 + ((i * 7) % 20),
  duration: 14 + (i % 5) * 3,
  delay: i * 0.6,
}));

/** Cute, ambient decorative motifs scoped to just the Settings pages —
 * absolute within the settings container (not `fixed`), so it never
 * bleeds into the rest of the dashboard. Purely decorative: aria-hidden,
 * pointer-events-none, no external images. */
export default function SettingsBackgroundDecor() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      {MOTIFS.map((m) => (
        <motion.span
          key={m.id}
          className="absolute"
          style={{
            left: `${m.x}%`,
            top: `${m.y}%`,
            fontSize: m.size,
            opacity: 0.16,
            filter: "grayscale(0.15)",
          }}
          animate={{
            y: [0, -22, 0],
            x: [0, 12, 0],
            rotate: [0, 8, -8, 0],
            opacity: [0.1, 0.22, 0.1],
          }}
          transition={{
            duration: m.duration,
            delay: m.delay,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          {m.emoji}
        </motion.span>
      ))}
    </div>
  );
}
