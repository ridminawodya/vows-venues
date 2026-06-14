import VendorSidebar from "@/components/VendorSidebar";

export default function Packages(){

return(

<div className="flex">

<VendorSidebar/>

<div className="ml-64 p-10 w-full bg-[#e0c2c4] min-h-screen">

<div className="
flex
justify-between">

<h1 className="
text-4xl
font-bold
text-[#800020]">

Packages

</h1>

<button className="
bg-[#800020]
text-white
px-6
py-3
rounded-full">

Add Package

</button>

</div>

<div className="
grid
md:grid-cols-2
gap-6
mt-10">

<div className="
bg-white
rounded-3xl
shadow-lg
p-6">

<h2 className="text-2xl font-bold">
Basic Package
</h2>

<p className="
text-3xl
text-[#C5A059]
font-bold">

LKR 50,000

</p>

<ul className="mt-4 space-y-2">

<li>✔ 4 Hours Coverage</li>
<li>✔ 100 Photos</li>
<li>✔ 1 Photographer</li>

</ul>

</div>

</div>

</div>

</div>

)

}