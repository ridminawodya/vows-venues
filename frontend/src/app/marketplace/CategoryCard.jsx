import Link from "next/link";

export default function CategoryCard({ category }) {
  return (
    <Link href="/marketplace/vendor-dashboard">
      <div
        className="
        vv-card
        p-8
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
          flex
          items-center
          justify-center
          text-4xl
          shadow-md
          group-hover:scale-110
          transition
          "
          style={{
            background:
              "linear-gradient(135deg, var(--purple-light) 0%, var(--gold) 100%)",
          }}
        >
          {category.icon}
        </div>

        {/* Category Name */}
        <h3 className="text-2xl font-bold text-center text-white mt-6">
          {category.name}
        </h3>

        {/* Description */}
        <p className="vv-text-muted text-center mt-3 text-sm leading-6">
          Professional {category.name.toLowerCase()} services for your
          perfect wedding celebration.
        </p>

        {/* Explore Button */}
        <div className="flex justify-center mt-6">
          <button className="vv-btn-gold text-sm !py-2 !px-5">
            Explore →
          </button>
        </div>
      </div>
    </Link>
  );
}
