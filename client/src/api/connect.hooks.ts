"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { connectApi } from "./connect.api";
import type {
  ChatRequest,
  ProfileUpdate,
  SignUpRequest,
} from "./connect.types";

export const useSignIn = () =>
  useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      connectApi.signIn(email, password),
    onSuccess: () => {
      toast.success("Signed in successfully!");
    },
    onError: (error) => {
      toast.error("Failed to sign in.");
      console.error("Sign in error:", error);
    },
  });

export const useSignUp = () =>
  useMutation({
    mutationFn: (payload: SignUpRequest) => connectApi.signUp(payload),
    onSuccess: () => {
      toast.success("Account created successfully!");
    },
    onError: (error) => {
      toast.error("Failed to create account.");
      console.error("Sign up error:", error);
    },
  });

export const useCurrentUser = (token: string | null) =>
  useQuery({
    queryKey: ["current_user", token],
    queryFn: () => connectApi.getMe(),
    enabled: !!token,
    retry: false,
  });

export const useChat = () =>
  useMutation({
    mutationFn: (request: ChatRequest) => connectApi.chat(request),
    onError: (error) => {
      toast.error("Failed to get a response.");
      console.error("Chat error:", error);
    },
  });

export const useUploadDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      file,
      onProgress,
      docId,
    }: {
      file: File;
      onProgress?: (loaded: number, total: number) => void;
      docId?: string;
    }) => connectApi.uploadDocument(file, onProgress, docId),
    onSuccess: () => {
      toast.success("Document ingested successfully.");
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (error) => {
      toast.error("Failed to ingest document.");
      console.error("Upload error:", error);
    },
  });
};

export const useGetDocuments = (department?: string) =>
  useQuery({
    queryKey: ["documents", department],
    queryFn: () => connectApi.getDocuments(department),
    enabled: !!department,
  });

/** All documents (optionally filtered); always enabled, for the library view. */
export const useDocuments = (department?: string) =>
  useQuery({
    queryKey: ["documents", "all", department ?? null],
    queryFn: () => connectApi.getDocuments(department),
  });

export const useGetUserMemory = () =>
  useQuery({
    queryKey: ["user_memory"],
    queryFn: () => connectApi.getUserMemory(),
    retry: false,
  });

export const useDepartmentOptions = () =>
  useQuery({
    queryKey: ["department_options"],
    queryFn: () => connectApi.getDepartmentOptions(),
    staleTime: 10 * 60 * 1000,
  });

export const useProfile = () =>
  useQuery({
    queryKey: ["profile"],
    queryFn: () => connectApi.getProfile(),
  });

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProfileUpdate) => connectApi.updateProfile(payload),
    onSuccess: (profile) => {
      queryClient.setQueryData(["profile"], profile);
      queryClient.invalidateQueries({ queryKey: ["user_memory"] });
    },
  });
};

/** Pull a readable message out of an API error (FastAPI `detail`). */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const detail = (error as { response?: { data?: { detail?: unknown } } })
    ?.response?.data?.detail;
  return typeof detail === "string" ? detail : fallback;
}
