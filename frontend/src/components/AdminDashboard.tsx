'use client';

import {
  Users,
  CheckCircle,
  Store,
  BarChart3,
  UserCheck,
  Clock,
  FileText
} from 'lucide-react';

import { ViewType } from './NavigationMenu';


export default function AdminDashboard({
  onNavigate
}: {
  onNavigate: (view: ViewType) => void
}) {


return (

<div className="p-8">


  {/* Header */}
  <div className="mb-8">

    <h1 className="text-4xl font-bold text-[#2D1B14]">
      Admin Command Center
    </h1>

    <p className="text-gray-500 mt-2">
      Manage users, vendors and system analytics
    </p>

  </div>





  {/* Analytics Cards */}
  <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">


    <div className="bg-white p-6 rounded-3xl border shadow-sm">

      <div className="flex justify-between items-center">

        <div>

          <p className="text-gray-500">
            Total Users
          </p>


          <h2 className="text-3xl font-bold">
            1,250
          </h2>


        </div>


        <Users 
        className="text-[#991B1B]"
        size={35}
        />


      </div>


    </div>





    <div className="bg-white p-6 rounded-3xl border shadow-sm">


      <div className="flex justify-between items-center">


        <div>

          <p className="text-gray-500">
            Pending Vendors
          </p>


          <h2 className="text-3xl font-bold">
            24
          </h2>


        </div>


        <Clock
        className="text-[#991B1B]"
        size={35}
        />


      </div>


    </div>






    <div className="bg-white p-6 rounded-3xl border shadow-sm">


      <div className="flex justify-between items-center">


        <div>

          <p className="text-gray-500">
            Monthly Bookings
          </p>


          <h2 className="text-3xl font-bold">
            356
          </h2>


        </div>


        <BarChart3
        className="text-[#991B1B]"
        size={35}
        />


      </div>


    </div>


  </section>







  {/* Management Sections */}
  <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">





    {/* User Management */}

    <div className="bg-white p-6 rounded-3xl border shadow-sm">


      <h2 className="text-xl font-bold flex items-center gap-2 mb-6">

        <Users 
        className="text-[#991B1B]"
        />

        User Management

      </h2>



      <div className="space-y-4">


        <div className="p-4 bg-[#FDFBF7] rounded-xl flex justify-between">

          <div>

            <p className="font-semibold">
              Registered Customers
            </p>

            <p className="text-sm text-gray-500">
              View and manage customer accounts
            </p>

          </div>


          <button
          className="bg-[#991B1B] text-white px-4 py-2 rounded-xl text-sm">

            Manage

          </button>


        </div>





        <div className="p-4 bg-[#FDFBF7] rounded-xl flex justify-between">


          <div>

            <p className="font-semibold">
              User Verification
            </p>

            <p className="text-sm text-gray-500">
              Approve or restrict users
            </p>

          </div>



          <UserCheck
          className="text-green-600"
          />


        </div>



      </div>


    </div>







    {/* Vendor Approval */}


    <div className="bg-white p-6 rounded-3xl border shadow-sm">


      <h2 className="text-xl font-bold flex items-center gap-2 mb-6">


        <Store
        className="text-[#991B1B]"
        />

        Vendor Approval


      </h2>





      <div className="space-y-4">


        <div className="p-4 bg-[#FDFBF7] rounded-xl flex justify-between">


          <div>

            <p className="font-semibold">
              Grand Ballroom
            </p>


            <p className="text-sm text-gray-500">
              Wedding venue application
            </p>


          </div>



          <button
          className="bg-[#2D1B14] text-white px-4 py-2 rounded-xl text-sm">

            Approve

          </button>


        </div>





        <div className="p-4 bg-[#FDFBF7] rounded-xl flex justify-between">


          <div>

            <p className="font-semibold">
              Pending Requests
            </p>


            <p className="text-sm text-gray-500">
              Review vendor documents
            </p>


          </div>


          <FileText
          className="text-[#991B1B]"
          />


        </div>


      </div>


    </div>



  </section>





  {/* Reports Button */}

  <button

  onClick={() => onNavigate('reports')}

  className="mt-8 bg-[#991B1B] text-white px-8 py-3 rounded-2xl"

  >

  View Analytics Reports

  </button>



</div>


);


}