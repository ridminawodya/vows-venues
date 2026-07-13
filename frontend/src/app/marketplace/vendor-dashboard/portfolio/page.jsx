"use client";

import { useEffect, useState } from "react";
import VendorSidebar from "../../VendorSidebar";

export default function Portfolio() {

  const [gallery, setGallery] = useState([]);

  // Images picked but not yet uploaded. Each item is
  // { id, preview } where preview is a base64 data URL.
  const [selectedImages, setSelectedImages] = useState([]);

  const [uploading, setUploading] = useState(false);

  // Load Images
  const fetchImages = async () => {
    try {

      const response = await fetch(
        "http://127.0.0.1:8000/api/portfolio/"
      );

      const data = await response.json();

      setGallery(data.results ?? data);

    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchImages();
  }, []);

  // Handle picking one or more PNG/JPG files. Converts each file to a
  // base64 data URL and adds it to the pending "selectedImages" list
  // so the vendor can preview (and remove) before uploading.
  const handleFilesChange = (e) => {

    const files = Array.from(e.target.files || []);

    if (files.length === 0) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/jpg"];

    const invalidFiles = files.filter(
      (file) => !allowedTypes.includes(file.type)
    );

    if (invalidFiles.length > 0) {
      alert("Only PNG or JPG images are allowed");
    }

    const validFiles = files.filter((file) =>
      allowedTypes.includes(file.type)
    );

    validFiles.forEach((file) => {

      const reader = new FileReader();

      reader.onload = () => {
        setSelectedImages((prev) => [
          ...prev,
          { id: `${Date.now()}-${Math.random()}`, preview: reader.result },
        ]);
      };

      reader.onerror = () => {
        console.error("Failed to read", file.name);
      };

      reader.readAsDataURL(file);
    });

    // Allow re-selecting the same file again later
    e.target.value = "";
  };

  const removeSelectedImage = (id) => {
    setSelectedImages((prev) => prev.filter((img) => img.id !== id));
  };

  // Add Images — uploads every pending image one by one
  const addImages = async () => {

    if (selectedImages.length === 0) {
      alert("Please choose at least one PNG or JPG image");
      return;
    }

    setUploading(true);

    try {

      for (const img of selectedImages) {

        const response = await fetch(
          "http://127.0.0.1:8000/api/portfolio/",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              agent: 1,
              image_url: img.preview,
            }),
          }
        );

        if (!response.ok) {
          console.error("Failed to upload one of the images");
        }
      }

      alert("Images Added");

      setSelectedImages([]);

      fetchImages();

    } catch (error) {
      console.error(error);
    } finally {
      setUploading(false);
    }
  };

  // Delete Image
  const deleteImage = async (id) => {

    const confirmDelete = confirm(
      "Delete this image?"
    );

    if (!confirmDelete) return;

    try {

      const response = await fetch(
        `http://127.0.0.1:8000/api/portfolio/${id}/`,
        {
          method: "DELETE",
        }
      );

      if (response.ok) {
        fetchImages();
      }

    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="flex">

      <VendorSidebar />

      <div className="w-full min-h-screen p-10 ml-72 vv-page">

        <div className="flex items-center justify-between">

          <div>

            <h1 className="text-4xl font-bold text-white">
              Portfolio Gallery
            </h1>

            <p className="mt-2 vv-text-muted">
              Showcase your best wedding work
            </p>

          </div>

        </div>

        {/* Add Image */}

        <div className="p-8 mt-8 vv-card">

          <h2 className="mb-5 text-2xl font-semibold text-white">
            Add Portfolio Image
          </h2>

          <div className="flex gap-4">

            <input
              type="file"
              accept="image/png, image/jpeg"
              multiple
              onChange={handleFilesChange}
              className="flex-1 vv-input"
            />

            <button
              onClick={addImages}
              disabled={uploading}
              className="vv-btn-gold"
            >
              {uploading ? "Uploading..." : "Add"}
            </button>

          </div>

          {/* Preview of images picked but not uploaded yet */}
          {selectedImages.length > 0 && (
            <div className="grid grid-cols-4 gap-3 mt-5 sm:grid-cols-6 md:grid-cols-8">

              {selectedImages.map((img) => (
                <div key={img.id} className="relative">

                  <img
                    src={img.preview}
                    alt="preview"
                    className="object-cover w-16 h-16 rounded-lg"
                  />

                  <button
                    type="button"
                    onClick={() => removeSelectedImage(img.id)}
                    className="absolute flex items-center justify-center w-5 h-5 text-xs text-white bg-red-600 rounded-full -top-2 -right-2"
                  >
                    ×
                  </button>

                </div>
              ))}

            </div>
          )}

        </div>

        {/* Gallery */}

        <div
          className="grid gap-8 mt-10  md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >

          {gallery.map((image) => (

            <div key={image.id} className="overflow-hidden vv-card">

              <img
                src={image.image_url}
                alt="portfolio"
                className="object-cover w-full h-64 "
              />

              <div className="p-4">

                <button
                  onClick={() =>
                    deleteImage(image.id)
                  }
                  className="w-full vv-btn-danger"
                >
                  Delete
                </button>

              </div>

            </div>

          ))}

        </div>

        {gallery.length === 0 && (

          <div className="p-16 mt-10 text-center vv-card">

            <h2 className="text-2xl text-white">
              No Images Yet
            </h2>

            <p className="mt-2 vv-text-muted">
              Upload your first portfolio image.
            </p>

          </div>

        )}

      </div>

    </div>
  );
}