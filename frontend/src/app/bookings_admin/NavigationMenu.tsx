'use client';

import { Heart } from 'lucide-react';

export type ViewType =
  | 'admin'
  | 'booking'
  | 'payment'
  | 'reports'
  | 'wedding-form'
  | 'categories'
  | 'vendor-portal'
  | 'preferences';


interface NavigationMenuProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
}


const navItems: { label: string; view: ViewType }[] = [
  { label: 'Admin Dashboard', view: 'admin' },
  { label: 'Booking', view: 'booking' },
  { label: 'Reports', view: 'reports' },
  { label: 'Wedding Request Form', view: 'wedding-form' },
  { label: 'Categories', view: 'categories' },
  { label: 'Vendor Portal', view: 'vendor-portal' },
  { label: 'Wedding Preferences', view: 'preferences' },
];


export default function NavigationMenu({
  currentView,
  onNavigate
}: NavigationMenuProps) {


return (

<nav className="bg-[#651D32] p-4 flex items-center justify-between">




<div className="flex gap-2 flex-wrap">


{navItems.map(({label,view}) => (

<button

key={view}

onClick={() => onNavigate(view)}

className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
currentView === view
? 'bg-[#991B1B] text-white'
: 'text-gray-300 hover:bg-white/10'
}`}

>

{label}

</button>

))}


</div>


</nav>

);


}
