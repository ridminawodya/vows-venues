"use client";
import { useState, useRef } from "react";

const PLACEHOLDER_IMAGES = [
  { id: 1, src: null, color: "#fdf4f0", label: "Ceremony" },
  { id: 2, src: null, color: "#fdf8f0", label: "Reception" },
  { id: 3, src: null, color: "#f0f4fd", label: "Portraits" },
  { id: 4, src: null, color: "#f0fdf4", label: "Details" },
  { id: 5, src: null, color: "#fdf4f0", label: "Getting Ready" },
  { id: 6, src: null, color: "#fdf0f8", label: "Venue" },
  { id: 7, src: null, color: "#f4f0fd", label: "Candids" },
  { id: 8, src: null, color: "#fdf8f0", label: "Sunset" },
];

export default function PortfolioPage() {
  const [images, setImages] = useState(PLACEHOLDER_IMAGES);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  const handleFiles = (files) => {
    const arr = Array.from(files);
    setUploading(true);
    setTimeout(() => {
      const newImgs = arr.map((f, i) => ({
        id: Date.now() + i,
        src: URL.createObjectURL(f),
        label: f.name.replace(/\.[^/.]+$/, ""),
        color: "#fdf4f0",
      }));
      setImages((prev) => [...newImgs, ...prev]);
      setUploading(false);
    }, 800);
  };

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-10">
        <div>
          <h1 className="font-serif text-4xl font-bold mb-2" style={{ color: "#2d1f1a" }}>
            Portfolio Gallery
          </h1>
          <p style={{ color: "#6b4c3b" }}>
            Showcase your best work to attract couples
          </p>
        </div>
        <button
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all hover:shadow-lg hover:-translate-y-0.5"
          style={{ background: "linear-gradient(135deg, #df5234, #c43d22)" }}
        >
          <span>☁️</span> Upload to Cloudinary
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
        onClick={() => fileRef.current?.click()}
        className="rounded-2xl border-dashed flex flex-col items-center justify-center gap-3 py-10 mb-8 cursor-pointer transition-all"
        style={{
          border: `2px dashed ${dragOver ? "#df5234" : "rgba(223, 82, 52, 0.25)"}`,
          background: dragOver ? "rgba(223, 82, 52, 0.04)" : "transparent",
        }}
      >
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
          style={{ background: "rgba(223, 82, 52, 0.08)" }}
        >
          {uploading ? "⏳" : "📸"}
        </div>
        <div className="text-center">
          <p className="font-medium text-sm" style={{ color: "#2d1f1a" }}>
            {uploading ? "Uploading…" : "Drop photos here or click to upload"}
          </p>
          <p className="text-xs mt-1" style={{ color: "#a07060" }}>
            JPG, PNG, WebP · Up to 20MB each
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="flex items-center gap-6 mb-6">
        <span
          className="text-sm font-semibold px-3 py-1 rounded-full"
          style={{ background: "rgba(223,82,52,0.1)", color: "#df5234" }}
        >
          {images.filter(i => i.src).length} uploaded
        </span>
        <span
          className="text-sm font-semibold px-3 py-1 rounded-full"
          style={{ background: "rgba(0,0,0,0.04)", color: "#6b4c3b" }}
        >
          {images.filter(i => !i.src).length} placeholders
        </span>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {images.map((img) => (
          <div
            key={img.id}
            className="portfolio-item relative rounded-2xl overflow-hidden group cursor-pointer"
            style={{
              aspectRatio: "1",
              background: img.src ? "#f0f0f0" : img.color,
              border: "1px solid rgba(223, 82, 52, 0.1)",
            }}
          >
            {img.src ? (
              <>
                <img
                  src={img.src}
                  alt={img.label}
                  className="w-full h-full object-cover"
                />
                {/* Hover overlay */}
                <div
                  className="absolute inset-0 flex items-end p-3 opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ background: "linear-gradient(to top, rgba(45,31,26,0.7), transparent)" }}
                >
                  <span className="text-white text-xs font-medium">{img.label}</span>
                </div>
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                  style={{ background: "rgba(223, 82, 52, 0.12)" }}
                >
                  🖼️
                </div>
                <span className="text-xs font-medium" style={{ color: "#c0a090" }}>
                  {img.label}
                </span>
              </div>
            )}

            {/* Delete button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setImages(images.filter((i) => i.id !== img.id));
              }}
              className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ background: "rgba(224, 29, 72, 0.9)", color: "white" }}
            >
              ✕
            </button>
          </div>
        ))}

        {/* Add more tile */}
        <button
          onClick={() => fileRef.current?.click()}
          className="portfolio-item rounded-2xl border-dashed flex flex-col items-center justify-center gap-2 cursor-pointer transition-all"
          style={{
            aspectRatio: "1",
            border: "2px dashed rgba(223, 82, 52, 0.2)",
            background: "transparent",
          }}
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
            style={{ background: "rgba(223, 82, 52, 0.08)" }}
          >
            ➕
          </div>
          <span className="text-xs font-medium" style={{ color: "#a07060" }}>Add more</span>
        </button>
      </div>
    </div>
  );
}
