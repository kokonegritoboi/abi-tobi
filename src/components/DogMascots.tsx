"use client";

import React, { useState, useRef } from "react";

export type MascotMood = "happy" | "urgent" | "proud" | "sleepy" | "sick";

interface MascotProps {
  mood?: MascotMood;
  size?: number;
  className?: string;
  interactive?: boolean;
  showGrass?: boolean;
  onBark?: () => void;
  externalBarkKey?: number;
}

const ABI_BARKS = ["¡Yip! 🐾", "¡Guau!", "¿Y mis 60g?", "¡Tengo frío!", "¡Yip yip!"];
const TOBI_BARKS = ["¡Borf! 🐶", "¡Snort!", "¿Hay comida?", "¡No fui yo!", "¡Woof!"];

export function AbiMascot({
  mood = "happy",
  size = 96,
  className = "",
  interactive = false,
  showGrass = false,
  onBark,
}: MascotProps) {
  const [barking, setBarking] = useState(false);
  const [barkText, setBarkText] = useState("");
  const idxRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerBark = () => {
    if (!interactive) return;
    setBarkText(ABI_BARKS[idxRef.current % ABI_BARKS.length]);
    idxRef.current += 1;
    setBarking(true);
    onBark?.();
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setBarking(false), 950);
  };

  const isSick = mood === "sick";
  const isUrgent = mood === "urgent";

  return (
    <div
      className={`mascot-stage ${interactive ? "is-interactive" : ""} ${barking ? "is-barking" : ""} ${className}`}
      style={{ width: size, height: size }}
      onClick={interactive ? triggerBark : undefined}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? "Toca a Abi para que ladre" : "Abi la Chihuahua"}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                triggerBark();
              }
            }
          : undefined
      }
    >
      {barking && <span className="bark-bubble abi-bubble">{barkText}</span>}

      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`mascot-svg ${barking ? "anim-jump" : isUrgent || isSick ? "anim-wiggle" : "anim-idle"}`}
      >
        {/* Flat Duolingo grass bar */}
        {showGrass && (
          <g>
            <rect x="10" y="104" width="100" height="8" rx="4" fill="#58CC02" />
            <path d="M24 104 L20 96 L28 100 L32 94 L34 104 Z" fill="#58CC02" />
            <path d="M92 104 L95 97 L99 101 L103 95 L104 104 Z" fill="#58CC02" />
          </g>
        )}

        {/* Cute flat wagging tail */}
        <path
          d="M84 96 Q102 96 101 76"
          stroke="#E5B06C"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
          className={barking ? "tail-fast" : "tail-idle"}
        />

        {/* Flat blocky sitting Chihuahua body (pure flat color blocking, zero outlines) */}
        <path
          d="M42 74 H82 V98 C82 102 79 105 75 105 H49 C45 105 42 102 42 98 Z"
          fill="#F2C082"
        />
        {/* Flat chest patch */}
        <path d="M54 80 H70 V105 H54 Z" fill="#FFF0D6" />
        {/* Tiny flat front paws */}
        <rect x="44" y="98" width="13" height="7" rx="3.5" fill="#E5B06C" />
        <rect x="67" y="98" width="13" height="7" rx="3.5" fill="#E5B06C" />

        {/* Big flat Duolingo Chihuahua ears */}
        <g className={barking ? "ears-perk" : ""}>
          <path d="M26 42 C18 22 25 14 38 22 L50 38 Z" fill="#F2C082" />
          <path d="M29 38 C25 26 28 21 36 26 L44 37 Z" fill="#FFBEAB" />
          <path d="M94 42 C102 22 95 14 82 22 L70 38 Z" fill="#F2C082" />
          <path d="M91 38 C95 26 92 21 84 26 L76 37 Z" fill="#FFBEAB" />
        </g>

        {/* Flat rounded-square Chihuahua head */}
        <rect
          x="28"
          y="34"
          width="64"
          height="50"
          rx="18"
          fill={isSick ? "#B5E655" : "#F5C98E"}
        />
        {/* Lower face warm flat tint */}
        <path
          d="M28 58 H92 V66 C92 76 84 84 74 84 H46 C36 84 28 76 28 66 Z"
          fill="#F5C98E"
        />

        {/* Expressive Duolingo flat circular eyes (no stroke!) */}
        <g className={barking ? "" : "eye-blink"}>
          {mood === "sleepy" ? (
            <>
              <rect x="37" y="57" width="14" height="4" rx="2" fill="#3C3C3C" />
              <rect x="69" y="57" width="14" height="4" rx="2" fill="#3C3C3C" />
            </>
          ) : (
            <>
              <circle cx="45" cy="58" r="10.5" fill="#FFFFFF" />
              <circle cx="75" cy="58" r="10.5" fill="#FFFFFF" />
              {/* Slightly quirky Duolingo pupil placement */}
              <circle cx={barking ? "47" : "46"} cy="58" r="5" fill="#2B2E33" />
              <circle cx={barking ? "73" : "74"} cy="58" r="5" fill="#2B2E33" />
            </>
          )}
        </g>

        {/* Brows for urgent / sick */}
        {(isUrgent || isSick) && (
          <>
            <rect x="36" y="45" width="14" height="4" rx="2" transform="rotate(-14 36 45)" fill="#8F6337" />
            <rect x="70" y="42" width="14" height="4" rx="2" transform="rotate(14 70 42)" fill="#8F6337" />
          </>
        )}

        {/* Flat capsule nose */}
        <rect x="52" y="65" width="16" height="8" rx="4" fill="#3E4348" />

        {/* Flat mouth / pink tongue */}
        {barking ? (
          <>
            <rect x="53" y="75" width="14" height="10" rx="5" fill="#3E4348" />
            <path d="M56 80 H64 V86 C64 89 56 89 56 86 Z" fill="#FF7597" />
          </>
        ) : isSick ? (
          <path d="M53 79 Q60 74 67 79" stroke="#6B7A4B" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        ) : (
          <path d="M56 74 H66 V83 C66 87 56 87 56 83 Z" fill="#FF7597" />
        )}

        {/* Urgent flat sweat drop */}
        {isUrgent && (
          <path d="M101 44 C101 44 107 52 107 56 A6 6 0 1 1 95 56 C95 52 101 44 101 44 Z" fill="#1CB0F6" />
        )}

        {/* Proud sparkles */}
        {mood === "proud" && (
          <>
            <path d="M103 22 L106 28 L112 31 L106 34 L103 40 L100 34 L94 31 L100 28 Z" fill="#FFC800" />
            <circle cx="16" cy="52" r="4" fill="#58CC02" />
          </>
        )}

        {/* Flat green harness band */}
        <rect x="42" y="84" width="40" height="6" rx="3" fill="#58CC02" />
        <circle cx="62" cy="90" r="4.5" fill="#FFC800" />
      </svg>
    </div>
  );
}

