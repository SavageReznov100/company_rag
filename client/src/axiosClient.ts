import axios from "axios";

export const axiosClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000",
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
