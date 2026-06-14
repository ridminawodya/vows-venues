import Link from "next/link";

export default function CategoryCard({ category }) {
  return (
    <Link href={`/vendors/${category.name.toLowerCase()}`}>
      <div
        className="
        bg-white/90
        backdrop-blur-md
        rounded-[30px]
        p-8
        shadow-lg
        border
        border-[#F3E7D3]
        hover:shadow-2xl
        hover:-translate-y-3
        transition-all
        duration-300
        cursor-pointer
        group
        "
      >
        {/* Icon Circle */}

        <div
          className="
          w-20
          h-20
          mx-auto
          rounded-full
          bg-gradient-to-br
          from-[#C5A059]
          to-[#E6C98A]
          flex
          items-center
          justify-center
          text-4xl
          shadow-md
          group-hover:scale-110
          transition
          "
        >
          {category.icon}
        </div>

        {/* Category Name */}

        <h3
          className="
          text-2xl
          font-bold
          text-center
          text-[#800020]
          mt-6
          "
        >
          {category.name}
        </h3>

        {/* Description */}

        <p
          className="
          text-gray-600
          text-center
          mt-3
          text-sm
          leading-6
          "
        >
          Professional {category.name.toLowerCase()} services
          for your perfect wedding celebration.
        </p>

        {/* Explore Button */}

        <div className="flex justify-center mt-6">
          <button
            className="
            bg-[#800020]
            text-white
            px-5
            py-2
            rounded-full
            text-sm
            font-medium
            hover:bg-[#5E0017]
            transition
            "
          >
            Explore →
          </button>
        </div>
      </div>
    </Link>
  );
}