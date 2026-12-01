import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function formatYear(year: number | null | undefined): string {
  if (!year) return "Unknown";
  return year.toString();
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.substring(0, length) + "...";
}

export function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, "") // Remove HTML brackets
    .trim()
    .substring(0, 500); // Max 500 chars to prevent injection
}

export function energyToLabel(energy: string): string {
  const map: Record<string, string> = {
    LOW: "Low Energy",
    MEDIUM: "Medium Energy",
    HIGH: "High Energy",
    VERY_HIGH: "Very High Energy",
  };
  return map[energy] || energy;
}

export function tempoToLabel(tempo: string): string {
  const map: Record<string, string> = {
    VERY_SLOW: "Very Slow",
    SLOW: "Slow",
    MODERATE: "Moderate",
    FAST: "Fast",
    VERY_FAST: "Very Fast",
  };
  return map[tempo] || tempo;
}
