import Link from "next/link";

export default function CategoryCard({category}){

return(

<Link href={`/vendors/${category.name.toLowerCase()}`}>

<div className="
bg-white
rounded-3xl
shadow-lg
p-8
text-center
cursor-pointer
hover:scale-105
transition">

<div className="text-5xl">
{category.icon}
</div>

<h3 className="mt-4 font-bold text-lg">
{category.name}
</h3>

</div>

</Link>

)
}