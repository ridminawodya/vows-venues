"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import apiInstance from "@/lib/api";

interface VendorAgent {
  id: number;
  name: string;
  category: string;
  contact: string;
  description: string;
  verified: boolean;
}

interface VendorPackage {
  id: number;
  name: string;
  price: string;
  description: string;
  inclusions: string;
  image?: string;
}

interface PortfolioImage {
  id: number;
  image_url: string;
}

interface Review {
  id: number;
  customer_name: string;
  rating: number;
  comment: string;
}

export default function VendorProfilePage() {
  const { id } = useParams<{ id: string }>();

  const [vendor, setVendor] = useState<VendorAgent | null>(null);
  const [packages, setPackages] = useState<VendorPackage[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioImage[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const load = async () => {
      try {
        const [vendorRes, packagesRes, portfolioRes, reviewsRes] = await Promise.all([
          apiInstance.get(`/vendors/${id}/`),
          apiInstance.get(`/packages/?agent=${id}`),
          apiInstance.get(`/portfolio/?agent=${id}`),
          apiInstance.get(`/reviews/?agent=${id}`),
        ]);

        setVendor(vendorRes.data);
        setPackages(packagesRes.data.results ?? packagesRes.data);
        setPortfolio(portfolioRes.data.results ?? portfolioRes.data);
        setReviews(reviewsRes.data.results ?? reviewsRes.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  if (loading) {
    return (
      <div className="vv-page p-10 text-center" style={{ color: "var(--gold)" }}>
        Loading vendor...
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="vv-page p-10 text-center vv-text-muted">
        Vendor not found.
      </div>
    );
  }

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="vv-page p-10">
      {/* Hero */}
      <div className="vv-card overflow-hidden">
        <div className="p-10">
          <h1 className="text-5xl font-bold text-white">{vendor.name}</h1>

          <p className="mt-3 text-xl" style={{ color: "var(--gold)" }}>
            {averageRating ? `⭐ ${averageRating} Rating` : "No ratings yet"}
          </p>

          <p className="mt-2 vv-text-muted">{vendor.category}</p>

          <p className="mt-5 vv-text-muted">{vendor.description}</p>

          <button className="vv-btn-gold mt-6">Request Quote</button>
        </div>
      </div>

      {/* Packages */}
      <div className="mt-12">
        <h2 className="text-4xl font-bold text-white">Packages</h2>

        {packages.length === 0 ? (
          <p className="mt-6 vv-text-muted">No packages available yet.</p>
        ) : (
          <div className="grid md:grid-cols-3 gap-8 mt-8">
            {packages.map((pkg) => (
              <div key={pkg.id} className="vv-card p-8">
                <h3 className="text-2xl font-bold text-white">{pkg.name}</h3>

                <p className="text-2xl mt-3" style={{ color: "var(--gold)" }}>
                  LKR {pkg.price}
                </p>

                <p className="mt-4 vv-text-muted">{pkg.description}</p>

                {pkg.inclusions && (
                  <p className="mt-2 vv-text-muted">{pkg.inclusions}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Portfolio */}
      <div className="mt-12">
        <h2 className="text-4xl font-bold text-white">Portfolio</h2>

        {portfolio.length === 0 ? (
          <p className="mt-6 vv-text-muted">No portfolio images yet.</p>
        ) : (
          <div className="grid md:grid-cols-4 gap-6 mt-8">
            {portfolio.map((img) => (
              <img
                key={img.id}
                src={img.image_url}
                className="rounded-3xl h-64 w-full object-cover"
              />
            ))}
          </div>
        )}
      </div>

      {/* Reviews */}
      <div className="mt-12">
        <h2 className="text-4xl font-bold text-white">Reviews</h2>

        {reviews.length === 0 ? (
          <p className="mt-6 vv-text-muted">No reviews yet.</p>
        ) : (
          <div className="space-y-5 mt-8">
            {reviews.map((review) => (
              <div key={review.id} className="vv-card p-6">
                <p className="font-bold text-white">{review.customer_name}</p>
                <p style={{ color: "var(--gold)" }}>{"⭐".repeat(review.rating)}</p>
                <p className="mt-2 vv-text-muted">{review.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
