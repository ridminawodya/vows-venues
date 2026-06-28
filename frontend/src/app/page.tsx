<<<<<<< HEAD
'use client';


import { useState } from "react";


import AdminDashboard from "@/components/AdminDashboard";
import BookingFlow from "@/components/BookingFlow";
import NavigationMenu, { ViewType } from "@/components/NavigationMenu";
import ReportsPanel from "@/components/ReportsPanel";
import PaymentConfirmation from "@/components/PaymentConfirmation";
import WeddingServicesForm from "@/components/WeddingServicesForm";



export default function Home(){


const [currentView,setCurrentView] = useState<ViewType>('admin');


const [bookingData,setBookingData] = useState<any>(null);



const handleNavigate = (view:ViewType)=>{

setCurrentView(view);

};



const renderView = ()=>{


switch(currentView){



case "admin":

return (

<AdminDashboard

onNavigate={handleNavigate}

/>

);



case "booking":

return (

<BookingFlow

onComplete={()=>setCurrentView("payment")}

setBookingData={setBookingData}

/>

);



case "payment":

return (

<PaymentConfirmation

onNavigate={handleNavigate}

bookingData={bookingData}

/>

);



case "reports":

return (

<ReportsPanel

onNavigate={handleNavigate}

/>

);



case "wedding-form":

return (

<div className="min-h-screen bg-gray-50 py-10">

<div className="max-w-5xl mx-auto px-5">

<WeddingServicesForm
onComplete={()=>setCurrentView("admin")}
/>

</div>

</div>

);


default:

return (

<AdminDashboard

onNavigate={handleNavigate}

/>

);


}



};



return (

<>


<NavigationMenu

currentView={currentView}

onNavigate={handleNavigate}

/>



{renderView()}



</>


);


=======
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import QuickMatchTeaser from "@/components/QuickMatchTeaser";
import HowItWorks from "@/components/HowItWorks";
import Vendors from "@/components/Vendors";
import Features from "@/components/Features";
import Testimonials from "@/components/Testimonials";
import CTABanner from "@/components/CTABanner";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#1a0008]">
      <Navbar />
      <Hero />
      
      {/* Sleek teaser card positioned seamlessly within your scroll map */}
      <QuickMatchTeaser />
      
      <HowItWorks />
      <Vendors />
      <Features />
      <Testimonials />
      <CTABanner />
      <Footer />
    </main>
  );
>>>>>>> develop
}