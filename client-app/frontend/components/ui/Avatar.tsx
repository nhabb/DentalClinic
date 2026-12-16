"use client";
import { useRef } from "react";
import { FaCamera } from "react-icons/fa";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";

interface AvatarProps {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  src?: string;
  onUpload?: (dataUrl: string) => void;
}

const sizeClasses: Record<string, string> = {
  sm: "size-9 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
  xl: "size-16 text-xl",
};

const cameraIconSize: Record<string, string> = {
  sm: "text-[8px]",
  md: "text-[10px]",
  lg: "text-sm",
  xl: "text-base",
};

/* A list is easier to scan when the initials are not all on the same fill.
 * The tone is derived from the name, so the same person keeps it on every
 * screen. Flat, quiet tints only: the status colours (leaf, honey, brick)
 * are left for status. */
const TONES = [
  "bg-brand-100 text-brand-800",
  "bg-clay-100 text-clay-800",
  "bg-ink-200 text-ink-800",
];

function toneFor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % 9973;
  return TONES[hash % TONES.length];
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function Avatar({ name, size = "lg", src, onUpload }: AvatarProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUpload) return;
    const reader = new FileReader();
    reader.onload = () => onUpload(reader.result as string);
    reader.readAsDataURL(file);
    // reset so the same file can be re-selected
    e.target.value = "";
  };

  const baseClass = cn(
    sizeClasses[size],
    "relative shrink-0 overflow-hidden rounded-full font-semibold",
    "flex items-center justify-center select-none",
  );

  const tone = toneFor(name);

  const content = src ? (
    <img src={src} alt={name} className="size-full object-cover" />
  ) : (
    <span>{getInitials(name)}</span>
  );

  if (onUpload) {
    return (
      <div
        role="button"
        tabIndex={0}
        aria-label={t("uiAvatar.changePhoto")}
        className={cn(baseClass, "group cursor-pointer", !src && tone)}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
      >
        {content}
        <span className="absolute inset-0 flex items-center justify-center bg-ink-950/55 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
          <FaCamera className={cn("text-white", cameraIconSize[size])} />
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={handleFile}
        />
      </div>
    );
  }

  return <div className={cn(baseClass, !src && tone)}>{content}</div>;
}
