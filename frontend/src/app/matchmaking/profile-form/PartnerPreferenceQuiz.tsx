"use client";

import { useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";

export interface PreferenceData {
  min_age: string;
  max_age: string;
  min_height: string;
  max_height: string;
  min_income: string;
  family_background: string;
  accepts_children: string;
  horoscope_required: boolean;
}

interface MultiSelectField {
  values: string[];
  setValues: React.Dispatch<React.SetStateAction<string[]>>;
}

interface PartnerPreferenceQuizProps {
  preferenceData: PreferenceData;
  setPreferenceData: React.Dispatch<React.SetStateAction<PreferenceData>>;
  religion: MultiSelectField;
  caste: MultiSelectField;
  education: MultiSelectField;
  occupation: MultiSelectField;
  district: MultiSelectField;
  smoking: MultiSelectField;
  drinking: MultiSelectField;
  religionOptions: string[];
  casteOptions: string[];
  educationOptions: string[];
  onExitToPreviousStep: () => void;
  onFinish: () => void;
  isLoading: boolean;
}

const OCCUPATION_OPTIONS = [
  "Software Engineer", "Doctor", "Teacher", "Engineer", "Business Owner",
  "Government Officer", "Accountant", "Lawyer", "Nurse", "Other Professional",
];
const POPULAR_DISTRICTS = ["Colombo", "Gampaha", "Kandy", "Galle", "Kalutara", "Kurunegala", "Jaffna", "Matara"];
const LIFESTYLE_CHOICES = ["No", "Occasional", "Yes"];
const INCOME_BRACKETS = [
  { label: "Any", value: "0" },
  { label: "Rs. 50,000+", value: "50000" },
  { label: "Rs. 100,000+", value: "100000" },
  { label: "Rs. 200,000+", value: "200000" },
  { label: "Rs. 300,000+", value: "300000" },
];
const FAMILY_BACKGROUNDS = [
  { value: "Conservative", emoji: "🏛️", desc: "Traditional values, close-knit family life" },
  { value: "Moderate", emoji: "⚖️", desc: "A balance of tradition and modern outlook" },
  { value: "Liberal", emoji: "🌆", desc: "Open-minded, modern & independent" },
];

function toggleItem(list: string[], item: string) {
  return list.includes(item) ? list.filter((i) => i !== item) : [...list, item];
}

function QuestionShell({
  emoji, title, subtitle, children,
}: { emoji: string; title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-3xl">{emoji}</span>
        <h3 className="font-cormorant text-3xl font-light text-[#cc2d71] mt-2">{title}</h3>
        {subtitle && <p className="text-sm text-gray-400 mt-1">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

function ContinueButton({ onClick, disabled, label = "Continue" }: { onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="px-10 py-3 bg-gradient-to-r from-[#ff8eb8] to-[#e63f88] hover:brightness-110 text-white text-xs font-bold tracking-widest uppercase transition duration-300 rounded-lg disabled:opacity-40"
    >
      {label}
    </button>
  );
}

function ChipGrid({ options, selected, onToggle }: { options: string[]; selected: string[]; onToggle: (v: string) => void }) {
  return (
    <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
      {options.map((opt) => {
        const isSelected = selected.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onToggle(opt)}
            className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all ${
              isSelected
                ? "bg-[#e63f88] border-[#e63f88] text-white"
                : "bg-white/90 border-[#e63f88]/25 text-[#4a1a39] hover:border-[#e63f88]/60"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export default function PartnerPreferenceQuiz({
  preferenceData,
  setPreferenceData,
  religion,
  caste,
  education,
  occupation,
  district,
  smoking,
  drinking,
  religionOptions,
  casteOptions,
  educationOptions,
  onExitToPreviousStep,
  onFinish,
  isLoading,
}: PartnerPreferenceQuizProps) {
  const [qIndex, setQIndex] = useState(0);
  const totalQuestions = 13;

  const goBack = () => {
    if (qIndex === 0) onExitToPreviousStep();
    else setQIndex((i) => i - 1);
  };
  const goNext = () => {
    if (qIndex === totalQuestions - 1) onFinish();
    else setQIndex((i) => i + 1);
  };
  const autoAdvance = () => {
    if (qIndex === totalQuestions - 1) onFinish();
    else setQIndex((i) => i + 1);
  };

  const ageValid = Number(preferenceData.min_age) > 0 && Number(preferenceData.max_age) >= Number(preferenceData.min_age);
  const heightValid = Number(preferenceData.min_height) > 0 && Number(preferenceData.max_height) >= Number(preferenceData.min_height);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center gap-1.5 flex-wrap max-w-sm mx-auto">
        {Array.from({ length: totalQuestions }).map((_, i) => (
          <div
            key={i}
            className="h-1.5 rounded-full transition-all duration-300"
            style={{ width: i === qIndex ? "22px" : "6px", background: i <= qIndex ? "#e63f88" : "#f2c8dd" }}
          />
        ))}
      </div>

      <div key={qIndex} className="animate-in fade-in slide-in-from-right-4 duration-300 text-center">
        {qIndex === 0 && (
          <QuestionShell emoji="💛" title="What age range feels right?" subtitle="You can always widen this later.">
            <div className="flex items-center justify-center gap-4">
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">From</label>
                <input type="number" value={preferenceData.min_age} onChange={(e) => setPreferenceData((p) => ({ ...p, min_age: e.target.value }))} className="w-24 p-3 text-center text-lg font-semibold outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39] focus:border-[#e63f88]" />
              </div>
              <span className="text-[#cc2d71] text-xl mt-6">—</span>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">To</label>
                <input type="number" value={preferenceData.max_age} onChange={(e) => setPreferenceData((p) => ({ ...p, max_age: e.target.value }))} className="w-24 p-3 text-center text-lg font-semibold outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39] focus:border-[#e63f88]" />
              </div>
            </div>
            <ContinueButton onClick={goNext} disabled={!ageValid} />
          </QuestionShell>
        )}

        {qIndex === 1 && (
          <QuestionShell emoji="📏" title="What height range works for you?" subtitle="In centimetres.">
            <div className="flex items-center justify-center gap-4">
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">From (cm)</label>
                <input type="number" value={preferenceData.min_height} onChange={(e) => setPreferenceData((p) => ({ ...p, min_height: e.target.value }))} className="w-24 p-3 text-center text-lg font-semibold outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39] focus:border-[#e63f88]" />
              </div>
              <span className="text-[#cc2d71] text-xl mt-6">—</span>
              <div>
                <label className="block text-[10px] tracking-widest uppercase text-gray-400 mb-2">To (cm)</label>
                <input type="number" value={preferenceData.max_height} onChange={(e) => setPreferenceData((p) => ({ ...p, max_height: e.target.value }))} className="w-24 p-3 text-center text-lg font-semibold outline-none rounded-lg bg-white/90 border border-[#e63f88]/25 text-[#4a1a39] focus:border-[#e63f88]" />
              </div>
            </div>
            <ContinueButton onClick={goNext} disabled={!heightValid} />
          </QuestionShell>
        )}

        {qIndex === 2 && (
          <QuestionShell emoji="💼" title="Any minimum income comfort level?" subtitle="Purely optional — pick 'Any' to skip.">
            <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
              {INCOME_BRACKETS.map((b) => {
                const selected = preferenceData.min_income === b.value;
                return (
                  <button
                    key={b.value}
                    type="button"
                    onClick={() => {
                      setPreferenceData((p) => ({ ...p, min_income: b.value }));
                      autoAdvance();
                    }}
                    className={`px-4 py-2 rounded-full text-sm font-semibold border transition-all ${
                      selected ? "bg-[#e63f88] border-[#e63f88] text-white" : "bg-white/90 border-[#e63f88]/25 text-[#4a1a39] hover:border-[#e63f88]/60"
                    }`}
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
          </QuestionShell>
        )}

        {qIndex === 3 && (
          <QuestionShell emoji="🙏" title="Any religions you'd like to prioritize?" subtitle="Pick as many as you like, or none for 'Any'.">
            <ChipGrid options={religionOptions} selected={religion.values} onToggle={(v) => religion.setValues((prev) => toggleItem(prev, v))} />
            <ContinueButton onClick={goNext} label={religion.values.length === 0 ? "Skip — Any Religion" : "Continue"} />
          </QuestionShell>
        )}

        {qIndex === 4 && (
          <QuestionShell emoji="🕉️" title="Any caste preference?" subtitle="Pick as many as you like, or none for 'Any'.">
            <ChipGrid options={casteOptions} selected={caste.values} onToggle={(v) => caste.setValues((prev) => toggleItem(prev, v))} />
            <ContinueButton onClick={goNext} label={caste.values.length === 0 ? "Skip — Any Caste" : "Continue"} />
          </QuestionShell>
        )}

        {qIndex === 5 && (
          <QuestionShell emoji="🎓" title="Preferred education level?" subtitle="Pick as many as you like, or none for 'Any'.">
            <ChipGrid options={educationOptions} selected={education.values} onToggle={(v) => education.setValues((prev) => toggleItem(prev, v))} />
            <ContinueButton onClick={goNext} label={education.values.length === 0 ? "Skip — Any Education" : "Continue"} />
          </QuestionShell>
        )}

        {qIndex === 6 && (
          <QuestionShell emoji="👔" title="Any occupations you're drawn to?" subtitle="Pick as many as you like, or none for 'Any'.">
            <ChipGrid options={OCCUPATION_OPTIONS} selected={occupation.values} onToggle={(v) => occupation.setValues((prev) => toggleItem(prev, v))} />
            <ContinueButton onClick={goNext} label={occupation.values.length === 0 ? "Skip — Any Occupation" : "Continue"} />
          </QuestionShell>
        )}

        {qIndex === 7 && (
          <QuestionShell emoji="📍" title="Which areas would work for you?" subtitle="Pick a few, or none for 'Anywhere'.">
            <ChipGrid options={POPULAR_DISTRICTS} selected={district.values} onToggle={(v) => district.setValues((prev) => toggleItem(prev, v))} />
            <ContinueButton onClick={goNext} label={district.values.length === 0 ? "Skip — Anywhere" : "Continue"} />
          </QuestionShell>
        )}

        {qIndex === 8 && (
          <QuestionShell emoji="🏡" title="What kind of family background do you connect with?">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl mx-auto">
              {FAMILY_BACKGROUNDS.map((fb) => {
                const selected = preferenceData.family_background === fb.value;
                return (
                  <button
                    key={fb.value}
                    type="button"
                    onClick={() => {
                      setPreferenceData((p) => ({ ...p, family_background: fb.value }));
                      autoAdvance();
                    }}
                    className={`p-5 rounded-xl border text-center transition-all ${
                      selected ? "bg-[#e63f88] border-[#e63f88] text-white" : "bg-white/90 border-[#e63f88]/25 text-[#4a1a39] hover:-translate-y-0.5 hover:border-[#e63f88]/60"
                    }`}
                  >
                    <div className="text-2xl mb-2">{fb.emoji}</div>
                    <div className="font-bold text-sm">{fb.value}</div>
                    <div className={`text-xs mt-1 ${selected ? "text-white/85" : "text-gray-400"}`}>{fb.desc}</div>
                  </button>
                );
              })}
            </div>
          </QuestionShell>
        )}

        {qIndex === 9 && (
          <QuestionShell emoji="🚬" title="Comfortable with smoking?" subtitle="Pick everything you'd accept.">
            <ChipGrid options={LIFESTYLE_CHOICES} selected={smoking.values} onToggle={(v) => smoking.setValues((prev) => toggleItem(prev, v))} />
            <ContinueButton onClick={goNext} label={smoking.values.length === 0 ? "Skip — Doesn't Matter" : "Continue"} />
          </QuestionShell>
        )}

        {qIndex === 10 && (
          <QuestionShell emoji="🍷" title="Comfortable with drinking?" subtitle="Pick everything you'd accept.">
            <ChipGrid options={LIFESTYLE_CHOICES} selected={drinking.values} onToggle={(v) => drinking.setValues((prev) => toggleItem(prev, v))} />
            <ContinueButton onClick={goNext} label={drinking.values.length === 0 ? "Skip — Doesn't Matter" : "Continue"} />
          </QuestionShell>
        )}

        {qIndex === 11 && (
          <QuestionShell emoji="👶" title="Open to a partner who already has children?">
            <div className="flex flex-wrap justify-center gap-2">
              {["Yes", "No", "Doesn't Matter"].map((opt) => {
                const selected = preferenceData.accepts_children === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setPreferenceData((p) => ({ ...p, accepts_children: opt }));
                      autoAdvance();
                    }}
                    className={`px-6 py-3 rounded-xl text-sm font-bold border transition-all ${
                      selected ? "bg-[#e63f88] border-[#e63f88] text-white" : "bg-white/90 border-[#e63f88]/25 text-[#4a1a39] hover:border-[#e63f88]/60"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </QuestionShell>
        )}

        {qIndex === 12 && (
          <QuestionShell emoji="🔮" title="Should a horoscope match be required?">
            <div className="flex flex-wrap justify-center gap-2">
              {[{ label: "Yes, required", value: true }, { label: "No, not required", value: false }].map((opt) => {
                const selected = preferenceData.horoscope_required === opt.value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    disabled={isLoading}
                    onClick={() => {
                      setPreferenceData((p) => ({ ...p, horoscope_required: opt.value }));
                      autoAdvance();
                    }}
                    className={`px-6 py-3 rounded-xl text-sm font-bold border transition-all disabled:opacity-50 ${
                      selected ? "bg-[#e63f88] border-[#e63f88] text-white" : "bg-white/90 border-[#e63f88]/25 text-[#4a1a39] hover:border-[#e63f88]/60"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {isLoading && (
              <p className="flex items-center justify-center gap-2 text-sm text-[#cc2d71]">
                <Loader2 className="w-4 h-4 animate-spin" /> Finding your best match…
              </p>
            )}
          </QuestionShell>
        )}
      </div>

      <button
        type="button"
        onClick={goBack}
        className="flex items-center gap-1.5 text-xs tracking-widest uppercase text-gray-400 hover:text-[#cc2d71] transition mx-auto"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </button>
    </div>
  );
}
