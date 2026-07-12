import React, { useState, useEffect, useId } from 'react';
import { Save, AlertCircle, CheckCircle2, ShieldAlert, Sliders, Info } from 'lucide-react';

interface HardConstraintsData {
  min_age: number | null;
  max_age: number | null;
  religions: string[];
  castes: string[];
  locations: string[];
  min_height: number | null;
  max_height: number | null;
}

interface SoftConstraintsData {
  preferred_religions: string[];
  religion_weight: number;
  preferred_castes: string[];
  caste_weight: number;
  preferred_locations: string[];
  location_weight: number;
  preferred_educations: string[];
  education_weight: number;
  preferred_professions: string[];
  profession_weight: number;
  preferred_min_height: number | null;
  preferred_max_height: number | null;
  height_weight: number;
}

interface ConstraintFormProps {
  initialHard: HardConstraintsData;
  initialSoft: SoftConstraintsData;
  onSave: (hard: HardConstraintsData, soft: SoftConstraintsData) => Promise<boolean>;
}

/** A labeled comma-separated text field paired with a 1–5 importance slider. */
function PreferenceRow({
  label, value, onChange, placeholder, weight, onWeightChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  weight: number;
  onWeightChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="luxury-card p-4 space-y-4" style={{ background: 'var(--color-background-alt)' }}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="w-full sm:w-2/3">
          <label className="field-label" htmlFor={id}>{label}</label>
          <input
            id={id}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="premium-input text-sm font-semibold"
          />
        </div>
        <div className="w-full sm:w-1/4">
          <label className="field-label" htmlFor={`${id}-weight`}>Importance: {weight} / 5</label>
          <input
            id={`${id}-weight`}
            type="range"
            min="1"
            max="5"
            value={weight}
            style={{ '--val': `${((weight - 1) / 4) * 100}%` } as React.CSSProperties}
            onChange={(e) => onWeightChange(parseInt(e.target.value))}
            aria-label={`${label} importance, ${weight} out of 5`}
          />
        </div>
      </div>
    </div>
  );
}

