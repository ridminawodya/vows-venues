// src/services/api.js
import axios from 'axios';

const api = axios.create({
  // Ensure this points to the root of your API, not including /v1/
  baseURL: 'http://127.0.0.1:8000/api', 
});

export default api;