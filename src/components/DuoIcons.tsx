"use client";

import React from "react";

interface IconProps {
  size?: number;
  className?: string;
}

export function IconPipi({ size = 18, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5C12 2.5 5 10.2 5 15.2C5 19.2 8.1 22 12 22C15.9 22 19 19.2 19 15.2C19 10.2 12 2.5 12 2.5Z"
        fill="#1CB0F6"
      />
      <path
        d="M9.4 13.5C8.5 14.8 8.4 16.6 9.3 17.8"
        stroke="#B8E9FF"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconPipiLight({ size = 18, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.5C12 2.5 5 10.2 5 15.2C5 19.2 8.1 22 12 22C15.9 22 19 19.2 19 15.2C19 10.2 12 2.5 12 2.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M9.4 13.8C8.6 15 8.5 16.6 9.3 17.7"
        stroke="#84D8FF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function IconPopo({ size = 18, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="15.5" width="18" height="6" rx="3" fill="#8B5A3C" />
      <rect x="5.5" y="10.5" width="13" height="5.8" rx="2.9" fill="#9E6847" />
      <path
        d="M9.5 11.2C9.5 8.2 11.6 6.5 13 5.2C13.6 7 15.2 8.5 15.2 11.2H9.5Z"
        fill="#9E6847"
      />
      <circle cx="9.6" cy="14" r="1.15" fill="#FFFFFF" />
      <circle cx="14.4" cy="14" r="1.15" fill="#FFFFFF" />
    </svg>
  );
}

export function IconPopoLight({ size = 18, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="15.5" width="18" height="6" rx="3" fill="#FFFFFF" />
      <rect x="5.5" y="10.5" width="13" height="5.8" rx="2.9" fill="#FFFFFF" />
      <path
        d="M9.5 11.2C9.5 8.2 11.6 6.5 13 5.2C13.6 7 15.2 8.5 15.2 11.2H9.5Z"
        fill="#FFFFFF"
      />
      <circle cx="9.6" cy="14" r="1.2" fill="#46A302" />
      <circle cx="14.4" cy="14" r="1.2" fill="#46A302" />
    </svg>
  );
}

export function IconComida({ size = 18, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="8.5" cy="10.5" r="2.6" fill="#C97A34" />
      <circle cx="12" cy="9.2" r="2.8" fill="#B56522" />
      <circle cx="15.5" cy="10.5" r="2.6" fill="#C97A34" />
      <path
        d="M3.5 12.2C3.5 11.5 4.1 11 4.8 11H19.2C19.9 11 20.5 11.5 20.5 12.2L19.4 18.5C19.1 19.9 17.9 21 16.4 21H7.6C6.1 21 4.9 19.9 4.6 18.5L3.5 12.2Z"
        fill="#FF9600"
      />
      <rect x="7.5" y="14.6" width="9" height="2.6" rx="1.3" fill="#FFD384" />
    </svg>
  );
}

export function IconComidaLight({ size = 18, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="8.5" cy="10.2" r="2.3" fill="#FFE0A3" />
      <circle cx="12" cy="9" r="2.5" fill="#FFF3D6" />
      <circle cx="15.5" cy="10.2" r="2.3" fill="#FFE0A3" />
      <path
        d="M3.5 12.2C3.5 11.5 4.1 11 4.8 11H19.2C19.9 11 20.5 11.5 20.5 12.2L19.4 18.5C19.1 19.9 17.9 21 16.4 21H7.6C6.1 21 4.9 19.9 4.6 18.5L3.5 12.2Z"
        fill="#FFFFFF"
      />
      <rect x="8" y="14.8" width="8" height="2.4" rx="1.2" fill="#FF9600" />
    </svg>
  );
}

export function IconStreak({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12.5 2.5C12.5 2.5 18 7.2 18 13.2C18 17.6 15.2 21 11.8 21C8.3 21 6 18.2 6 14.6C6 11.6 7.8 9.2 9 8C9 10 10.2 11 10.8 11C10.4 8.2 11.2 4.6 12.5 2.5Z"
        fill="#FF9600"
      />
      <path
        d="M12 12.2C12 12.2 14.8 14.4 14.8 17C14.8 19 13.6 20.5 12 20.5C10.4 20.5 9.2 19.1 9.2 17.2C9.2 15.5 10.6 13.6 12 12.2Z"
        fill="#FFC800"
      />
    </svg>
  );
}

export function IconXp({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M13.6 2.8C13.9 2.2 14.8 2.5 14.6 3.2L13.1 9.6H18.1C18.8 9.6 19.2 10.4 18.8 11L10.4 21.2C10 21.8 9.1 21.4 9.3 20.7L10.9 14.2H5.9C5.2 14.2 4.8 13.4 5.2 12.8L13.6 2.8Z"
        fill="#FFC800"
      />
    </svg>
  );
}

export function IconSoundOn({ size = 18, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 9.5C4 8.7 4.7 8 5.5 8H8.6L13.2 4.4C14 3.8 15 4.3 15 5.3V18.7C15 19.7 14 20.2 13.2 19.6L8.6 16H5.5C4.7 16 4 15.3 4 14.5V9.5Z"
        fill="#1CB0F6"
      />
      <path d="M17.8 9.2C19.1 10.6 19.1 13.4 17.8 14.8" stroke="#1CB0F6" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M20.2 6.8C22.6 9.5 22.6 14.5 20.2 17.2" stroke="#84D8FF" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function IconSoundOff({ size = 18, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 9.5C4 8.7 4.7 8 5.5 8H8.6L13.2 4.4C14 3.8 15 4.3 15 5.3V18.7C15 19.7 14 20.2 13.2 19.6L8.6 16H5.5C4.7 16 4 15.3 4 14.5V9.5Z"
        fill="#AFAFAF"
      />
      <path d="M17.5 9.5L21.5 14.5M21.5 9.5L17.5 14.5" stroke="#FF4B4B" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function IconUser({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="8.2" r="4.2" fill="#1CB0F6" />
      <path d="M4.5 19.5C4.5 15.9 7.8 13.8 12 13.8C16.2 13.8 19.5 15.9 19.5 19.5C19.5 20.3 18.8 21 18 21H6C5.2 21 4.5 20.3 4.5 19.5Z" fill="#1CB0F6" />
    </svg>
  );
}

export function IconPalette({ size = 15, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3C6.8 3 3 6.8 3 11.8C3 16.5 6.7 20.5 11.5 20.5H13.2C14.7 20.5 15.7 19.4 15.7 18C15.7 17.3 15.4 16.8 15.4 16.2C15.4 15.4 16 14.8 16.9 14.8H18.4C20.4 14.8 21.8 13.2 21.8 11.2C21.8 6.6 17.4 3 12 3Z"
        fill="#FFC800"
      />
      <circle cx="8" cy="11" r="1.7" fill="#FF4B4B" />
      <circle cx="11.2" cy="7.6" r="1.7" fill="#1CB0F6" />
      <circle cx="15.6" cy="8.2" r="1.7" fill="#58CC02" />
      <circle cx="17.8" cy="11.5" r="1.5" fill="#CE82FF" />
    </svg>
  );
}

export function IconPaw({ size = 14, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="6.5" cy="9.5" r="2.4" fill="#B59B7B" />
      <circle cx="12" cy="7" r="2.5" fill="#B59B7B" />
      <circle cx="17.5" cy="9.5" r="2.4" fill="#B59B7B" />
      <path d="M6.8 16.6C6.8 13.5 9.2 11.8 12 11.8C14.8 11.8 17.2 13.5 17.2 16.6C17.2 18.8 15.4 20 13.4 19.6C12.5 19.4 11.5 19.4 10.6 19.6C8.6 20 6.8 18.8 6.8 16.6Z" fill="#B59B7B" />
    </svg>
  );
}

export function IconSearch({ size = 18, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" stroke="#FFFFFF" strokeWidth="3" />
      <path d="M15.6 15.6L20.5 20.5" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}

export function IconHome({ size = 22, active = false }: { size?: number; active?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4.5 11.2L11.2 4.6C11.6 4.2 12.4 4.2 12.8 4.6L19.5 11.2C20.2 11.9 19.7 13 18.7 13H18V19C18 20.1 17.1 21 16 21H8C6.9 21 6 20.1 6 19V13H5.3C4.3 13 3.8 11.9 4.5 11.2Z"
        fill={active ? "#1CB0F6" : "#AFAFAF"}
      />
      <rect x="10" y="14.5" width="4" height="6.5" rx="2" fill={active ? "#DDF4FF" : "#E5E5E5"} />
    </svg>
  );
}

export function IconHistory({ size = 22, active = false }: { size?: number; active?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4.5" y="4" width="15" height="17" rx="3.5" fill={active ? "#1CB0F6" : "#AFAFAF"} />
      <rect x="8.5" y="2.5" width="7" height="3.5" rx="1.75" fill={active ? "#1899D6" : "#8C8C8C"} />
      <rect x="8" y="9.5" width="8" height="2.4" rx="1.2" fill="#FFFFFF" />
      <rect x="8" y="14" width="6" height="2.4" rx="1.2" fill="#FFFFFF" />
    </svg>
  );
}

export function IconStar({ size = 22, active = false }: { size?: number; active?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.2C12.5 3.2 12.9 3.5 13.1 3.9L15.3 8.4L20.2 9.1C21.1 9.2 21.5 10.4 20.8 11L17.3 14.5L18.1 19.4C18.3 20.3 17.3 21 16.5 20.6L12 18.2L7.5 20.6C6.7 21 5.7 20.3 5.9 19.4L6.7 14.5L3.2 11C2.5 10.4 2.9 9.2 3.8 9.1L8.7 8.4L10.9 3.9C11.1 3.5 11.5 3.2 12 3.2Z"
        fill={active ? "#FFC800" : "#AFAFAF"}
      />
    </svg>
  );
}

export function IconBell({ size = 22, active = false }: { size?: number; active?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.5C8.5 3.5 6 6.2 6 9.8V14.2L4.4 16.5C3.9 17.2 4.4 18.2 5.3 18.2H18.7C19.6 18.2 20.1 17.2 19.6 16.5L18 14.2V9.8C18 6.2 15.5 3.5 12 3.5Z"
        fill={active ? "#FF9600" : "#AFAFAF"}
      />
      <circle cx="12" cy="19.5" r="2.2" fill={active ? "#CC7800" : "#8C8C8C"} />
    </svg>
  );
}

export function IconClock({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#DDF4FF" />
      <circle cx="12" cy="12" r="7.5" fill="#1CB0F6" />
      <path d="M12 7.5V12L15 13.8" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconCheck({ size = 16, color = "#FFFFFF" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5.5 12.5L10 17L18.5 7.5" stroke={color} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconClose({ size = 16, color = "#777777" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5" stroke={color} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function IconShuffle({ size = 17, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="#CE82FF" />
      <circle cx="8.8" cy="8.8" r="1.6" fill="#FFFFFF" />
      <circle cx="15.2" cy="8.8" r="1.6" fill="#FFFFFF" />
      <circle cx="12" cy="12" r="1.6" fill="#FFFFFF" />
      <circle cx="8.8" cy="15.2" r="1.6" fill="#FFFFFF" />
      <circle cx="15.2" cy="15.2" r="1.6" fill="#FFFFFF" />
    </svg>
  );
}

export function IconShare({ size = 17, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 4V14.5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M7.5 8.5L12 4L16.5 8.5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 14.5V18C5 19.1 5.9 20 7 20H17C18.1 20 19 19.1 19 18V14.5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function IconDot({ color, size = 10 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <circle cx="6" cy="6" r="5" fill={color} />
    </svg>
  );
}

export function IconSparkle({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3C12.8 8.2 15.8 11.2 21 12C15.8 12.8 12.8 15.8 12 21C11.2 15.8 8.2 12.8 3 12C8.2 11.2 11.2 8.2 12 3Z"
        fill="#CE82FF"
      />
    </svg>
  );
}

export function IconMoon({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M20.2 14.6A8.5 8.5 0 0 1 9.4 3.8a8.5 8.5 0 1 0 10.8 10.8Z"
        fill="#6366F1"
        stroke="#4338CA"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="17" cy="6" r="1.2" fill="#A5B4FC" />
      <circle cx="20" cy="9" r="0.9" fill="#C7D2FE" />
    </svg>
  );
}

export function IconMoonLight({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M20.2 14.6A8.5 8.5 0 0 1 9.4 3.8a8.5 8.5 0 1 0 10.8 10.8Z"
        fill="#FFFFFF"
        stroke="rgba(255,255,255,0.9)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconSun({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="4.5" fill="#FFC800" stroke="#E5A400" strokeWidth="1.8" />
      <path
        d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6"
        stroke="#E5A400"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
