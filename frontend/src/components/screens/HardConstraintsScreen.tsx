"use client";
import React, { useState } from 'react';
import { Shield, Users, MapPin, Ruler, GraduationCap, Briefcase, Star, Save, CheckCircle2, Info, Check } from 'lucide-react';

type ConstraintMode = 'hard' | 'soft' | 'any';

interface FieldConfig {
  key: 'religions' | 'castes' | 'locations' | 'education' | 'profession';
  label: string;
  icon: React.ReactNode;
  options: string[];
  supportsHard: boolean;
  supportsSoft: boolean;
}

const FIELD_CONFIG: FieldConfig[] = [
  { key: 'religions', label: 'Religion', icon: <Star className="w-5 h-5" />, options: ['Buddhist', 'Hindu', 'Christian', 'Muslim'], supportsHard: true, supportsSoft: true },
  { key: 'castes', label: 'Caste / Community', icon: <Users className="w-5 h-5" />, options: ['Govigama', 'Karava', 'Vellalar', 'Salagama'], supportsHard: true, supportsSoft: true },
  { key: 'locations', label: 'District', icon: <MapPin className="w-5 h-5" />, options: ['Colombo', 'Kandy', 'Galle', 'Jaffna', 'Matara'], supportsHard: true, supportsSoft: true },
  { key: 'education', label: 'Education', icon: <GraduationCap className="w-5 h-5" />, options: ["O/L", "A/L", "Bachelor's", "Master's", "PhD"], supportsHard: false, supportsSoft: true },
  { key: 'profession', label: 'Profession', icon: <Briefcase className="w-5 h-5" />, options: ['Engineer', 'Doctor', 'Teacher', 'Business', 'IT Professional'], supportsHard: false, supportsSoft: true },
];

interface HardConstraintsScreenProps {
  initialData: any;
  onSave: (hard: any, soft: any) => Promise<boolean>;
}

