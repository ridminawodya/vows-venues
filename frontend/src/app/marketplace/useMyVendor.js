"use client";

import { useCallback, useEffect, useState } from "react";
import apiInstance from "@/lib/api";

// Resolves the ServiceAgent business record linked to the currently
// logged-in vendor account, instead of every page guessing/hardcoding an id.
export function useMyVendor() {
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiInstance.get("/vendors/me/");
      setVendor(res.data);
      setError(null);
    } catch (err) {
      setError(err);
      setVendor(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { vendor, vendorId: vendor?.id ?? null, loading, error, refetch };
}
