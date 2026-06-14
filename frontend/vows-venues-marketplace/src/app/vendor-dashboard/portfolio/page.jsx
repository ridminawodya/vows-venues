import VendorSidebar from "@/components/VendorSidebar";

export default function Portfolio(){

const images = [
1,2,3,4,5,6,7,8
];

return(

<div className="flex">

<VendorSidebar/>

<div className="
ml-64
p-10
bg-[#e0c2c4]
min-h-screen
w-full">

<div className="
flex
justify-between">

<h1 className="
text-4xl
font-bold
text-[#800020]">

Portfolio Gallery

</h1>

<button className="
bg-[#C5A059]
text-white
px-6
py-3
rounded-full">

Upload to Cloudinary

</button>

</div>

<div className="
grid
grid-cols-4
gap-6
mt-10">

{images.map((item)=>(

<div
key={item}
className="
h-60
bg-white
rounded-3xl
shadow-lg
flex
items-center
justify-center">

📷

</div>

))}

</div>

</div>

</div>

)

}