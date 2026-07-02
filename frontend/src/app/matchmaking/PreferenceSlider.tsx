"use client";
import { useState, useEffect, useRef } from "react";

interface PreferenceSliderProps {
  icon: React.ReactNode;
  label: string;
  value: number; // 0-100
  onChange: (value: number) => void;
}

const STEP = 25;

function snapToStep(v: number) {
  return Math.round(v / STEP) * STEP;
}

function matchLabel(value: number) {
  if (value >= 80) return { text: "Excellent Match", color: "text-emerald-600" };
  if (value >= 60) return { text: "Good Match", color: "text-amber-600" };
  return { text: "Needs Review", color: "text-rose-600" };
}

export default function PreferenceSlider({ icon, label, value, onChange }: PreferenceSliderProps) {
  // Snap incoming values (e.g. a stored 42% from an old default) to the nearest allowed step.
  const [local, setLocal] = useState(snapToStep(value));
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => setLocal(snapToStep(value)), [value]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = Number(e.target.value); // already a multiple of STEP, browser enforces it
    setLocal(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange(v), 300); // debounce API write
  }

  const { text, color } = matchLabel(local);

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-gradient-to-br from-amber-700 to-amber-500 flex items-center justify-center text-white">
            {icon}
          </div>
          <span className="text-stone-800 font-medium">{label}</span>
        </div>
        <span className={`text-sm font-medium ${color}`}>{text}</span>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        step={STEP}
        value={local}
        onChange={handleChange}
        className="w-full accent-amber-700"
      />
      <div className="flex justify-between text-xs text-stone-400 mt-1">
        <span>Low</span>
        <span>{local}%</span>
        <span>High</span>
      </div>
    </div>
  );
}