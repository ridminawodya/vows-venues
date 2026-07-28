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
  religion_dealbreaker: boolean;
  caste_dealbreaker: boolean;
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
  hobbies: MultiSelectField;
  smoking: MultiSelectField;
  drinking: MultiSelectField;
  religionOptions: string[];
  casteOptions: string[];
  educationOptions: string[];
  hobbyOptions: string[];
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
        <h3 className="font-cormorant text-3xl font-light mt-2" style={{ color: "#651D32" }}>{title}</h3>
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
      className="btn-gold"
      style={{ width: "auto", padding: "0 40px", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
    >
      {label}
    </button>
  );
}

function DealbreakerToggle({ checked, onChange, label = "This is a dealbreaker — only show matches within my picks" }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <label className="flex items-center justify-center gap-2.5 mx-auto max-w-xs cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 accent-[#651D32]"
      />
      <span className="text-xs text-gray-500 text-left">{label}</span>
    </label>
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
            className="vv-chip-toggle"
            style={isSelected ? { borderColor: "#651D32", background: "rgba(101,29,50,0.08)", color: "#651D32", fontWeight: 700 } : undefined}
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
  hobbies,
  smoking,
  drinking,
  religionOptions,
  casteOptions,
  educationOptions,
  hobbyOptions,
  onExitToPreviousStep,
  onFinish,
  isLoading,
}: PartnerPreferenceQuizProps) {
  const [qIndex, setQIndex] = useState(0);
  const totalQuestions = 14;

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
            style={{ width: i === qIndex ? "22px" : "6px", background: i <= qIndex ? "#651D32" : "rgba(198,161,91,0.3)" }}
          />
        ))}
      </div>

      <div key={qIndex} className="animate-in fade-in slide-in-from-right-4 duration-300 text-center">
        {qIndex === 0 && (
          <QuestionShell emoji="💛" title="What age range feels right?" subtitle="You can always widen this later.">
            <div className="flex items-center justify-center gap-4">
              <div>
                <label className="field-label">From</label>
                <input type="number" value={preferenceData.min_age} onChange={(e) => setPreferenceData((p) => ({ ...p, min_age: e.target.value }))} className="vv-input" style={{ width: "96px", textAlign: "center", fontSize: "18px", fontWeight: 600 }} />
              </div>
              <span className="text-xl mt-6" style={{ color: "#4E1626" }}>—</span>
              <div>
                <label className="field-label">To</label>
                <input type="number" value={preferenceData.max_age} onChange={(e) => setPreferenceData((p) => ({ ...p, max_age: e.target.value }))} className="vv-input" style={{ width: "96px", textAlign: "center", fontSize: "18px", fontWeight: 600 }} />
              </div>
            </div>
            {!ageValid && <p className="vv-field-error">Max age must be greater than or equal to min age</p>}
            <ContinueButton onClick={goNext} disabled={!ageValid} />
          </QuestionShell>
        )}

        {qIndex === 1 && (
          <QuestionShell emoji="📏" title="What height range works for you?" subtitle="In centimetres.">
            <div className="flex items-center justify-center gap-4">
              <div>
                <label className="field-label">From (cm)</label>
                <input type="number" value={preferenceData.min_height} onChange={(e) => setPreferenceData((p) => ({ ...p, min_height: e.target.value }))} className="vv-input" style={{ width: "96px", textAlign: "center", fontSize: "18px", fontWeight: 600 }} />
              </div>
              <span className="text-xl mt-6" style={{ color: "#4E1626" }}>—</span>
              <div>
                <label className="field-label">To (cm)</label>
                <input type="number" value={preferenceData.max_height} onChange={(e) => setPreferenceData((p) => ({ ...p, max_height: e.target.value }))} className="vv-input" style={{ width: "96px", textAlign: "center", fontSize: "18px", fontWeight: 600 }} />
              </div>
            </div>
            {!heightValid && <p className="vv-field-error">Max height must be greater than or equal to min height</p>}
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
                    className="vv-chip-toggle"
                    style={selected ? { borderColor: "#651D32", background: "rgba(101,29,50,0.08)", color: "#651D32", fontWeight: 700 } : undefined}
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
            {religion.values.length > 0 && (
              <div className="mt-4">
                <DealbreakerToggle
                  checked={preferenceData.religion_dealbreaker}
                  onChange={(v) => setPreferenceData((p) => ({ ...p, religion_dealbreaker: v }))}
                />
              </div>
            )}
            <ContinueButton onClick={goNext} label={religion.values.length === 0 ? "Skip — Any Religion" : "Continue"} />
          </QuestionShell>
        )}

        {qIndex === 4 && (
          <QuestionShell emoji="🕉️" title="Any caste preference?" subtitle="Pick as many as you like, or none for 'Any'.">
            <ChipGrid options={casteOptions} selected={caste.values} onToggle={(v) => caste.setValues((prev) => toggleItem(prev, v))} />
            {caste.values.length > 0 && (
              <div className="mt-4">
                <DealbreakerToggle
                  checked={preferenceData.caste_dealbreaker}
                  onChange={(v) => setPreferenceData((p) => ({ ...p, caste_dealbreaker: v }))}
                />
              </div>
            )}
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
          <QuestionShell emoji="🎨" title="What would you love to enjoy together?" subtitle="Pick as many as you like, or none for 'Any'.">
            <ChipGrid options={hobbyOptions} selected={hobbies.values} onToggle={(v) => hobbies.setValues((prev) => toggleItem(prev, v))} />
            <ContinueButton onClick={goNext} label={hobbies.values.length === 0 ? "Skip — Any Interests" : "Continue"} />
          </QuestionShell>
        )}

        {qIndex === 9 && (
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
                    className={`role-card${selected ? " selected" : ""}`}
                  >
                    <div className="text-2xl mb-2">{fb.emoji}</div>
                    <div className="font-bold text-sm" style={{ color: selected ? "#651D32" : "#2E2B2B" }}>{fb.value}</div>
                    <div className="text-xs mt-1" style={{ color: "#9ca3af" }}>{fb.desc}</div>
                  </button>
                );
              })}
            </div>
          </QuestionShell>
        )}

        {qIndex === 10 && (
          <QuestionShell emoji="🚬" title="Comfortable with smoking?" subtitle="Pick everything you'd accept.">
            <ChipGrid options={LIFESTYLE_CHOICES} selected={smoking.values} onToggle={(v) => smoking.setValues((prev) => toggleItem(prev, v))} />
            <ContinueButton onClick={goNext} label={smoking.values.length === 0 ? "Skip — Doesn't Matter" : "Continue"} />
          </QuestionShell>
        )}

        {qIndex === 11 && (
          <QuestionShell emoji="🍷" title="Comfortable with drinking?" subtitle="Pick everything you'd accept.">
            <ChipGrid options={LIFESTYLE_CHOICES} selected={drinking.values} onToggle={(v) => drinking.setValues((prev) => toggleItem(prev, v))} />
            <ContinueButton onClick={goNext} label={drinking.values.length === 0 ? "Skip — Doesn't Matter" : "Continue"} />
          </QuestionShell>
        )}

        {qIndex === 12 && (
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
                    className="vv-chip-toggle"
                    style={selected ? { borderColor: "#651D32", background: "rgba(101,29,50,0.08)", color: "#651D32", fontWeight: 700 } : undefined}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </QuestionShell>
        )}

        {qIndex === 13 && (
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
                    className="vv-chip-toggle"
                    style={selected ? { borderColor: "#651D32", background: "rgba(101,29,50,0.08)", color: "#651D32", fontWeight: 700 } : undefined}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {isLoading && (
              <p className="flex items-center justify-center gap-2 text-sm" style={{ color: "#651D32" }}>
                <Loader2 className="w-4 h-4 animate-spin" /> Finding your best match…
              </p>
            )}
          </QuestionShell>
        )}
      </div>

      <button
        type="button"
        onClick={goBack}
        className="flex items-center gap-1.5 text-xs tracking-widest uppercase text-gray-400 transition mx-auto"
        style={{ background: "none", border: "none", cursor: "pointer" }}
        onMouseEnter={e => { e.currentTarget.style.color = "#651D32" }}
        onMouseLeave={e => { e.currentTarget.style.color = "" }}
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back
      </button>
    </div>
  );
}
