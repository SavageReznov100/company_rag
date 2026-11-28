import type { ChatMessage } from "@/api/connect.types";

export type ConversationMessage = ChatMessage & {
  /** When true, render the assistant turn as an error bubble. */
  error?: boolean;
};

export interface Conversation {
  id: string;
  title: string;
  messages: ConversationMessage[];
  createdAt: number;
  updatedAt: number;
}
