"use client";
import { useEffect, useState } from "react";
import VendorSidebar from "../../VendorSidebar";

export default function VendorProfile() {
  const vendorId = 1;

  const [vendor, setVendor] = useState({
    business_id: "",
    name: "",
    category: "",
    contact: "",
    description: "",
    status: "",
    verified: false,
    // Bank Details
    bank_name: "",
    account_name: "",
    account_number: "",
    branch_name: "",
  });

  useEffect(() => {
    const fetchVendor = async () => {
      try {
        const response = await fetch(
          `http://127.0.0.1:8000/api/vendors/${vendorId}/`
        );
        if (!response.ok) {
          throw new Error("Vendor not found");
        }
        const data = await response.json();
        setVendor(data);
      } catch (error) {
        console.error(error);
      }
    };
    fetchVendor();
  }, []);

  const handleSave = async () => {
    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/vendors/${vendorId}/`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(vendor),
        }
      );
      if (response.ok) {
        alert("Profile Updated Successfully");
      } else {
        alert("Update Failed");
      }
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="flex">
      <VendorSidebar />
      <div className="ml-72 p-10 w-full min-h-screen vv-page">
        <h1 className="text-4xl font-bold text-white">Vendor Profile</h1>

        <div className="vv-card p-8 mt-8">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Business ID */}
            <div>
              <label className="vv-label">Business ID</label>
              <input
                type="text"
                value={vendor.business_id}
                onChange={(e) =>
                  setVendor({
                    ...vendor,
                    business_id: e.target.value,
                  })
                }
                placeholder="BUS-0001"
                className="vv-input"
              />
            </div>

            {/* Business Name */}
            <div>
              <label className="vv-label">Business Name</label>
              <input
                type="text"
                value={vendor.name}
                onChange={(e) =>
                  setVendor({
                    ...vendor,
                    name: e.target.value,
                  })
                }
                className="vv-input"
              />
            </div>

            {/* Category */}
            <div>
              <label className="vv-label">Categories</label>

              <select
                multiple
                value={vendor.category}
                onChange={(e) => {
                  const selectedOptions = Array.from(
                    e.target.selectedOptions,
                    (option) => option.value
                  );

                  setVendor({
                    ...vendor,
                    category: selectedOptions,
                  });
                }}
                className="vv-input h-56"
              >
                <option value="Photography">Photography</option>
                <option value="Catering">Catering</option>
                <option value="Decoration">Decoration</option>
                <option value="Music">Music</option>
                <option value="Makeup">Makeup</option>
                <option value="Venue">Venue</option>
                <option value="Transport">Transport</option>
                <option value="Cake">Cake</option>
                <option value="Dress">Dress</option>
                <option value="Jewellery">Jewellery</option>
                <option value="Planning">Planning</option>
              </select>
            </div>

            {/* Contact */}
            <div>
              <label className="vv-label">Contact Number</label>
              <input
                type="text"
                value={vendor.contact}
                onChange={(e) =>
                  setVendor({
                    ...vendor,
                    contact: e.target.value,
                  })
                }
                className="vv-input"
              />
            </div>

            {/* Status */}
            <div>
              <label className="vv-label">Status</label>
              <input
                type="text"
                value={vendor.status}
                onChange={(e) =>
                  setVendor({
                    ...vendor,
                    status: e.target.value,
                  })
                }
                className="vv-input"
              />
            </div>
          </div>

          {/* About Business */}
          <div className="mt-6">
            <label className="vv-label">About Business</label>
            <textarea
              rows={5}
              value={vendor.description}
              onChange={(e) =>
                setVendor({
                  ...vendor,
                  description: e.target.value,
                })
              }
              className="vv-input"
            />
          </div>

          {/* ================= BANK DETAILS ================= */}
          <div className="mt-10 border-t pt-8" style={{ borderColor: "var(--border-gold)" }}>
            <h2 className="text-2xl font-bold text-white mb-6">
              Bank Details
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              {/* Bank Name */}
              <div>
                <label className="vv-label">Bank Name</label>
                <input
                  type="text"
                  value={vendor.bank_name}
                  onChange={(e) =>
                    setVendor({
                      ...vendor,
                      bank_name: e.target.value,
                    })
                  }
                  placeholder="Commercial Bank"
                  className="vv-input"
                />
              </div>

              {/* Account Name */}
              <div>
                <label className="vv-label">Account Holder Name</label>
                <input
                  type="text"
                  value={vendor.account_name}
                  onChange={(e) =>
                    setVendor({
                      ...vendor,
                      account_name: e.target.value,
                    })
                  }
                  placeholder="Nimal Perera"
                  className="vv-input"
                />
              </div>

              {/* Account Number */}
              <div>
                <label className="vv-label">Account Number</label>
                <input
                  type="text"
                  value={vendor.account_number}
                  onChange={(e) =>
                    setVendor({
                      ...vendor,
                      account_number: e.target.value,
                    })
                  }
                  placeholder="1234567890"
                  className="vv-input"
                />
              </div>

              {/* Branch Name */}
              <div>
                <label className="vv-label">Branch Name</label>
                <input
                  type="text"
                  value={vendor.branch_name}
                  onChange={(e) =>
                    setVendor({
                      ...vendor,
                      branch_name: e.target.value,
                    })
                  }
                  placeholder="Kandy Branch"
                  className="vv-input"
                />
              </div>
            </div>
          </div>

          {/* Verified Badge */}
          {vendor.verified && (
            <div className="mt-8">
              <span className="vv-badge vv-badge-approved">
                ✅ Verified Vendor
              </span>
            </div>
          )}

          {/* Save Button */}
          <button onClick={handleSave} className="vv-btn-gold mt-10">
            Save Profile
          </button>
        </div>
      </div>
    </div>
  );
}
