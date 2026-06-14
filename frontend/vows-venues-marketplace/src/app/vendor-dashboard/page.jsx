import VendorSidebar from "@/components/VendorSidebar";

export default function Dashboard() {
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

        <div className="mb-10">

          <h1
            className="
            text-5xl
            font-bold
            text-[#800020]
            "
          >
            Dashboard Overview
          </h1>

          <p className="text-gray-600 mt-2">
            Welcome back to your vendor portal.
          </p>

        </div>

        {/* Statistics Cards */}

        <div
          className="
          grid
          md:grid-cols-2
          xl:grid-cols-3
          gap-8
          "
        >

          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">
              Total Bookings
            </h3>

            <p
              className="
              text-5xl
              font-bold
              text-[#800020]
              mt-3
              "
            >
              24
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">
              Pending Requests
            </h3>

            <p
              className="
              text-5xl
              font-bold
              text-[#C5A059]
              mt-3
              "
            >
              7
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">
              Total Revenue
            </h3>

            <p
              className="
              text-4xl
              font-bold
              text-[#800020]
              mt-3
              "
            >
              LKR 425K
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">
              Portfolio Images
            </h3>

            <p
              className="
              text-5xl
              font-bold
              text-[#C5A059]
              mt-3
              "
            >
              18
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">
              Average Rating
            </h3>

            <p
              className="
              text-5xl
              font-bold
              text-[#800020]
              mt-3
              "
            >
              4.9★
            </p>
          </div>

          <div className="bg-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-gray-500">
              Active Packages
            </h3>

            <p
              className="
              text-5xl
              font-bold
              text-[#C5A059]
              mt-3
              "
            >
              5
            </p>
          </div>

        </div>

        {/* Quick Actions */}

        <div className="mt-12">

          <h2
            className="
            text-3xl
            font-bold
            text-[#800020]
            mb-6
            "
          >
            Quick Actions
          </h2>

          <div className="flex flex-wrap gap-4">

            <button className="bg-[#800020] text-white px-6 py-3 rounded-full">
              Add Package
            </button>

            <button className="bg-[#C5A059] text-white px-6 py-3 rounded-full">
              Upload Portfolio
            </button>

            <button className="bg-[#800020] text-white px-6 py-3 rounded-full">
              Manage Availability
            </button>

          </div>

        </div>

        {/* Recent Reviews */}

        <div className="mt-12">

          <h2
            className="
            text-3xl
            font-bold
            text-[#800020]
            mb-6
            "
          >
            Recent Reviews
          </h2>

          <div className="space-y-5">

            <div className="bg-white p-6 rounded-3xl shadow-lg">
              <p className="font-semibold">
                Nimal & Tharushi
              </p>

              <p className="text-[#C5A059]">
                ⭐⭐⭐⭐⭐
              </p>

              <p className="mt-2 text-gray-600">
                Amazing service and beautiful photos.
              </p>
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-lg">
              <p className="font-semibold">
                Kasun & Dinithi
              </p>

              <p className="text-[#C5A059]">
                ⭐⭐⭐⭐
              </p>

              <p className="mt-2 text-gray-600">
                Great communication and quality work.
              </p>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}