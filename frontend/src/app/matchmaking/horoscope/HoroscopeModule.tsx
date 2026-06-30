import React, { useState, useEffect, useId } from 'react';
import { Save, AlertCircle, CheckCircle2, FileUp, Sparkles, ToggleLeft, ToggleRight, X } from 'lucide-react';

const NAKSHATRAS = [
  "Aswini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Poorva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshta",
  "Moola", "Poorvashadha", "Uttarashadha", "Shravana", "Dhanishta", "Shatabhisha",
  "Poorva Bhadrapada", "Uttara Bhadrapada", "Revati"
];

const RASIS = [
  "Mesha", "Vrishabha", "Mithuna", "Kataka", "Simha", "Kanya",
  "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"
];

interface HoroscopeData {
  rasi: string;
  nakshatra: string;
  lagnam: string;
  kuja_dosha: string;
  is_enabled: boolean;
  horoscope_chart_data?: any;
}

interface HoroscopeModuleProps {
  initialData: HoroscopeData;
  onSave: (data: HoroscopeData) => Promise<boolean>;
}

export default function HoroscopeModule({ initialData, onSave }: HoroscopeModuleProps) {
  const [formData, setFormData] = useState<HoroscopeData>({
    rasi: '', nakshatra: '', lagnam: '', kuja_dosha: 'No', is_enabled: true
  });
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [chartUploaded, setChartUploaded] = useState(false);
  const [uploading, setUploading] = useState(false);
  const toggleId = useId();

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
      setChartUploaded(!!initialData.horoscope_chart_data);
    }
  }, [initialData]);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value, type } = e.target;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setFormData((prev) => ({ ...prev, [name]: val }));
  };

  const handleToggle = () => {
    setFormData((prev) => ({ ...prev, is_enabled: !prev.is_enabled }));
  };

  // Placeholder upload flow — wire this to real file storage when the backend endpoint is ready.
  const handleFakeUpload = () => {
    setUploading(true);
    setTimeout(() => {
      setUploading(false);
      setChartUploaded(true);
      setFormData((prev) => ({
        ...prev,
        horoscope_chart_data: { filename: 'chart_scanned_vows_venues.pdf', uploaded_at: new Date().toISOString() }
      }));
    }, 1400);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);

    const success = await onSave(formData);
    setLoading(false);
    setStatusMsg(
      success
        ? { type: 'success', text: 'Horoscope details saved successfully.' }
        : { type: 'error', text: 'Failed to save horoscope details. Please try again.' }
    );
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const chartReady = formData.nakshatra && formData.rasi;

  return (
    <form onSubmit={handleSubmit} className="premium-card p-6 md:p-8 space-y-6" style={{ background: 'var(--color-surface)' }}>

      {/* Header */}
      <div className="border-b border-[var(--color-border-solid)] pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[var(--color-primary)] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--color-secondary-dark)]" />
            Porondam Horoscope Details
          </h2>
          <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-md">
            Provide astrological birth parameters for traditional marriage compatibility calculations.
          </p>
        </div>

        {/* Toggle Module */}
        <button
          type="button"
          onClick={handleToggle}
          aria-pressed={formData.is_enabled}
          id={toggleId}
          className="flex items-center gap-2.5 border border-[var(--color-border-solid)] px-4 py-2.5 rounded-[var(--radius-sm)] cursor-pointer hover:border-[var(--color-border-gold)] transition-all"
          style={{ background: 'var(--color-background-alt)' }}
        >
          {formData.is_enabled ? (
            <ToggleRight className="w-8 h-8 text-[var(--color-primary)] shrink-0" />
          ) : (
            <ToggleLeft className="w-8 h-8 text-[var(--color-text-light)] shrink-0" />
          )}
          <div className="text-left">
            <p className="text-xs font-bold text-[var(--color-primary)]">Porondam Matching</p>
            <p className="text-[10px] text-[var(--color-text-muted)] font-semibold">
              {formData.is_enabled ? 'Active — 40% of match weight' : 'Disabled — 0% weight'}
            </p>
          </div>
        </button>
      </div>

      {/* Status message — accessible live region */}
      <div aria-live="polite">
        {statusMsg && (
          <div
            className={`toast ${statusMsg.type === 'success' ? 'toast-success' : 'toast-error'}`}
            role="status"
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--color-success)' }} />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" style={{ color: 'var(--color-danger)' }} />
            )}
            <span className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>{statusMsg.text}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Dropdowns */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Nakshatra (Star) */}
            <div>
              <label className="field-label" htmlFor="nakshatra">Birth Star (Nakshatra)</label>
              <select
                id="nakshatra"
                name="nakshatra"
                value={formData.nakshatra}
                onChange={handleChange}
                className="premium-select text-sm font-semibold"
                required
              >
                <option value="">Select Nakshatra</option>
                {NAKSHATRAS.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>

            {/* Rasi (Zodiac) */}
            <div>
              <label className="field-label" htmlFor="rasi">Moon Sign (Rasi)</label>
              <select
                id="rasi"
                name="rasi"
                value={formData.rasi}
                onChange={handleChange}
                className="premium-select text-sm font-semibold"
                required
              >
                <option value="">Select Rasi</option>
                {RASIS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            {/* Lagnam (Ascendant) */}
            <div>
              <label className="field-label" htmlFor="lagnam">Ascendant (Lagnam)</label>
              <select
                id="lagnam"
                name="lagnam"
                value={formData.lagnam}
                onChange={handleChange}
                className="premium-select text-sm font-semibold"
                required
              >
                <option value="">Select Lagnam</option>
                {RASIS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            {/* Kuja Dosha */}
            <div>
              <label className="field-label" htmlFor="kuja_dosha">Kuja Dosha (Mars Affliction)</label>
              <select
                id="kuja_dosha"
                name="kuja_dosha"
                value={formData.kuja_dosha}
                onChange={handleChange}
                className="premium-select text-sm font-semibold"
              >
                <option value="No">No (None)</option>
                <option value="Yes">Yes (Sevvai Dosham)</option>
                <option value="Maybe">Maybe (Mild / Neutralized)</option>
              </select>
            </div>
          </div>

          {/* Scanned Chart Upload Module */}
          <div className="luxury-card p-5 sm:p-6 space-y-4" style={{ background: 'var(--color-background-alt)' }}>
            <h3 className="text-sm font-bold text-[var(--color-primary)]">Scanned Horoscope Chart Upload</h3>
            <p className="text-xs text-[var(--color-text-muted)] leading-relaxed">
              Upload a scanned image or PDF of your astrological chart. Astrologers will use this to verify the calculations during final verification.
            </p>
            {chartUploaded ? (
              <div className="flex items-center justify-between p-4 rounded-[var(--radius-sm)]"
                style={{ background: 'var(--color-surface)', border: '1px solid var(--color-success)' }}>
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--color-success)' }} />
                  <div>
                    <p className="text-xs font-bold text-[var(--color-primary)]">
                      {formData.horoscope_chart_data?.filename || 'horoscope_chart.pdf'}
                    </p>
                    <p className="text-[10px] text-[var(--color-text-muted)] font-medium">Uploaded and attached successfully</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setChartUploaded(false); setFormData(p => ({ ...p, horoscope_chart_data: undefined })); }}
                  className="text-xs font-bold text-[var(--color-danger)] hover:underline flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleFakeUpload}
                disabled={uploading}
                className="w-full flex flex-col items-center justify-center border-2 border-dashed p-6 rounded-[var(--radius-sm)] transition-all cursor-pointer disabled:cursor-wait"
                style={{ borderColor: 'var(--color-border-gold)', background: 'var(--color-surface)' }}
              >
                {uploading ? (
                  <div className="w-7 h-7 rounded-full spinner mb-2" role="status" aria-label="Uploading" />
                ) : (
                  <FileUp className="w-8 h-8 mb-2" style={{ color: 'var(--color-primary)', opacity: 0.7 }} />
                )}
                <span className="text-xs font-bold text-[var(--color-primary)]">
                  {uploading ? 'Processing scan…' : 'Upload scanned chart (PDF / JPG)'}
                </span>
                <span className="text-[10px] text-[var(--color-text-muted)] mt-1">Maximum file size: 5MB</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Visual Horoscope Chart */}
        <div className="luxury-card flex flex-col items-center justify-center p-6" style={{ background: 'var(--color-background-alt)' }}>
          <span className="field-label !mb-4">Vedic Kundli Preview</span>
          {chartReady ? (
            <div
              className="relative w-48 h-48 rounded-[var(--radius-md)] p-1 grid grid-cols-3 grid-rows-3 overflow-hidden text-center text-[10px] fade-in"
              style={{ background: 'var(--color-surface)', border: '2px solid var(--color-primary)', boxShadow: 'var(--shadow-sm)' }}
            >
              <div aria-hidden="true" className="absolute inset-0 pointer-events-none" style={{ border: '1px solid var(--color-border)' }}>
                <svg className="w-full h-full" viewBox="0 0 100 100" fill="none" style={{ color: 'var(--color-primary)', opacity: 0.35 }}>
                  <line x1="0" y1="0" x2="100" y2="100" stroke="currentColor" />
                  <line x1="100" y1="0" x2="0" y2="100" stroke="currentColor" />
                  <polygon points="50,0 100,50 50,100 0,50" stroke="currentColor" />
                </svg>
              </div>
              <div className="flex items-center justify-center font-bold" style={{ color: 'var(--color-primary)', opacity: 0.7 }}>12</div>
              <div className="flex items-center justify-center font-bold text-[var(--color-primary)]">
                {formData.lagnam || 'Lagna'}
              </div>
              <div className="flex items-center justify-center font-bold" style={{ color: 'var(--color-primary)', opacity: 0.7 }}>2</div>

              <div className="flex items-center justify-center font-bold" style={{ color: 'var(--color-primary)', opacity: 0.7 }}>11</div>
              <div className="flex flex-col items-center justify-center font-bold text-[var(--color-secondary-dark)]">
                <span>{formData.rasi.substring(0, 4)}</span>
                <span className="text-[7px] text-[var(--color-primary)]">{formData.nakshatra.substring(0, 5)}</span>
              </div>
              <div className="flex items-center justify-center font-bold" style={{ color: 'var(--color-primary)', opacity: 0.7 }}>3</div>

              <div className="flex items-center justify-center font-bold" style={{ color: 'var(--color-primary)', opacity: 0.7 }}>10</div>
              <div className="flex items-center justify-center font-bold" style={{ color: 'var(--color-primary)', opacity: 0.7 }}>9</div>
              <div className="flex items-center justify-center font-bold" style={{ color: 'var(--color-primary)', opacity: 0.7 }}>4</div>
            </div>
          ) : (
            <div
              className="w-48 h-48 border-2 border-dashed flex flex-col items-center justify-center rounded-[var(--radius-md)] p-4 text-center text-xs"
              style={{ borderColor: 'var(--color-border-solid)', color: 'var(--color-text-muted)' }}
            >
              Select your Nakshatra and Rasi to generate your astrological chart preview.
            </div>
          )}

          <div className="mt-4">
            <span className={`badge ${formData.is_enabled ? 'badge-gold' : 'badge-neutral'}`}>
              {formData.is_enabled ? 'Porondam Matching Enabled' : 'Porondam Matching Suspended'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-4 border-t border-[var(--color-border-solid)]">
        <button type="submit" disabled={loading} className="btn-primary">
          <Save className="w-4 h-4" />
          {loading ? 'Saving…' : 'Save Horoscope Settings'}
        </button>
      </div>
    </form>
  );
}