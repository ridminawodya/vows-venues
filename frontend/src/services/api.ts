import axios from "axios";

const apiInstance = axios.create({
  baseURL: "/", // Forces Axios to use relative paths, letting next.config.ts handle the proxying
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export default apiInstance;
// src/services/api.js

const api = axios.create({
  // Ensure this points to the root of your API, not including /v1/
  baseURL: 'http://127.0.0.1:8000/api', 
});

export default api;
