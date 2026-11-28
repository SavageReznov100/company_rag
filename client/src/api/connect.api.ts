import { axiosClient } from "../axiosClient";
import type {
  ChatRequest,
  ChatResponse,
  Document,
  DocumentUploadResponse,
  Profile,
  ProfileUpdate,
  SignUpRequest,
  UserMemory,
  UserRead,
} from "./connect.types";

export const connectApi = {
  /** Sets the httpOnly auth cookie (204, no body). */
  signIn: async (email: string, password: string): Promise<void> => {
    const form = new URLSearchParams();
    form.append("username", email);
    form.append("password", password);
    await axiosClient.post("/auth/cookie/login", form);
  },

  /** Clears the httpOnly auth cookie. */
  signOut: async (): Promise<void> => {
    await axiosClient.post("/auth/cookie/logout");
  },

  signUp: async (payload: SignUpRequest): Promise<UserRead> => {
    const response = await axiosClient.post<UserRead>("/auth/register", payload);
    return response.data;
  },

  getMe: async (): Promise<UserRead> => {
    const response = await axiosClient.get<UserRead>("/auth/users/me");
    return response.data;
  },

  chat: async (request: ChatRequest): Promise<ChatResponse> => {
    const response = await axiosClient.post<ChatResponse>("/chat", request);
    return response.data;
  },

  uploadDocument: async (
    file: File,
    onProgress?: (loaded: number, total: number) => void,
    docId?: string,
  ): Promise<DocumentUploadResponse> => {
    const formData = new FormData();
    formData.append("file", file);
    if (docId) {
      formData.append("doc_id", docId);
    }

    const response = await axiosClient.post<DocumentUploadResponse>(
      "/embeddings",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          const loaded = progressEvent.loaded;
          const total = progressEvent.total ?? 0;
          if (total > 0) {
            onProgress?.(loaded, total);
          }
        },
      },
    );
    return response.data;
  },

  getDocuments: async (
    department?: string,
  ): Promise<Document[]> => {
    const params = new URLSearchParams();
    if (department) {
      params.append("department", department);
    }
    const response = await axiosClient.get<Document[]>(
      `/documents?${params.toString()}`,
    );
    return response.data;
  },

  getUserMemory: async (): Promise<UserMemory> => {
    const response = await axiosClient.get<UserMemory>("/user/memory");
    return response.data;
  },

  getDocument: async (documentId: string): Promise<Document> => {
    const response = await axiosClient.get<Document>(
      `/documents/${documentId}`,
    );
    return response.data;
  },

  getDepartmentOptions: async (): Promise<string[]> => {
    const response = await axiosClient.get<string[]>("/departments/options");
    return response.data;
  },

  getProfile: async (): Promise<Profile> => {
    const response = await axiosClient.get<Profile>("/user/profile");
    return response.data;
  },

  updateProfile: async (payload: ProfileUpdate): Promise<Profile> => {
    const response = await axiosClient.patch<Profile>("/user/profile", payload);
    return response.data;
  },
};