export default function ConstraintForm({ initialHard, initialSoft, onSave }: ConstraintFormProps) {
  const [activeSubTab, setActiveSubTab] = useState<'hard' | 'soft'>('hard');
  const [hardData, setHardData] = useState<HardConstraintsData>({
    min_age: null, max_age: null, religions: [], castes: [], locations: [], min_height: null, max_height: null
  });
  const [softData, setSoftData] = useState<SoftConstraintsData>({
    preferred_religions: [], religion_weight: 3,
    preferred_castes: [], caste_weight: 3,
    preferred_locations: [], location_weight: 3,
    preferred_educations: [], education_weight: 3,
    preferred_professions: [], profession_weight: 3,
    preferred_min_height: null, preferred_max_height: null, height_weight: 3
  });

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Parse list values for textareas
  const [hardReligionsText, setHardReligionsText] = useState('');
  const [hardCastesText, setHardCastesText] = useState('');
  const [hardLocationsText, setHardLocationsText] = useState('');

  const [softReligionsText, setSoftReligionsText] = useState('');
  const [softCastesText, setSoftCastesText] = useState('');
  const [softLocationsText, setSoftLocationsText] = useState('');
  const [softEducationsText, setSoftEducationsText] = useState('');
  const [softProfessionsText, setSoftProfessionsText] = useState('');

  useEffect(() => {
    if (initialHard) {
      setHardData(initialHard);
      setHardReligionsText(initialHard.religions?.join(', ') || '');
      setHardCastesText(initialHard.castes?.join(', ') || '');
      setHardLocationsText(initialHard.locations?.join(', ') || '');
    }
    if (initialSoft) {
      setSoftData(initialSoft);
      setSoftReligionsText(initialSoft.preferred_religions?.join(', ') || '');
      setSoftCastesText(initialSoft.preferred_castes?.join(', ') || '');
      setSoftLocationsText(initialSoft.preferred_locations?.join(', ') || '');
      setSoftEducationsText(initialSoft.preferred_educations?.join(', ') || '');
      setSoftProfessionsText(initialSoft.preferred_professions?.join(', ') || '');
    }
  }, [initialHard, initialSoft]);

  const handleHardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setHardData((prev) => ({ ...prev, [name]: value === '' ? null : parseInt(value) || 0 }));
  };

  const handleSoftChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSoftData((prev) => ({ ...prev, [name]: value === '' ? null : parseInt(value) || 0 }));
  };

  const handleWeightChange = (name: keyof SoftConstraintsData, val: number) => {
    setSoftData((prev) => ({ ...prev, [name]: val }));
  };

  const processCommaString = (str: string): string[] =>
    str.split(',').map((item) => item.trim()).filter((item) => item.length > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);

    const finalHard: HardConstraintsData = {
      ...hardData,
      religions: processCommaString(hardReligionsText),
      castes: processCommaString(hardCastesText),
      locations: processCommaString(hardLocationsText),
    };

    const finalSoft: SoftConstraintsData = {
      ...softData,
      preferred_religions: processCommaString(softReligionsText),
      preferred_castes: processCommaString(softCastesText),
      preferred_locations: processCommaString(softLocationsText),
      preferred_educations: processCommaString(softEducationsText),
      preferred_professions: processCommaString(softProfessionsText),
    };

    const success = await onSave(finalHard, finalSoft);
    setLoading(false);
    setStatusMsg(
      success
        ? { type: 'success', text: 'Constraints saved successfully.' }
        : { type: 'error', text: 'Failed to save constraints. Please try again.' }
    );
    setTimeout(() => setStatusMsg(null), 4000);
  };

  // Alert Indicators Logic
  const getAlerts = () => {
    const alerts: { field: string; type: 'warning' | 'info'; text: string }[] = [];

    if (hardData.min_age && hardData.max_age && (hardData.max_age - hardData.min_age < 3)) {
      alerts.push({ field: 'Hard Age', type: 'warning', text: 'Age window is less than 3 years. This will heavily restrict matching profiles.' });
    }
    if (processCommaString(hardLocationsText).length === 1) {
      alerts.push({ field: 'Hard Location', type: 'info', text: 'Only matching seekers from exactly one location. Setting multiple cities is recommended.' });
    }
    if (hardData.min_height && hardData.max_height && (hardData.max_height - hardData.min_height < 5)) {
      alerts.push({ field: 'Hard Height', type: 'warning', text: 'Height range is extremely narrow. Seekers outside this exact window will be filtered out.' });
    }
    if (softData.religion_weight >= 4 && processCommaString(softReligionsText).length === 0) {
      alerts.push({ field: 'Soft Religion', type: 'warning', text: 'Religion preference has high weight, but no preferred religions are specified.' });
    }
    if (softData.location_weight >= 4 && processCommaString(softLocationsText).length === 0) {
      alerts.push({ field: 'Soft Location', type: 'warning', text: 'Location preference has high weight, but no preferred locations are specified.' });
    }
    if (softData.education_weight >= 4 && processCommaString(softEducationsText).length === 0) {
      alerts.push({ field: 'Soft Education', type: 'warning', text: 'Education preference has high weight, but no preferred qualifications are specified.' });
    }
    return alerts;
  };

  const activeAlerts = getAlerts();

  return (
    <form onSubmit={handleSubmit} className="glass-card p-6 md:p-8 space-y-6">

      {/* Sub Tabs Header */}
      <div className="flex border-b border-[var(--color-border-solid)] -mx-1" role="tablist" aria-label="Constraint type">
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'hard'}
          onClick={() => setActiveSubTab('hard')}
          className="px-5 py-3 font-semibold text-sm border-b-2 transition-all cursor-pointer"
          style={{
            borderColor: activeSubTab === 'hard' ? 'var(--color-primary)' : 'transparent',
            color: activeSubTab === 'hard' ? 'var(--color-primary)' : 'var(--color-text-muted)',
          }}
        >
          <span className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
            Hard Constraints
            <span className="hidden sm:inline opacity-70">(Strict Filters)</span>
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'soft'}
          onClick={() => setActiveSubTab('soft')}
          className="px-5 py-3 font-semibold text-sm border-b-2 transition-all cursor-pointer"
          style={{
            borderColor: activeSubTab === 'soft' ? 'var(--color-primary)' : 'transparent',
            color: activeSubTab === 'soft' ? 'var(--color-primary)' : 'var(--color-text-muted)',
          }}
        >
          <span className="flex items-center gap-2">
            <Sliders className="w-4 h-4" style={{ color: 'var(--color-primary)' }} />
            Soft Preferences
            <span className="hidden sm:inline opacity-70">&amp; Weights</span>
          </span>
        </button>
      </div>

      {/* Status message */}
      <div aria-live="polite">
        {statusMsg && (
          <div className={`toast ${statusMsg.type === 'success' ? 'toast-success' : 'toast-error'}`} role="status">
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--color-success)' }} />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" style={{ color: 'var(--color-danger)' }} />
            )}
            <span className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>{statusMsg.text}</span>
          </div>
        )}
      </div>

      {/* Alerts Indicator Panel */}
      {activeAlerts.length > 0 && (
        <div className="rounded-[var(--radius-md)] p-4 space-y-2" style={{ background: 'var(--color-warning-bg)', border: '1px solid var(--color-border-gold)' }}>
          <div className="flex items-center gap-2 font-bold text-sm" style={{ color: 'var(--color-secondary-dark)' }}>
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>Configuration warnings ({activeAlerts.length})</span>
          </div>
          <ul className="text-xs space-y-1 ml-1.5 font-medium" style={{ color: 'var(--color-text)' }}>
            {activeAlerts.map((alert, idx) => (
              <li key={idx} className="flex gap-1.5">
                <span aria-hidden="true">•</span>
                <span><span className="font-bold text-[var(--color-primary)]">{alert.field}</span>: {alert.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* HARD CONSTRAINTS TAB */}
      {activeSubTab === 'hard' && (
        <div className="space-y-6" role="tabpanel">
          <p className="text-xs font-medium p-3.5 rounded-[var(--radius-sm)] leading-relaxed flex items-start gap-2"
            style={{ background: 'var(--color-background-alt)', border: '1px solid var(--color-border-solid)', color: 'var(--color-text-muted)' }}>
            <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--color-primary)' }} />
            <span><span className="font-bold text-[var(--color-primary)]">Hard Constraints</span> are strict, non-negotiable filters. Seekers who fail any of these conditions will be completely hidden from your compatible match recommendations.</span>
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Age Range */}
            <div>
              <label className="field-label" htmlFor="min_age">Preferred Age Range</label>
              <div className="flex items-center gap-3">
                <input id="min_age" type="number" name="min_age" value={hardData.min_age === null ? '' : hardData.min_age}
                  onChange={handleHardChange} placeholder="Min age" className="premium-input text-sm font-semibold" />
                <span className="text-[var(--color-text-muted)] text-sm">to</span>
                <input type="number" name="max_age" aria-label="Maximum age" value={hardData.max_age === null ? '' : hardData.max_age}
                  onChange={handleHardChange} placeholder="Max age" className="premium-input text-sm font-semibold" />
              </div>
            </div>

            {/* Height Range */}
            <div>
              <label className="field-label" htmlFor="min_height">Preferred Height Range (cm)</label>
              <div className="flex items-center gap-3">
                <input id="min_height" type="number" name="min_height" value={hardData.min_height === null ? '' : hardData.min_height}
                  onChange={handleHardChange} placeholder="Min cm" className="premium-input text-sm font-semibold" />
                <span className="text-[var(--color-text-muted)] text-sm">to</span>
                <input type="number" name="max_height" aria-label="Maximum height in centimeters" value={hardData.max_height === null ? '' : hardData.max_height}
                  onChange={handleHardChange} placeholder="Max cm" className="premium-input text-sm font-semibold" />
              </div>
            </div>

            {/* Religions */}
            <div className="md:col-span-2">
              <label className="field-label" htmlFor="hard_religions">Strict Religion Filters</label>
              <input id="hard_religions" type="text" value={hardReligionsText} onChange={(e) => setHardReligionsText(e.target.value)}
                placeholder="e.g. Hindu, Buddhist (leave empty to allow all)" className="premium-input text-sm font-semibold" />
              <p className="field-hint">Comma separated. Leave empty to allow every religion.</p>
            </div>

            {/* Castes */}
            <div className="md:col-span-2">
              <label className="field-label" htmlFor="hard_castes">Strict Caste Filters</label>
              <input id="hard_castes" type="text" value={hardCastesText} onChange={(e) => setHardCastesText(e.target.value)}
                placeholder="e.g. Govigama, Vellalar (leave empty to allow all)" className="premium-input text-sm font-semibold" />
              <p className="field-hint">Comma separated. Leave empty to allow every caste.</p>
            </div>

            {/* Locations */}
            <div className="md:col-span-2">
              <label className="field-label" htmlFor="hard_locations">Strict Location Filters</label>
              <input id="hard_locations" type="text" value={hardLocationsText} onChange={(e) => setHardLocationsText(e.target.value)}
                placeholder="e.g. Colombo, Kandy, Galle (leave empty to allow all)" className="premium-input text-sm font-semibold" />
              <p className="field-hint">Comma separated. Leave empty to allow every location.</p>
            </div>
          </div>
        </div>
      )}

      {/* SOFT CONSTRAINTS TAB */}
      {activeSubTab === 'soft' && (
        <div className="space-y-6" role="tabpanel">
          <p className="text-xs font-medium p-3.5 rounded-[var(--radius-sm)] leading-relaxed flex items-start gap-2"
            style={{ background: 'var(--color-background-alt)', border: '1px solid var(--color-border-solid)', color: 'var(--color-text-muted)' }}>
            <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--color-primary)' }} />
            <span><span className="font-bold text-[var(--color-primary)]">Soft Preferences</span> are scored out of 100%. Set your preferred values and an importance weight from 1 (low) to 5 (critical) to calculate matching scores.</span>
          </p>

          <div className="space-y-4">
            <PreferenceRow
              label="Preferred Religions"
              value={softReligionsText}
              onChange={setSoftReligionsText}
              placeholder="e.g. Hindu, Buddhist"
              weight={softData.religion_weight}
              onWeightChange={(v) => handleWeightChange('religion_weight', v)}
            />
            <PreferenceRow
              label="Preferred Locations"
              value={softLocationsText}
              onChange={setSoftLocationsText}
              placeholder="e.g. Colombo, Kandy"
              weight={softData.location_weight}
              onWeightChange={(v) => handleWeightChange('location_weight', v)}
            />
            <PreferenceRow
              label="Preferred Castes"
              value={softCastesText}
              onChange={setSoftCastesText}
              placeholder="e.g. Govigama, Karava"
              weight={softData.caste_weight}
              onWeightChange={(v) => handleWeightChange('caste_weight', v)}
            />
            <PreferenceRow
              label="Preferred Educations"
              value={softEducationsText}
              onChange={setSoftEducationsText}
              placeholder="e.g. Bachelor's, Master's, PhD"
              weight={softData.education_weight}
              onWeightChange={(v) => handleWeightChange('education_weight', v)}
            />
            <PreferenceRow
              label="Preferred Professions"
              value={softProfessionsText}
              onChange={setSoftProfessionsText}
              placeholder="e.g. Software Engineer, Doctor"
              weight={softData.profession_weight}
              onWeightChange={(v) => handleWeightChange('profession_weight', v)}
            />

            {/* Height Preferences (numeric, kept separate from PreferenceRow) */}
            <div className="luxury-card p-4 space-y-4" style={{ background: 'var(--color-background-alt)' }}>
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="w-full lg:w-2/3 flex items-center gap-3">
                  <div className="flex-1">
                    <label className="field-label" htmlFor="preferred_min_height">Pref. Min Height (cm)</label>
                    <input id="preferred_min_height" type="number" name="preferred_min_height"
                      value={softData.preferred_min_height === null ? '' : softData.preferred_min_height}
                      onChange={handleSoftChange} placeholder="Min cm" className="premium-input text-sm font-semibold" />
                  </div>
                  <span className="text-[var(--color-text-muted)] text-sm pt-6">to</span>
                  <div className="flex-1">
                    <label className="field-label" htmlFor="preferred_max_height">Pref. Max Height (cm)</label>
                    <input id="preferred_max_height" type="number" name="preferred_max_height"
                      value={softData.preferred_max_height === null ? '' : softData.preferred_max_height}
                      onChange={handleSoftChange} placeholder="Max cm" className="premium-input text-sm font-semibold" />
                  </div>
                </div>
                <div className="w-full lg:w-1/4">
                  <label className="field-label" htmlFor="height_weight">Importance: {softData.height_weight} / 5</label>
                  <input
                    id="height_weight"
                    type="range" min="1" max="5"
                    value={softData.height_weight}
                    style={{ '--val': `${((softData.height_weight - 1) / 4) * 100}%` } as React.CSSProperties}
                    onChange={(e) => handleWeightChange('height_weight', parseInt(e.target.value))}
                    aria-label={`Height preference importance, ${softData.height_weight} out of 5`}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submit */}
      <div className="flex justify-end pt-4 border-t border-[var(--color-border-solid)]">
        <button type="submit" disabled={loading} className="btn-primary">
          <Save className="w-4 h-4" />
          {loading ? 'Saving…' : 'Save Constraints & Preferences'}
        </button>
      </div>
    </form>
  );
}