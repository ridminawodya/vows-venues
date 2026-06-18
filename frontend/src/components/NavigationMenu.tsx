'use client';

import { useState } from 'react';
import { Calendar, CreditCard, LayoutDashboard, BarChart3, Menu, X } from 'lucide-react';

export type ViewType = 'booking' | 'payment' | 'admin' | 'reports';

interface NavigationMenuProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
}

export default function NavigationMenu({ currentView, onNavigate }: NavigationMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  const menuItems = [
    { id: 'booking', label: 'Booking Flow', icon: Calendar },
    { id: 'payment', label: 'Payment', icon: CreditCard },
    { id: 'admin', label: 'Admin Dashboard', icon: LayoutDashboard },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ];

  return (
    <>
      <button onClick={() => setIsOpen(true)} className="fixed top-6 left-6 z-40 p-2 bg-[#2D1B14] text-white rounded-xl shadow-lg hover:bg-[#4A2D22] transition">
        <Menu size={24} />
      </button>

      {isOpen && <div className="fixed inset-0 bg-black/30 z-40 backdrop-blur-sm" onClick={() => setIsOpen(false)} />}

      <div className={`fixed top-0 left-0 bottom-0 w-72 bg-[#FDFBF7] shadow-2xl z-50 transform transition-transform ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-8">
          <div className="flex justify-between items-center mb-10">
            <h2 className="text-xl font-bold text-[#2D1B14]">Menu</h2>
            <button onClick={() => setIsOpen(false)}><X size={24} /></button>
          </div>
          <div className="flex flex-col gap-3">
            {menuItems.map((item) => (
              <button key={item.id} onClick={() => { onNavigate(item.id as ViewType); setIsOpen(false); }}
                className={`flex items-center gap-4 p-4 rounded-2xl ${currentView === item.id ? 'bg-[#991B1B] text-white' : 'text-[#2D1B14] hover:bg-[#EAE4DD]'}`}>
                <item.icon size={20} />
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}