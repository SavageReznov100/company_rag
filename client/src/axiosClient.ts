import axios from "axios";

export const axiosClient = axios.create({
  // Same-origin by default: next.config.ts rewrites /api/* to the backend.
  baseURL: process.env.NEXT_PUBLIC_API_URL || "/api",
  // Send the httpOnly auth cookie with every request.
  withCredentials: true,
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Cookie missing or expired: the auth context clears local data and
    // returns the user to the sign-in screen.
    if (error.response?.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event("rag:unauthorized"));
    }
    return Promise.reject(error);
  },
);
