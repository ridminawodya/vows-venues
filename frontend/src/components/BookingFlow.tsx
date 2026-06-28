'use client';

import { useEffect, useState } from 'react';
import { CheckCircle } from 'lucide-react';
import api from '@/services/api';


interface Venue {
  id: number;
  venue_name: string;
  location: string;
  capacity: number;
  price: number;
  description: string;
  status: string;
}


type BookingFlowProps = {
  onComplete: () => void;
  setBookingData: (data:any)=>void;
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


const [timeLeft,setTimeLeft]=useState(72*60*60);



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

setTimeLeft(prev=>prev>0?prev-1:0);

},1000);


return()=>clearInterval(timer);


},[]);





const loadVenues=async()=>{

try{


const res=await api.get("/venues/");

console.log("VENUE RESPONSE:",res.data);


// FIX HERE

if(Array.isArray(res.data)){

setVenues(res.data);

}

else if(Array.isArray(res.data.results)){

setVenues(res.data.results);

}

else if(Array.isArray(res.data.venues)){

setVenues(res.data.venues);

}

else{

setVenues([]);

console.log("Invalid venue format");

}



}

catch(err){

console.log(err);

setError("Failed to load venues");

}

finally{

setLoading(false);

}

};





const formatTime=(seconds:number)=>{


const h=Math.floor(seconds/3600);

const m=Math.floor((seconds%3600)/60);

const s=seconds%60;


return (

`${String(h).padStart(2,"0")}:${String(m)
.padStart(2,"0")}:${String(s)
.padStart(2,"0")}`

);


};






const nextStep=()=>{


if(step===1 && !formData.selection){

setError("Please select a venue");

return;

}



if(step===2 && (!formData.customerName || !formData.email)){


setError("Please fill all details");

return;


}


setError("");

setStep(step+1);


};







const confirmBooking=async()=>{


try{


const selectedVenue=venues.find(
(v)=>v.id===formData.selection
);



if(!selectedVenue){

setError("Venue not selected");

return;

}




const response=await api.post(
"/bookings/",
{


venue:selectedVenue.id,

booking_type:"pencil",

status:"pending",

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
Date.now()+72*60*60*1000
).toISOString()


}

);





setBookingData({

bookingId:response.data.id,

venueId:selectedVenue.id,

venueName:selectedVenue.venue_name,

price:selectedVenue.price,

customerName:formData.customerName,

email:formData.email


});



setSuccess(true);


}

catch(err:any){


console.log(err.response?.data);


setError(
JSON.stringify(err.response?.data || err.message)
);


}



};








return (

<div className="max-w-5xl mx-auto p-6">


<h1 className="text-3xl font-bold mb-4">
Pencil Booking
</h1>


<p>
Modify free within 72 hours
</p>



<div className="mt-4 p-4 bg-gray-100 rounded-xl">

Hold Time Remaining:

<br/>

<b>
{formatTime(timeLeft)}
</b>

</div>





{
success ?


<div className="text-center mt-10">


<CheckCircle
className="mx-auto text-green-500 w-24 h-24"
/>


<h2 className="text-2xl font-bold">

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



{
step===1 &&

<div className="grid md:grid-cols-3 gap-5 mt-6">


{

loading ?

<p>
Loading venues...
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

"border-rose-900 ring-2"

:

""

}

`

}



>



<img

src={

VENUE_IMAGES[venue.venue_name]

||
"/assets/watersedge.jpeg"

}

className="h-52 w-full object-cover"

/>



<div className="p-4">


<h3 className="font-bold">

{venue.venue_name}

</h3>



<p>

LKR {Number(
venue.price
).toLocaleString()}

</p>


</div>



</div>


))


}



</div>

}





{
step===2 &&

<div className="space-y-4 mt-6">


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


}




{
step===3 &&


<button

onClick={confirmBooking}

className="mt-6 w-full bg-rose-900 text-white py-4 rounded-xl"

>

Confirm Pencil Booking

</button>


}





<div className="flex gap-3 mt-6">


{

step>1 &&

<button

onClick={()=>setStep(step-1)}

className="border px-6 py-3 rounded-xl"

>

Back

</button>


}



{

step<3 &&

<button

onClick={nextStep}

className="bg-rose-900 text-white px-6 py-3 rounded-xl"

>

Continue

</button>


}


</div>




{
error &&

<p className="text-red-600 mt-4">

{error}

</p>

}



</>


}


</div>

);



}