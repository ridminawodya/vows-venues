import axios from "axios";

const apiInstance = axios.create({
  // Fallback defaults directly to Django's standard local server address
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

export default apiInstance;