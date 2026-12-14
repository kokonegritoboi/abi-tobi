"use client";

import React from "react";

export type MascotMood = "happy" | "urgent" | "proud" | "sleepy";

interface MascotProps {
  mood?: MascotMood;
  size?: number;
  className?: string;
}

export function AbiMascot({ mood = "happy", size = 96, className = "" }: MascotProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Abi la Chihuahua"
    >
      <path
        d="M36 44 L10 14 C8 11 12 7 16 9 L50 28 Z"
        fill="#E8A95B"
        stroke="#C58336"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M34 40 L17 19 L44 31 Z" fill="#FFB8C6" />
      <path
        d="M84 44 L110 14 C112 11 108 7 104 9 L70 28 Z"
        fill="#E8A95B"
        stroke="#C58336"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M86 40 L103 19 L76 31 Z" fill="#FFB8C6" />
      <rect x="26" y="28" width="68" height="66" rx="33" fill="#F4C078" stroke="#C58336" strokeWidth="3.5" />
      <ellipse cx="60" cy="48" rx="14" ry="18" fill="#FFF3D9" />
      <ellipse cx="38" cy="67" rx="7" ry="4.5" fill="#FF9EB5" opacity="0.7" />
      <ellipse cx="82" cy="67" rx="7" ry="4.5" fill="#FF9EB5" opacity="0.7" />
      {mood === "sleepy" ? (
        <>
          <path d="M39 58 Q46 64 53 58" stroke="#3B2A1E" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M67 58 Q74 64 81 58" stroke="#3B2A1E" strokeWidth="4" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <circle cx="46" cy="56" r="10.5" fill="#FFFFFF" stroke="#3B2A1E" strokeWidth="2.5" />
          <circle cx="74" cy="56" r="10.5" fill="#FFFFFF" stroke="#3B2A1E" strokeWidth="2.5" />
          <circle cx={mood === "urgent" ? "47" : "48"} cy="56" r="6" fill="#2B1F16" />
          <circle cx={mood === "urgent" ? "73" : "76"} cy="56" r="6" fill="#2B1F16" />
          <circle cx="50" cy="53" r="2.4" fill="#FFFFFF" />
          <circle cx="78" cy="53" r="2.4" fill="#FFFFFF" />
        </>
      )}
      {mood === "urgent" && (
        <>
          <path d="M36 44 L52 40" stroke="#9E6221" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M84 44 L68 40" stroke="#9E6221" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M98 44 C98 44 104 52 104 56 A6 6 0 1 1 92 56 C92 52 98 44 98 44 Z" fill="#1CB0F6" />
        </>
      )}
      {mood === "proud" && (
        <>
          <path d="M96 26 L99 32 L105 35 L99 38 L96 44 L93 38 L87 35 L93 32 Z" fill="#FFC800" />
          <path d="M18 52 L20 56 L24 58 L20 60 L18 64 L16 60 L12 58 L16 56 Z" fill="#58CC02" />
        </>
      )}
      <ellipse cx="60" cy="70" rx="14" ry="11" fill="#FFF3D9" />
      <ellipse cx="60" cy="66" rx="5.5" ry="4" fill="#3B2A1E" />
      {mood === "urgent" ? (
        <ellipse cx="60" cy="76" rx="5" ry="4" fill="#3B2A1E" />
      ) : (
        <>
          <path d="M53 73 Q60 80 67 73" stroke="#3B2A1E" strokeWidth="3" strokeLinecap="round" fill="none" />
          {mood === "proud" && <path d="M56 76 Q60 85 64 76 Z" fill="#FF6B8B" />}
        </>
      )}
      <path d="M38 92 Q60 100 82 92" stroke="#58CC02" strokeWidth="7" strokeLinecap="round" fill="none" />
      <circle cx="60" cy="99" r="6" fill="#FFC800" stroke="#E5A400" strokeWidth="2" />
    </svg>
  );
}

