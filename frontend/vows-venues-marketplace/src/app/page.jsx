import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import CategoryCard from "@/components/CategoryCard";
import { categories } from "@/data/categories";

export default function Home() {

return (

<>
<Navbar/>

<Hero/>

<section className="bg-[#FFF9F5] py-20">

<h2 className="
text-center
text-4xl
font-bold
text-[#800020]">

Service Categories

</h2>

<div className="
max-w-7xl
mx-auto
mt-12
grid
grid-cols-1
sm:grid-cols-2
md:grid-cols-3
lg:grid-cols-4
gap-8
px-6">

{categories.map((category)=>(
<CategoryCard
key={category.id}
category={category}
/>
))}

</div>

</section>

</>

);
}