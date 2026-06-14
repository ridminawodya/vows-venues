import VendorSidebar from "@/components/VendorSidebar";

export default function Dashboard(){

return(

<div className="flex">

<VendorSidebar/>

<div className="ml-64 p-10 w-full bg-[#e0c2c4] min-h-screen">

<h1 className="
text-4xl
font-bold
text-[#800020]">

Dashboard Overview

</h1>

<div className="
grid
grid-cols-3
gap-6
mt-10">

<div className="
bg-white
rounded-3xl
shadow-md
p-6">

<h3>Total Bookings</h3>

<p className="
text-4xl
font-bold
text-[#C5A059]">

24

</p>

</div>

<div className="
bg-white
rounded-3xl
shadow-md
p-6">

<h3>Pending Requests</h3>

<p className="
text-4xl
font-bold
text-[#C5A059]">

7

</p>

</div>

<div className="
bg-white
rounded-3xl
shadow-md
p-6">

<h3>Total Revenue</h3>

<p className="
text-4xl
font-bold
text-[#C5A059]">

LKR 425,000

</p>

</div>

</div>

</div>

</div>

)

}