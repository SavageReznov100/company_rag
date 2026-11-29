"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type CSSProperties, type ReactNode } from "react";
import { Toaster } from "sonner";
import { AuthProvider } from "@/components/auth/auth-context";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            retry: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster
          position="top-right"
          richColors
          style={
            {
              "--normal-bg": "var(--popover)",
              "--normal-text": "var(--popover-foreground)",
              "--normal-border": "var(--border)",
              "--success-bg": "var(--popover)",
              "--success-text": "var(--foreground)",
              "--success-border": "var(--border)",
              "--error-bg": "color-mix(in oklch, var(--destructive) 6%, var(--popover))",
              "--error-text": "var(--destructive)",
              "--error-border": "color-mix(in oklch, var(--destructive) 25%, transparent)",
              "--border-radius": "calc(var(--radius) * 1.4)",
            } as CSSProperties
          }
          toastOptions={{
            classNames: {
              toast: "font-sans shadow-[0_8px_24px_oklch(0.3_0.04_60/0.10)]",
              success: "[&_[data-icon]]:text-primary",
            },
          }}
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
