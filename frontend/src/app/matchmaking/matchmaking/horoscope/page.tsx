"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star, Upload, FileText, ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";

export default function HoroscopeEngineStep() {
  const router = useRouter();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [fileName, setFileName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError("File must be under 5MB.");
      return;
    }
    const validTypes = ["application/pdf", "image/jpeg", "image/png"];
    if (!validTypes.includes(file.type)) {
      setError("Only PDF or image files (JPG/PNG) are allowed.");
      return;
    }

    setError("");
    setFileName(file.name);
    setUploading(true);
    try {
      await api.updateHoroscope({ file, matching_enabled: true });
      setEnabled(true);
    } catch (err: any) {
      setError(err.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function skip() {
    await api.updateHoroscope({ matching_enabled: false });
    setEnabled(false);
  }

  function continueNext() {
    router.push("/matchmaking/results");
  }

  return (
    <div className="max-w-xl mx-auto">
      <button
        onClick={() => router.push("/")}
        className="flex items-center gap-1 text-sm text-stone-400 hover:text-stone-600 mb-6"
      >
        <ArrowLeft size={14} /> Back
      </button>

      <div className="flex items-center gap-2 mb-1">
        <Star size={18} className="text-brand-700" />
        <h1 className="font-serif text-2xl">Horoscope Algorithm Engine</h1>
      </div>
      <p className="text-stone-500 mb-8">
        Optional. Traditional Porondam compatibility, kept separate from your core match score — used only if you opt in.
      </p>

      <label className="border-2 border-dashed border-stone-300 rounded-xl flex flex-col items-center justify-center py-12 cursor-pointer hover:border-brand-500 transition-colors mb-3">
        <Upload className="text-brand-700 mb-3" size={28} />
        <span className="font-medium mb-1">Upload Horoscope</span>
        <span className="text-xs text-stone-400 mb-3">PDF or Image (Max 5MB)</span>
        <span className="bg-gradient-to-r from-brand-700 to-brand-500 text-white text-sm px-4 py-2 rounded-lg">
          {uploading ? "Uploading…" : "Choose File"}
        </span>
        <input type="file" accept=".pdf,image/jpeg,image/png" className="hidden" onChange={handleFile} />
      </label>

      {fileName && !error && (
        <div className="flex items-center gap-2 text-sm text-emerald-600 mb-2">
          <FileText size={14} />
          <span>{fileName} uploaded — horoscope matching enabled</span>
        </div>
      )}
      {error && <p className="text-sm text-rose-600 mb-2">{error}</p>}

      <div className="flex items-center justify-between mt-8">
        <button onClick={skip} className="text-sm text-stone-500 hover:text-stone-700">
          Skip — match without astrology
        </button>
        <button
          onClick={continueNext}
          disabled={enabled === null && fileName === ""}
          className="bg-gradient-to-r from-brand-700 to-brand-500 text-white px-6 py-2.5 rounded-lg font-medium disabled:opacity-40"
        >
          Continue
        </button>
      </div>
    </div>
  );
}