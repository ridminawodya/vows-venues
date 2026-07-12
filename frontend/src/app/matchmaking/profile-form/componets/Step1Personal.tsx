"use client";

interface Step1Props {
  data: {
    fullName: string;
    gender: string;
    dob: string;
    nic: string;
    phone: string;
    city: string;
  };
  updateData: (data: any) => void;
}

export default function Step1Personal({ data, updateData }: Step1Props) {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="mb-8">
        <h2 className="text-2xl font-light text-[#fdf8f0] font-cormorant">Personal Details</h2>
        <p className="text-sm text-[#a78bfa]">Let's start with the basics to build your heritage profile.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Full Name */}
        <div className="space-y-2 md:col-span-2">
          <label className="text-xs font-bold tracking-widest uppercase text-[#dfc07a]">Full Name</label>
          <input
            type="text"
            value={data.fullName}
            onChange={(e) => updateData({ fullName: e.target.value })}
            className="w-full bg-[#0F051A]/50 border border-[#C5A059]/30 rounded-sm px-4 py-3 text-white focus:outline-none focus:border-[#8b5cf6] transition-colors"
            placeholder="John Doe"
            required
          />
        </div>

        {/* Gender */}
        <div className="space-y-2">
          <label className="text-xs font-bold tracking-widest uppercase text-[#dfc07a]">Gender</label>
          <select
            value={data.gender}
            onChange={(e) => updateData({ gender: e.target.value })}
            className="w-full bg-[#0F051A]/50 border border-[#C5A059]/30 rounded-sm px-4 py-3 text-white focus:outline-none focus:border-[#8b5cf6] transition-colors appearance-none"
            required
          >
            <option value="" disabled>Select Gender</option>
            <option value="M">Male</option>
            <option value="F">Female</option>
          </select>
        </div>

        {/* Date of Birth */}
        <div className="space-y-2">
          <label className="text-xs font-bold tracking-widest uppercase text-[#dfc07a]">Date of Birth</label>
          <input
            type="date"
            value={data.dob}
            onChange={(e) => updateData({ dob: e.target.value })}
            className="w-full bg-[#0F051A]/50 border border-[#C5A059]/30 rounded-sm px-4 py-3 text-white focus:outline-none focus:border-[#8b5cf6] transition-colors [color-scheme:dark]"
            required
          />
        </div>

        {/* NIC & Phone */}
        <div className="space-y-2">
          <label className="text-xs font-bold tracking-widest uppercase text-[#dfc07a]">NIC Number</label>
          <input
            type="text"
            value={data.nic}
            onChange={(e) => updateData({ nic: e.target.value })}
            className="w-full bg-[#0F051A]/50 border border-[#C5A059]/30 rounded-sm px-4 py-3 text-white focus:outline-none focus:border-[#8b5cf6] transition-colors"
            placeholder="Identity Card No."
            required
          />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-bold tracking-widest uppercase text-[#dfc07a]">Phone Number</label>
          <input
            type="tel"
            value={data.phone}
            onChange={(e) => updateData({ phone: e.target.value })}
            className="w-full bg-[#0F051A]/50 border border-[#C5A059]/30 rounded-sm px-4 py-3 text-white focus:outline-none focus:border-[#8b5cf6] transition-colors"
            placeholder="+94 7X XXX XXXX"
            required
          />
        </div>
      </div>
    </div>
  );
}