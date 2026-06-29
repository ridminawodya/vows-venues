"use client";

import apiInstance from "@/services/api";

export default function TestBackend() {
  const testApi = async () => {
    try {
      const response = await apiInstance.get("/");
      console.log(response.data);
      alert("Backend Connected!");
    } catch (error) {
      console.error(error);
      alert("Backend Connection Failed");
    }
  };

  return (
    <button
      onClick={testApi}
      className="bg-green-600 text-white px-4 py-2 rounded"
    >
      Test Backend
    </button>
  );
}