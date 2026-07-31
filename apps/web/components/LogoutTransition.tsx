"use client";

import React, { useEffect } from "react";
import { Loader2 } from "lucide-react";

interface LogoutTransitionProps {
  isLoggingOut: boolean;
  onComplete: () => void;
  isDark?: boolean;
}

export default function LogoutTransition({
  isLoggingOut,
  onComplete,
}: LogoutTransitionProps) {
  useEffect(() => {
    if (!isLoggingOut) return;

    // Small delay to let user see transition before triggering callback
    const timer = setTimeout(() => {
      onComplete();
    }, 150);

    return () => clearTimeout(timer);
  }, [isLoggingOut, onComplete]);

  if (!isLoggingOut) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gray-900 text-white select-none">
      <div className="flex flex-col items-center space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-gray-400" />
        <span className="text-sm font-medium tracking-wide text-gray-300">
          Signing out...
        </span>
      </div>
    </div>
  );
}

