import axios from "axios";
import { loader } from "./loader";
import { getToken } from "./session";

const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL || "http://192.168.1.5:8000/api",
  timeout: 20000,
  headers: { Accept: "application/json" },
});

// Before every request: start the top loader and add the login token
api.interceptors.request.use(async (config) => {
  if (!config.silent) loader.start();

  if (!config.headers.Authorization) {
    const token = await getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// After every answer (good or bad): stop the top loader
api.interceptors.response.use(
  (res) => {
    if (!res.config.silent) loader.done();
    return res;
  },
  (err) => {
    if (!err.config?.silent) loader.done();
    return Promise.reject(err);
  }
);

// Friendly message from any error
export function errorMessage(err) {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.request) return "Cannot reach the server. Check your internet connection.";
  return "Something went wrong. Please try again.";
}

export default api;