export function TobiMascot({ mood = "happy", size = 96, className = "" }: MascotProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Tobi el Pug"
    >
      <path
        d="M32 34 C16 32 10 48 16 62 C20 70 30 62 34 50 Z"
        fill="#3F342E"
        stroke="#261F1B"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M88 34 C104 32 110 48 104 62 C100 70 90 62 86 50 Z"
        fill="#3F342E"
        stroke="#261F1B"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect x="22" y="24" width="76" height="72" rx="34" fill="#E8CFA8" stroke="#BC9C6D" strokeWidth="3.5" />
      <path d="M48 36 Q60 40 72 36" stroke="#B69464" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M52 43 Q60 46 68 43" stroke="#B69464" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <ellipse cx="60" cy="70" rx="22" ry="17" fill="#473B35" />
      {mood === "sleepy" ? (
        <>
          <path d="M33 56 Q40 62 47 56" stroke="#261F1B" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M73 56 Q80 62 87 56" stroke="#261F1B" strokeWidth="4" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <circle cx="40" cy="56" r="11.5" fill="#FFFFFF" stroke="#261F1B" strokeWidth="2.5" />
          <circle cx="80" cy="56" r="11.5" fill="#FFFFFF" stroke="#261F1B" strokeWidth="2.5" />
          <circle cx={mood === "urgent" ? "41" : "42"} cy="56" r="6.5" fill="#201A17" />
          <circle cx={mood === "urgent" ? "79" : "78"} cy="56" r="6.5" fill="#201A17" />
          <circle cx="44" cy="53" r="2.6" fill="#FFFFFF" />
          <circle cx="80" cy="53" r="2.6" fill="#FFFFFF" />
        </>
      )}
      {mood === "urgent" && (
        <>
          <path d="M29 42 L45 39" stroke="#473B35" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M91 42 L75 39" stroke="#473B35" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M101 38 C101 38 107 46 107 50 A6 6 0 1 1 95 50 C95 46 101 38 101 38 Z" fill="#1CB0F6" />
        </>
      )}
      {mood === "proud" && (
        <>
          <path d="M98 18 L101 24 L107 27 L101 30 L98 36 L95 30 L89 27 L95 24 Z" fill="#FFC800" />
          <path d="M16 26 L18 30 L22 32 L18 34 L16 38 L14 34 L10 32 L14 30 Z" fill="#58CC02" />
        </>
      )}
      <ellipse cx="60" cy="64" rx="7" ry="4.5" fill="#1F1916" />
      {mood === "urgent" ? (
        <path d="M53 77 Q60 72 67 77" stroke="#E8CFA8" strokeWidth="3" strokeLinecap="round" fill="none" />
      ) : (
        <>
          <path d="M51 73 Q60 80 69 73" stroke="#E8CFA8" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M55 76 C55 86 65 86 65 76 Z" fill="#FF6B8B" stroke="#D94A6A" strokeWidth="1.5" />
        </>
      )}
      <path d="M36 94 Q60 102 84 94" stroke="#1CB0F6" strokeWidth="7" strokeLinecap="round" fill="none" />
      <circle cx="60" cy="101" r="6" fill="#FFC800" stroke="#E5A400" strokeWidth="2" />
    </svg>
  );
}

export function MysteryMascot({ size = 54 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Sin dueño">
      <circle cx="40" cy="40" r="36" fill="#F3E5FF" stroke="#CE82FF" strokeWidth="4" />
      <circle cx="28" cy="30" r="6" fill="#A568CC" />
      <circle cx="40" cy="24" r="6" fill="#A568CC" />
      <circle cx="52" cy="30" r="6" fill="#A568CC" />
      <path d="M26 48 C26 38 54 38 54 48 C54 57 46 60 40 58 C34 60 26 57 26 48 Z" fill="#A568CC" />
      <text x="40" y="54" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900">?</text>
    </svg>
  );
}