/** Multi-select chip picker — replaces the old single-value dropdown so seekers can accept several values per field. */
function ChipMultiSelect({ options, selected, onToggle, disabled }: { options: string[]; selected: string[]; onToggle: (val: string) => void; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2" role="group">
      {options.map((opt) => {
        const isOn = selected.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onToggle(opt)}
            disabled={disabled}
            aria-pressed={isOn}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-pill)] text-xs font-semibold transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              background: isOn ? 'var(--color-primary)' : 'var(--color-background-alt)',
              color: isOn ? '#fff' : 'var(--color-text-muted)',
              border: `1px solid ${isOn ? 'var(--color-primary)' : 'var(--color-border-solid)'}`,
            }}
          >
            {isOn && <Check className="w-3 h-3" />}
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export default function HardConstraintsScreen({ initialData, onSave }: HardConstraintsScreenProps) {
  const [minAge, setMinAge] = useState(initialData?.min_age || 22);
  const [maxAge, setMaxAge] = useState(initialData?.max_age || 32);
  const [minHeight, setMinHeight] = useState(initialData?.min_height || 155);
  const [maxHeight, setMaxHeight] = useState(initialData?.max_height || 185);

  // Multi-value selections per field
  const [selections, setSelections] = useState<Record<string, string[]>>({
    religions: initialData?.religions || [],
    castes: initialData?.castes || [],
    locations: initialData?.locations || [],
    education: [],
    profession: [],
  });

  const [modes, setModes] = useState<Record<string, ConstraintMode>>({
    religions: 'hard',
    castes: 'hard',
    locations: 'hard',
    education: 'soft',
    profession: 'soft',
  });

  // Adjustable 1–5 importance, used only while a field is in 'soft' mode.
  const [weights, setWeights] = useState<Record<string, number>>({
    religions: 5,
    castes: 4,
    locations: 4,
    education: 3,
    profession: 3,
  });

  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleToggleValue = (key: string, val: string) => {
    setSelections((prev) => {
      const current = prev[key] || [];
      const next = current.includes(val) ? current.filter((v) => v !== val) : [...current, val];
      return { ...prev, [key]: next };
    });
  };

  const handleModeChange = (key: string, mode: ConstraintMode) => {
    setModes((prev) => ({ ...prev, [key]: mode }));
  };

  const handleWeightChange = (key: string, val: number) => {
    setWeights((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = async () => {
    setLoading(true);

    const hardData: any = {
      min_age: minAge,
      max_age: maxAge,
      min_height: minHeight,
      max_height: maxHeight,
      religions: [],
      castes: [],
      locations: [],
    };

    const softData: any = {
      preferred_religions: [], religion_weight: 0,
      preferred_castes: [], caste_weight: 0,
      preferred_locations: [], location_weight: 0,
      preferred_educations: [], education_weight: 0,
      preferred_professions: [], profession_weight: 0,
      preferred_min_height: null, preferred_max_height: null, height_weight: 0,
    };

    FIELD_CONFIG.forEach((field) => {
      const values = selections[field.key];
      const mode = modes[field.key];
      if (!values || values.length === 0) return;

      if (mode === 'hard') {
        if (field.key === 'religions') hardData.religions = values;
        if (field.key === 'castes') hardData.castes = values;
        if (field.key === 'locations') hardData.locations = values;
      }

      if (mode === 'soft') {
        const weight = weights[field.key];
        if (field.key === 'religions') { softData.preferred_religions = values; softData.religion_weight = weight; }
        if (field.key === 'castes') { softData.preferred_castes = values; softData.caste_weight = weight; }
        if (field.key === 'locations') { softData.preferred_locations = values; softData.location_weight = weight; }
        if (field.key === 'education') { softData.preferred_educations = values; softData.education_weight = weight; }
        if (field.key === 'profession') { softData.preferred_professions = values; softData.profession_weight = weight; }
      }
    });

    const ok = await onSave(hardData, softData);
    setLoading(false);
    if (ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  return (
    <div className="space-y-6 fade-in-up">
      {/* Header */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-4">
          <div className="seal w-12 h-12 shrink-0">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-serif text-xl font-semibold text-[var(--color-primary)]">Match Constraints</h2>
            <p className="text-[var(--color-text-muted)] font-sans text-sm mt-0.5">
              Choose which criteria are hard, soft, or optional for your match search.
            </p>
          </div>
        </div>
        <div className="mt-4 rounded-[var(--radius-md)] p-4 space-y-2" style={{ background: 'var(--color-background-alt)', border: '1px solid var(--color-border-solid)' }}>
          <p className="font-sans text-xs leading-relaxed flex items-start gap-2" style={{ color: 'var(--color-text-muted)' }}>
            <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--color-primary)' }} />
            <span>
              Choose <strong className="text-[var(--color-primary)]">Hard</strong> for strict filters, <strong className="text-[var(--color-primary)]">Soft</strong> for weighted preferences, or <strong className="text-[var(--color-primary)]">Optional</strong> to leave the criterion open.
              Hard rules remove mismatches completely; soft preferences surface better matches without excluding others. You can select more than one value per field.
            </span>
          </p>
        </div>
      </div>

      {/* Age Range Card */}
      <div className="glass-card p-6 space-y-5">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-[var(--radius-sm)] flex items-center justify-center" style={{ background: 'color-mix(in srgb, var(--brand-gold) 14%, transparent)' }}>
            <Users className="w-4 h-4" style={{ color: 'var(--color-secondary-dark)' }} />
          </div>
          <h3 className="font-serif font-semibold text-base text-[var(--color-text)]">Age Range</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="field-label" htmlFor="min_age_range">Minimum Age</label>
            <div className="flex items-center gap-3">
              <input
                id="min_age_range" type="range" min={18} max={60} value={minAge}
                onChange={(e) => setMinAge(+e.target.value)}
                style={{ '--val': `${((minAge - 18) / 42) * 100}%` } as React.CSSProperties}
                aria-label={`Minimum age, ${minAge}`}
              />
              <span className="font-serif font-bold text-[var(--color-primary)] text-lg w-10 text-center">{minAge}</span>
            </div>
          </div>
          <div>
            <label className="field-label" htmlFor="max_age_range">Maximum Age</label>
            <div className="flex items-center gap-3">
              <input
                id="max_age_range" type="range" min={18} max={65} value={maxAge}
                onChange={(e) => setMaxAge(+e.target.value)}
                style={{ '--val': `${((maxAge - 18) / 47) * 100}%` } as React.CSSProperties}
                aria-label={`Maximum age, ${maxAge}`}
              />
              <span className="font-serif font-bold text-[var(--color-primary)] text-lg w-10 text-center">{maxAge}</span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 items-center rounded-[var(--radius-md)] p-3" style={{ background: 'var(--color-background-alt)', border: '1px solid var(--color-border-solid)' }}>
          <span className="font-sans text-sm text-[var(--color-text-muted)]">Accepted age window:</span>
          <span className="font-bold text-[var(--color-primary)] font-serif">{minAge} – {maxAge} years</span>
          {maxAge - minAge < 4 && <span className="badge badge-primary ml-auto">Narrow Range</span>}
        </div>
      </div>

      {/* Height Range Card */}
      <div className="glass-card p-6 space-y-5">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-9 h-9 rounded-[var(--radius-sm)] flex items-center justify-center" style={{ background: 'color-mix(in srgb, var(--brand-gold) 14%, transparent)' }}>
            <Ruler className="w-4 h-4" style={{ color: 'var(--color-secondary-dark)' }} />
          </div>
          <h3 className="font-serif font-semibold text-base text-[var(--color-text)]">Height Range</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="field-label" htmlFor="min_height_range">Min Height (cm)</label>
            <div className="flex items-center gap-3">
              <input
                id="min_height_range" type="range" min={140} max={200} value={minHeight}
                onChange={(e) => setMinHeight(+e.target.value)}
                style={{ '--val': `${((minHeight - 140) / 60) * 100}%` } as React.CSSProperties}
                aria-label={`Minimum height, ${minHeight} centimeters`}
              />
              <span className="font-serif font-bold text-[var(--color-primary)] text-lg w-12 text-center">{minHeight}</span>
            </div>
          </div>
          <div>
            <label className="field-label" htmlFor="max_height_range">Max Height (cm)</label>
            <div className="flex items-center gap-3">
              <input
                id="max_height_range" type="range" min={140} max={210} value={maxHeight}
                onChange={(e) => setMaxHeight(+e.target.value)}
                style={{ '--val': `${((maxHeight - 140) / 70) * 100}%` } as React.CSSProperties}
                aria-label={`Maximum height, ${maxHeight} centimeters`}
              />
              <span className="font-serif font-bold text-[var(--color-primary)] text-lg w-12 text-center">{maxHeight}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Selection Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {FIELD_CONFIG.map((field) => {
          const mode = modes[field.key];
          const selectedValues = selections[field.key] || [];
          const weight = weights[field.key];

          return (
            <div key={field.key} className="luxury-card p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[var(--radius-sm)] flex items-center justify-center text-[var(--color-primary)]"
                  style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--brand-burgundy) 10%, transparent), color-mix(in srgb, var(--brand-gold) 12%, transparent))' }}>
                  {field.icon}
                </div>
                <span className="field-label !mb-0">{field.label}</span>
              </div>

              <ChipMultiSelect
                options={field.options}
                selected={selectedValues}
                onToggle={(val) => handleToggleValue(field.key, val)}
              />

              {/* Hard / Soft / Optional mode switch */}
              <div className="grid grid-cols-3 gap-2">
                {(['hard', 'soft', 'any'] as ConstraintMode[]).map((option) => {
                  const disabled = option === 'hard' ? !field.supportsHard : option === 'soft' ? !field.supportsSoft : false;
                  const isActive = mode === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => handleModeChange(field.key, option)}
                      disabled={disabled}
                      aria-pressed={isActive}
                      className="px-3 py-2 rounded-[var(--radius-md)] text-xs font-semibold transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                      style={{
                        background: isActive ? 'var(--color-primary)' : 'var(--color-background-alt)',
                        color: isActive ? '#fff' : 'var(--color-text-muted)',
                      }}
                    >
                      {option === 'hard' ? 'Hard' : option === 'soft' ? 'Soft' : 'Optional'}
                    </button>
                  );
                })}
              </div>

              {/* Soft-mode importance slider */}
              {mode === 'soft' && selectedValues.length > 0 && (
                <div className="pt-1">
                  <label className="field-label !mb-1.5" htmlFor={`${field.key}_weight`}>Importance: {weight} / 5</label>
                  <input
                    id={`${field.key}_weight`}
                    type="range" min={1} max={5} value={weight}
                    onChange={(e) => handleWeightChange(field.key, parseInt(e.target.value))}
                    style={{ '--val': `${((weight - 1) / 4) * 100}%` } as React.CSSProperties}
                    aria-label={`${field.label} importance, ${weight} out of 5`}
                  />
                </div>
              )}

              {selectedValues.length > 0 && (
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ background: mode === 'hard' ? 'var(--color-danger)' : mode === 'soft' ? 'var(--color-secondary)' : 'var(--color-border-solid)' }}
                    />
                    <span className="text-[var(--color-text-muted)] font-sans text-xs">
                      {mode === 'hard' ? 'Hard filter' : mode === 'soft' ? 'Soft preference' : 'Optional criterion'} — {selectedValues.length} value{selectedValues.length === 1 ? '' : 's'} selected
                    </span>
                  </div>
                  {mode === 'hard' && !field.supportsHard && (
                    <p className="text-[11px] font-medium" style={{ color: 'var(--color-danger)' }}>
                      This field can&rsquo;t be a hard constraint; it will be treated as optional.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Save */}
      <button onClick={handleSave} disabled={loading} className="btn-primary w-full py-4 text-base">
        {saved ? (
          <><CheckCircle2 className="w-5 h-5" /> Settings Saved</>
        ) : loading ? (
          'Saving…'
        ) : (
          <><Save className="w-4 h-4" /> Save Match Preferences</>
        )}
      </button>
    </div>
  );
}