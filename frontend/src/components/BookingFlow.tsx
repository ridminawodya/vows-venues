'use client';

import { useEffect, useState } from 'react';
import { Clock, CheckCircle } from 'lucide-react';
import api from '@/services/api';


interface Venue {

  id:number;
  venue_name:string;
  location:string;
  capacity:number;
  price:number;
  description:string;
  status:string;

}



type BookingFlowProps = {

  onComplete:()=>void;

  setBookingData:(data:any)=>void;

};





const VENUE_IMAGES:Record<string,string>={


"Waters Edge":
"/assets/watersedge2.jpeg",


"Shangri-La Colombo":
"/assets/shrangila.jpeg",


"Shangri-La":
"/assets/shrangila.jpeg",


"Taj Samudra":
"/assets/taj.jpg",


"Galadari":
"/assets/galadari.jpeg",


"Monarch Imperial":
"/assets/monarch.jpeg",


"Cinnamon Grand":
"/assets/cinnamon.jpeg",


};





export default function BookingFlow({

onComplete,

setBookingData

}:BookingFlowProps){



const [venues,setVenues]=useState<Venue[]>([]);


const [loading,setLoading]=useState(true);


const [error,setError]=useState("");



const [step,setStep]=useState(1);



const [success,setSuccess]=useState(false);



const [timeLeft,setTimeLeft]=useState(
72*60*60
);





const [formData,setFormData]=useState({

selection:0,

customerName:"",

email:""

});






useEffect(()=>{


loadVenues();


},[]);







useEffect(()=>{


const timer=setInterval(()=>{


setTimeLeft(prev=>

prev>0 ? prev-1:0

);


},1000);



return()=>clearInterval(timer);



},[]);








const loadVenues=async()=>{


try{


const res=await api.get("/venues/");


setVenues(res.data);



}

catch(err){


console.log(err);

setError(
"Failed to load venues"
);


}

finally{


setLoading(false);


}


};










const formatTime=(seconds:number)=>{


const h=Math.floor(seconds/3600);


const m=Math.floor(
(seconds%3600)/60
);


const s=seconds%60;



return (

String(h).padStart(2,"0")

+":"

+

String(m).padStart(2,"0")

+":"

+

String(s).padStart(2,"0")

);


};









const nextStep=()=>{


if(step===1 && !formData.selection){


setError(
"Please select a venue"
);


return;


}




if(
step===2 &&
(
!formData.customerName ||
!formData.email
)

){


setError(
"Please fill all details"
);


return;


}




setError("");

setStep(step+1);


};









const confirmBooking=async()=>{


try{


const selectedVenue =
venues.find(
(v)=>
v.id===formData.selection
);




if(!selectedVenue){


setError(
"Venue not selected"
);


return;


}





const response =
await api.post(
"/bookings/",
{

  venue: selectedVenue.id,


  booking_type: "pencil",


  status: "pending",


  customer_name:
  formData.customerName,


  email:
  formData.email,


  booking_date:
  new Date()
  .toISOString()
  .split("T")[0],


  expires_at:
  new Date(
    Date.now() + 72 * 60 * 60 * 1000
  )
  .toISOString()

}
);






setBookingData({


bookingId:
response.data.id,


venueId:
selectedVenue.id,


venueName:
selectedVenue.venue_name,


price:
selectedVenue.price,


customerName:
formData.customerName,


email:
formData.email



});





setSuccess(true);



}



catch(err:any){

console.log("BOOKING ERROR:", err.response?.data);


setError(

JSON.stringify(
err.response?.data || err.message
)

);


}



};










return (


<div className="max-w-5xl mx-auto p-6">





<h1 className="text-4xl font-bold text-center mb-3">

Pencil Booking

</h1>



<p className="text-center text-gray-500 mb-8">

Modify free within 72 hours

</p>





<div className="bg-rose-950 text-white rounded-xl p-6 flex justify-center gap-4 mb-8">


<Clock className="text-yellow-500"/>



<div>


<p className="text-xs">

Hold Time Remaining

</p>



<p className="text-3xl font-bold text-yellow-500">

{formatTime(timeLeft)}

</p>



</div>


</div>








{success ?



<div className="text-center py-10">


<CheckCircle

className="mx-auto text-green-500 w-24 h-24"

/>



<h2 className="text-3xl font-bold mt-5">

Booking Successful

</h2>




<button

onClick={onComplete}

className="mt-6 bg-rose-900 text-white px-8 py-3 rounded-xl"

>


Proceed Payment


</button>



</div>





:

<>




{step===1 && (


<div className="grid md:grid-cols-2 gap-6">



{loading ?


<p>
Loading...
</p>



:


venues.map((venue)=>(



<div


key={venue.id}


onClick={()=>


setFormData({

...formData,

selection:venue.id

})


}



className={

`
border rounded-xl overflow-hidden cursor-pointer

${

formData.selection===venue.id

?

"border-rose-900 ring-2 ring-rose-300"

:

"border-gray-200"

}

`

}



>


<img


src={

Object.keys(VENUE_IMAGES)

.find(key=>

venue.venue_name
.toLowerCase()
.includes(
key.toLowerCase()
)

)

?

VENUE_IMAGES[

Object.keys(VENUE_IMAGES)

.find(key=>

venue.venue_name
.toLowerCase()
.includes(
key.toLowerCase()
)

)!

]

:

"/assets/watersedge.jpeg"

}



className="h-52 w-full object-cover"

/>






<div className="p-5">


<h3 className="font-bold text-xl">

{venue.venue_name}

</h3>



<p>
{venue.location}
</p>


<p>
Capacity: {venue.capacity}
</p>



<p className="font-bold text-rose-900">

LKR {Number(
venue.price
).toLocaleString()}

</p>



</div>


</div>



))


}



</div>



)}









{step===2 && (


<div className="space-y-4">


<input

className="w-full border p-4 rounded-xl"

placeholder="Full Name"


onChange={(e)=>

setFormData({

...formData,

customerName:e.target.value

})


}

/>




<input


className="w-full border p-4 rounded-xl"


placeholder="Email"



onChange={(e)=>

setFormData({

...formData,

email:e.target.value

})


}


/>


</div>


)}









{step===3 && (


<button


onClick={confirmBooking}


className="w-full bg-rose-900 text-white py-4 rounded-xl"


>


Confirm Pencil Booking


</button>



)}








<div className="flex gap-4 mt-8">



{step>1 &&

<button

onClick={()=>setStep(step-1)}

className="border px-6 py-3 rounded-xl"

>

Back

</button>

}





{step<3 &&

<button

onClick={nextStep}

className="flex-1 bg-rose-900 text-white py-3 rounded-xl"

>

Continue

</button>

}



</div>






{error &&

<p className="text-red-600 mt-5 text-center">

{error}

</p>


}





</>


}



</div>


);



}