"use client";

import { useState } from "react";
import VendorSidebar from "@/components/VendorSidebar";

export default function Portfolio() {

  const [imageUrl, setImageUrl] = useState("");

  const [gallery, setGallery] = useState([
    {
      id: 1,
      url: "https://images.unsplash.com/photo-1511285560929-80b456fea0bc"
    },
    {
      id: 2,
      url: "https://images.unsplash.com/photo-1522673607200-164d1b6ce486"
    }
  ]);

  const addImage = () => {

    if (!imageUrl) {
      alert("Please enter image URL");
      return;
    }

    const newImage = {
      id: Date.now(),
      url: imageUrl,
    };

    setGallery([...gallery, newImage]);
    setImageUrl("");
  };

  const deleteImage = (id) => {
    setGallery(
      gallery.filter((image) => image.id !== id)
    );
  };

  return (
    <div className="flex">

      <VendorSidebar />

      <div
        className="
        ml-72
        p-10
        min-h-screen
        w-full
        bg-gradient-to-br
        from-[#FFF9F5]
        via-[#FDF7EE]
        to-[#F8ECE8]
        "
      >

        {/* Header */}

        <div className="flex justify-between items-center">

          <div>

            <h1
              className="
              text-4xl
              font-bold
              text-[#800020]
              "
            >
              Portfolio Gallery
            </h1>

            <p className="text-gray-500 mt-2">
              Showcase your best wedding work
            </p>

          </div>

        </div>

        {/* Upload Section */}

        <div
          className="
          bg-white
          rounded-3xl
          shadow-xl
          p-8
          mt-8
          "
        >

          <h2
            className="
            text-2xl
            font-semibold
            text-[#800020]
            mb-5
            "
          >
            Add Portfolio Image
          </h2>

          <div className="flex gap-4">

            <input
              type="text"
              placeholder="Paste Image URL"
              value={imageUrl}
              onChange={(e) =>
                setImageUrl(e.target.value)
              }
              className="
              flex-1
              border
              p-3
              rounded-xl
              "
            />

            <button
              onClick={addImage}
              className="
              bg-[#800020]
              text-white
              px-8
              rounded-xl
              hover:bg-[#5E0017]
              "
            >
              Add
            </button>

          </div>

        </div>

        {/* Gallery */}

        <div
          className="
          grid
          md:grid-cols-2
          lg:grid-cols-3
          xl:grid-cols-4
          gap-8
          mt-10
          "
        >

          {gallery.map((image) => (

            <div
              key={image.id}
              className="
              bg-white
              rounded-3xl
              overflow-hidden
              shadow-xl
              hover:shadow-2xl
              transition
              "
            >

              <img
                src={image.url}
                alt="portfolio"
                className="
                w-full
                h-64
                object-cover
                "
              />

              <div className="p-4">

                <button
                  onClick={() =>
                    deleteImage(image.id)
                  }
                  className="
                  w-full
                  bg-red-500
                  text-white
                  py-2
                  rounded-xl
                  hover:bg-red-600
                  "
                >
                  Delete
                </button>

              </div>

            </div>

          ))}

        </div>

        {/* Empty State */}

        {gallery.length === 0 && (

          <div
            className="
            bg-white
            rounded-3xl
            p-16
            text-center
            mt-10
            shadow-lg
            "
          >

            <h2 className="text-2xl text-[#800020]">
              No Images Yet
            </h2>

            <p className="text-gray-500 mt-2">
              Upload your first portfolio image.
            </p>

          </div>

        )}

      </div>

    </div>
  );
}