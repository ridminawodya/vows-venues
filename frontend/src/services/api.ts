import axios from "axios";

const apiInstance = axios.create({
  baseURL: "/", // Forces Axios to use relative paths, letting next.config.ts handle the proxying
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export default apiInstance;