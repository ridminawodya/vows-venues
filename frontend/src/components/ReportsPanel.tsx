'use client';

import { DollarSign, Download, Calendar, Users } from 'lucide-react';
import { ViewType } from './NavigationMenu';
import jsPDF from 'jspdf';



export default function ReportsPanel({
  onNavigate
}: {
  onNavigate: (view: ViewType) => void
}) {



const exportPDF = () => {


  const doc = new jsPDF();



  doc.setFontSize(20);

  doc.text(
    "Vows & Venues - Performance Report",
    20,
    30
  );



  doc.setFontSize(12);


  doc.text(
    "Generated Date: 17 June 2026",
    20,
    45
  );



  doc.text(
    "Total Revenue: LKR 1,200,000",
    20,
    65
  );


  doc.text(
    "Total Users: 1,250",
    20,
    80
  );


  doc.text(
    "Total Bookings: 356",
    20,
    95
  );


  doc.text(
    "Pending Vendors: 24",
    20,
    110
  );



  doc.save(
    "VowsVenues_Performance_Report.pdf"
  );



};





return (

<div className="p-8">


<div className="flex justify-between items-center mb-8">


<h1 className="text-3xl font-bold text-[#2D1B14]">

Performance Reports

</h1>



<button

onClick={exportPDF}

className="flex items-center gap-2 bg-red-900 text-white px-6 py-3 rounded-xl"

>


<Download size={18}/>

Export PDF


</button>



</div>







<div className="grid grid-cols-1 md:grid-cols-3 gap-6">



<div className="bg-white p-6 rounded-2xl shadow-sm border flex items-center gap-4">


<div className="p-3 bg-red-50 text-red-900 rounded-lg">

<DollarSign />

</div>


<div>

<p className="text-sm text-gray-500">

Total Revenue

</p>


<p className="text-2xl font-bold">

LKR 1.2M

</p>


</div>


</div>







<div className="bg-white p-6 rounded-2xl shadow-sm border flex items-center gap-4">


<div className="p-3 bg-red-50 text-red-900 rounded-lg">

<Users />

</div>


<div>

<p className="text-sm text-gray-500">

Total Users

</p>


<p className="text-2xl font-bold">

1,250

</p>


</div>


</div>







<div className="bg-white p-6 rounded-2xl shadow-sm border flex items-center gap-4">


<div className="p-3 bg-red-50 text-red-900 rounded-lg">

<Calendar />

</div>


<div>

<p className="text-sm text-gray-500">

Bookings

</p>


<p className="text-2xl font-bold">

356

</p>


</div>


</div>



</div>







<button

onClick={() => onNavigate('admin')}

className="mt-8 text-gray-500 hover:text-red-900"

>

← Back to Dashboard

</button>



</div>


);


}