'use client';

import ReportsPanel from "./ReportsPanel";

export default function ReportsPage() {

  const handleNavigate = (view: any) => {

    if(view === "admin"){
      window.location.href = "/bookings_admin/dashboard";
    }

  };


  return (
    <ReportsPanel 
      onNavigate={handleNavigate}
    />
  );

}