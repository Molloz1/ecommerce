"use client";

import { Bell, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DashboardHeaderProps {
  userName: string;
  userImage: string | null;
  onMenuClick: () => void;
}

export function DashboardHeader({ userName, userImage, onMenuClick }: DashboardHeaderProps) {
  return (
    <header className="h-14 border-b border-border px-4 flex items-center justify-between bg-background/80 backdrop-blur-sm sticky top-0 z-10">
      {/* Hamburger — mobile only */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu className="size-4" />
      </Button>

      {/* Desktop spacer */}
      <div className="hidden lg:block" />

      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon">
          <Bell className="size-4" />
        </Button>
        <div className="flex items-center gap-2">
          {userImage ? (
            <img src={userImage} alt={userName} className="size-8 rounded-full object-cover" />
          ) : (
            <div className="size-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-semibold">
              {userName[0]?.toUpperCase()}
            </div>
          )}
          <span className="text-sm font-medium hidden sm:inline">{userName}</span>
        </div>
      </div>
    </header>
  );
}