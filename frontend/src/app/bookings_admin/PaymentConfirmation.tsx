'use client';

import { useState } from 'react';
import { CreditCard, Loader2, ShieldCheck, Lock } from 'lucide-react';
import { ViewType } from './NavigationMenu';


interface PaymentConfirmationProps {

  onNavigate: (view: ViewType) => void;

  bookingData?: {

    bookingId:number;

    venueName:string;

    price:number;

    customerName:string;

    email:string;

  };

}



export default function PaymentConfirmation({

onNavigate,

bookingData

}:PaymentConfirmationProps){


const [loading,setLoading]=useState(false);



const handleCheckout=async()=>{


try{


setLoading(true);



const response = await fetch(

'/api/checkout',

{

method:'POST',

headers:{

'Content-Type':'application/json'

},


body:JSON.stringify({


booking_id:
bookingData?.bookingId,


amount:
bookingData?.price,


customer:
bookingData?.customerName,


email:
bookingData?.email


})


}

);



const data = await response.json();



if(!response.ok){

throw new Error(
data.error ||
"Payment failed"
);

}



if(!data.url){

throw new Error(
"No payment URL received"
);

}



window.location.assign(data.url);



}

catch(err:any){


console.error(
"Payment Error:",
err
);


alert(
err.message
);


setLoading(false);


}



};





return (

<div className="max-w-xl mx-auto p-6">


<div className="bg-white rounded-2xl shadow-lg p-8">


<div className="text-center mb-8">


<CreditCard

className="mx-auto w-16 h-16 text-red-900"

/>



<h1 className="text-3xl font-bold mt-4">

Secure Checkout

</h1>


<p className="text-gray-500">

Complete your wedding booking payment securely

</p>


</div>





<div className="bg-gray-50 rounded-xl p-5 mb-6">


<div className="flex justify-between py-3 border-b">


<span className="text-gray-500">

Venue

</span>


<span className="font-semibold">

{bookingData?.venueName || "Wedding Venue"}

</span>


</div>





<div className="flex justify-between py-3 border-b">


<span className="text-gray-500">

Customer

</span>


<span className="font-semibold">

{bookingData?.customerName}

</span>


</div>





<div className="flex justify-between py-3">


<span className="text-gray-500">

Total Due

</span>


<span className="font-bold text-red-900">


LKR {

Number(
bookingData?.price || 0
)
.toLocaleString()

}


</span>


</div>



</div>







<button


onClick={handleCheckout}


disabled={loading}


className="w-full py-4 rounded-2xl bg-red-900 text-white font-bold text-lg flex items-center justify-center gap-3 hover:bg-red-800 disabled:opacity-60"


>


{

loading ?


<Loader2 className="animate-spin"/>


:


<>

Pay Now

<ShieldCheck/>


</>


}



</button>





<div className="flex justify-center items-center gap-2 mt-5 text-sm text-gray-400">


<Lock className="w-4 h-4"/>


Secure payment powered by Stripe


</div>





<button


onClick={()=>onNavigate('admin')}


className="w-full mt-6 text-gray-400 hover:text-red-900"


>


Back to Dashboard


</button>



</div>


</div>


);

}