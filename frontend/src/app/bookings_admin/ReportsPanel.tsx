'use client';


import { useEffect, useState } from "react";

import {
  DollarSign,
  Download,
  Calendar,
  Users
} from "lucide-react";


import jsPDF from "jspdf";


import api from "@/services/api";


import { ViewType } from "./NavigationMenu";





export default function ReportsPanel({

onNavigate

}:{

onNavigate:(view:ViewType)=>void;

}) {



const [report,setReport] = useState({

total_users:0,

total_bookings:0,

pending_bookings:0,

confirmed_bookings:0,

revenue:0

});



const [loading,setLoading] = useState(true);





useEffect(()=>{


const loadReport = async()=>{


try{


const response = await api.get("/dashboard/");


setReport(response.data);



}

catch(error){


console.log(
"Report Error",
error
);


}

finally{


setLoading(false);


}



};



loadReport();



},[]);








const exportPDF = ()=>{


const doc = new jsPDF();



doc.setFontSize(20);


doc.text(

"Vows & Venues - Performance Report",

20,

30

);



doc.setFontSize(12);



doc.text(

`Generated Date: ${new Date().toDateString()}`,

20,

45

);





doc.text(

`Total Revenue: LKR ${report.revenue}`,

20,

65

);




doc.text(

`Total Users: ${report.total_users}`,

20,

80

);





doc.text(

`Total Bookings: ${report.total_bookings}`,

20,

95

);





doc.text(

`Pending Bookings: ${report.pending_bookings}`,

20,

110

);




doc.text(

`Confirmed Bookings: ${report.confirmed_bookings}`,

20,

125

);





doc.save(

"VowsVenues_Performance_Report.pdf"

);



};








return (



<div className="p-8">



<h1 className="text-4xl font-bold text-[#2D1B14] mb-8">


Performance Reports


</h1>







<section className="grid grid-cols-1 md:grid-cols-3 gap-6">





<div className="bg-white p-6 rounded-3xl border shadow-sm">


<div className="flex items-center gap-3">


<DollarSign

className="text-[#991B1B]"

/>


<div>


<p className="text-gray-500">

Revenue

</p>



<h2 className="text-2xl font-bold">


LKR {

loading

?

"..."

:

report.revenue

}


</h2>



</div>


</div>


</div>









<div className="bg-white p-6 rounded-3xl border shadow-sm">


<div className="flex items-center gap-3">


<Users

className="text-[#991B1B]"

/>


<div>


<p className="text-gray-500">

Users

</p>



<h2 className="text-2xl font-bold">


{

loading

?

"..."

:

report.total_users

}


</h2>



</div>


</div>


</div>








<div className="bg-white p-6 rounded-3xl border shadow-sm">


<div className="flex items-center gap-3">


<Calendar

className="text-[#991B1B]"

/>


<div>


<p className="text-gray-500">

Bookings

</p>



<h2 className="text-2xl font-bold">


{

loading

?

"..."

:

report.total_bookings

}


</h2>



</div>


</div>


</div>







</section>







<button


onClick={exportPDF}


className="mt-8 flex items-center gap-2 bg-red-900 text-white px-6 py-3 rounded-xl"


>



<Download size={20}/>


Export PDF


</button>








<button


onClick={()=>onNavigate("admin")}


className="mt-8 block text-gray-500 hover:text-red-900"


>


← Back to Dashboard


</button>





</div>



);



}