export function TobiMascot({
  mood = "happy",
  size = 96,
  className = "",
  interactive = false,
  showGrass = false,
  onBark,
}: MascotProps) {
  const [barking, setBarking] = useState(false);
  const [barkText, setBarkText] = useState("");
  const idxRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerBark = () => {
    if (!interactive) return;
    setBarkText(TOBI_BARKS[idxRef.current % TOBI_BARKS.length]);
    idxRef.current += 1;
    setBarking(true);
    onBark?.();
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setBarking(false), 950);
  };

  const isSick = mood === "sick";
  const isUrgent = mood === "urgent";

  return (
    <div
      className={`mascot-stage ${interactive ? "is-interactive" : ""} ${barking ? "is-barking" : ""} ${className}`}
      style={{ width: size, height: size }}
      onClick={interactive ? triggerBark : undefined}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? "Toca a Tobi para que ladre" : "Tobi el Pug"}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                triggerBark();
              }
            }
          : undefined
      }
    >
      {barking && <span className="bark-bubble tobi-bubble">{barkText}</span>}

      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`mascot-svg ${barking ? "anim-jump" : isUrgent || isSick ? "anim-wiggle" : "anim-idle"}`}
      >
        {/* Flat Duolingo grass bar */}
        {showGrass && (
          <g>
            <rect x="10" y="104" width="100" height="8" rx="4" fill="#58CC02" />
            <path d="M20 104 L17 97 L24 100 L28 94 L30 104 Z" fill="#58CC02" />
            <path d="M90 104 L93 97 L97 101 L101 95 L103 104 Z" fill="#58CC02" />
          </g>
        )}

        {/* Cute flat curly pug cinnamon-roll tail on the left */}
        <g className={barking ? "tail-fast" : "tail-idle"}>
          <circle cx="22" cy="91" r="10" fill="#CE9A68" />
          <path d="M22 86 A5 5 0 1 0 26 93" stroke="#9B6B43" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </g>

        {/* Iconic chunky square-flat Pug body/head block (zero strokes!) */}
        <path
          d="M24 38 C24 31 30 26 37 26 H83 C90 26 96 31 96 38 V105 H24 Z"
          fill="#E8B788"
        />

        {/* Sick lime-green head tint (Duolingo style) */}
        {isSick && (
          <path
            d="M24 38 C24 31 30 26 37 26 H83 C90 26 96 31 96 38 V52 H24 Z"
            fill="#A6E04D"
            opacity="0.85"
          />
        )}

        {/* Flat dark espresso folded Pug ears sitting on top corners */}
        <g className={barking ? "ears-perk" : ""}>
          <path d="M24 47 C16 39 18 24 31 23 C38 22 42 26 42 26 L24 47 Z" fill="#2E221D" />
          <path d="M96 47 C104 39 102 24 89 23 C82 22 78 26 78 26 L96 47 Z" fill="#2E221D" />
        </g>

        {/* Minimal flat forehead wrinkles */}
        <rect x="51" y="33" width="18" height="3" rx="1.5" fill="#B58056" />
        <rect x="47" y="39" width="26" height="3" rx="1.5" fill="#B58056" />

        {/* Iconic flat dark Pug eye-goggle mask */}
        <rect x="31" y="45" width="58" height="8" rx="4" fill="#463329" />
        <path d="M32 49 H56 V59 C56 66 50 71 44 71 C37 71 32 66 32 59 Z" fill="#463329" />
        <path d="M64 49 H88 V59 C88 66 83 71 76 71 C70 71 64 66 64 59 Z" fill="#463329" />

        {/* Expressive half-moon sassy Pug eyes */}
        <g className={barking ? "" : "eye-blink"}>
          {mood === "sleepy" ? (
            <>
              <rect x="37" y="58" width="14" height="4" rx="2" fill="#E8B788" />
              <rect x="69" y="58" width="14" height="4" rx="2" fill="#E8B788" />
            </>
          ) : (
            <>
              <path d="M36 51 H53 V58 C53 63 49 67 44.5 67 C40 67 36 63 36 58 Z" fill="#FFFFFF" />
              <path d="M67 51 H84 V58 C84 63 80 67 75.5 67 C71 67 67 63 67 58 Z" fill="#FFFFFF" />
              {/* Pupils */}
              <path
                d={barking ? "M41 51 H49 V58 C49 61 41 61 41 58 Z" : "M43 51 H51 V57 C51 60 43 60 43 57 Z"}
                fill="#2E221D"
              />
              <path
                d={barking ? "M71 51 H79 V58 C79 61 71 61 71 58 Z" : "M69 51 H77 V57 C77 60 69 60 69 57 Z"}
                fill="#2E221D"
              />
            </>
          )}
        </g>

        {/* Flat dark velvety Pug snout & nose */}
        <circle cx="60" cy="65" r="11" fill="#463329" />
        <ellipse cx="60" cy="59" rx="5.5" ry="3.8" fill="#1E1613" />
        {/* Muzzle split line */}
        <path d="M60 62 V68 M60 68 Q56 72 53 71 M60 68 Q64 72 67 71" stroke="#1E1613" strokeWidth="2.5" strokeLinecap="round" fill="none" />

        {/* Barking open mouth / happy pink tongue */}
        {barking ? (
          <path d="M55 72 H65 V81 C65 85 55 85 55 81 Z" fill="#FF7597" />
        ) : mood === "proud" || mood === "happy" ? (
          <path d="M56 72 H64 V79 C64 82 56 82 56 79 Z" fill="#FF7597" />
        ) : (
          <>
            <rect x="53" y="79" width="14" height="2.8" rx="1.4" fill="#B58056" />
            <rect x="56" y="84" width="8" height="2.5" rx="1.2" fill="#B58056" />
          </>
        )}

        {/* Minimalist flat pug paws on the front (matching reference) */}
        <path d="M40 87 V94 M44 87 V94 M48 87 V94 M40 94 H48" stroke="#A6744C" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M72 87 V94 M76 87 V94 M80 87 V94 M72 94 H80" stroke="#A6744C" strokeWidth="2.8" strokeLinecap="round" />

        {/* Urgent flat sweat drop */}
        {isUrgent && (
          <path d="M104 38 C104 38 110 46 110 50 A6 6 0 1 1 98 50 C98 46 104 38 104 38 Z" fill="#1CB0F6" />
        )}

        {/* Proud sparkles */}
        {mood === "proud" && (
          <path d="M104 16 L107 22 L113 25 L107 28 L104 34 L101 28 L95 25 L101 22 Z" fill="#FFC800" />
        )}
      </svg>
    </div>
  );
}

export function MysteryMascot({ size = 54 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Sin dueño">
      <circle cx="40" cy="40" r="36" fill="#F3E5FF" />
      <circle cx="28" cy="30" r="6" fill="#CE82FF" />
      <circle cx="40" cy="24" r="6" fill="#CE82FF" />
      <circle cx="52" cy="30" r="6" fill="#CE82FF" />
      <path d="M26 48 C26 38 54 38 54 48 C54 57 46 60 40 58 C34 60 26 57 26 48 Z" fill="#A568CC" />
      <text x="40" y="54" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900">?</text>
    </svg>
  );
}
