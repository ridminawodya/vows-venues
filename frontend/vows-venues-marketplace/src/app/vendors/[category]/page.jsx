export default function VendorList({params}){

return(

<div className="p-10">

<h1 className="text-4xl font-bold text-[#800020]">

{params.category}

Vendors

</h1>

<div className="grid md:grid-cols-3 gap-6 mt-10">

<div className="bg-white shadow-lg rounded-3xl p-5">

<img
src="https://picsum.photos/400/250"
className="rounded-xl"
/>

<h3 className="mt-4 font-bold">
Dream Photography
</h3>

<p>LKR 75,000</p>

</div>

</div>

</div>

)

}