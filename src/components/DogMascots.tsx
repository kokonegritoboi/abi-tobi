"use client";

import React, { useState, useRef } from "react";
import { COAT_PALETTES, DEFAULT_DOG_AVATARS, DogAvatarConfig } from "@/lib/types";

export type MascotMood = "happy" | "urgent" | "proud" | "sleepy" | "sick";

interface DogAvatarProps {
  config?: DogAvatarConfig;
  dogName?: string;
  mood?: MascotMood;
  size?: number;
  className?: string;
  interactive?: boolean;
  showGrass?: boolean;
  onBark?: () => void;
}

const BARK_LINES: Record<string, string[]> = {
  agudo: ["¡Yip! 🐾", "¡Guau!", "¡Yip yip!", "¿Premio?", "¡Hola!"],
  grave: ["¡Borf! 🐶", "¡Snort!", "¿Comida?", "¡No fui yo!", "¡Woof!"],
  mediano: ["¡Guau! 🐾", "¡Arf!", "¡Vamos!", "¡Holi!", "¡Woof!"],
};

export function DogAvatar({
  config = DEFAULT_DOG_AVATARS.abi,
  dogName = "Perrito",
  mood = "happy",
  size = 96,
  className = "",
  interactive = false,
  showGrass = false,
  onBark,
}: DogAvatarProps) {
  const [barking, setBarking] = useState(false);
  const [barkText, setBarkText] = useState("");
  const idxRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pal = COAT_PALETTES[config.coat] || COAT_PALETTES.fawn;
  const isSick = mood === "sick";
  const isUrgent = mood === "urgent";
  const isDarkCoat = config.coat === "negro" || config.coat === "chocolate";
  const maskColor = isDarkCoat ? "#1B191C" : "#463329";
  const earDark = config.marking === "mascara" ? "#2E221D" : pal.dark;

  const triggerBark = () => {
    if (!interactive) return;
    const pool = BARK_LINES[config.bark] || BARK_LINES.mediano;
    setBarkText(pool[idxRef.current % pool.length]);
    idxRef.current += 1;
    setBarking(true);
    onBark?.();
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setBarking(false), 950);
  };

  // Eye coordinates adapted per breed
  const eyeY = config.breed === "largo" ? 45 : config.breed === "orejon" ? 50 : 56;
  const eyeLeftX = config.breed === "largo" ? 50 : 45;
  const eyeRightX = config.breed === "largo" ? 70 : 75;

  const renderEyes = () => {
    if (mood === "sleepy") {
      return (
        <>
          <rect x={eyeLeftX - 7} y={eyeY} width="14" height="4" rx="2" fill={isDarkCoat ? "#E5E5E5" : "#3C3C3C"} />
          <rect x={eyeRightX - 7} y={eyeY} width="14" height="4" rx="2" fill={isDarkCoat ? "#E5E5E5" : "#3C3C3C"} />
        </>
      );
    }
    if (config.eyes === "feliz") {
      return (
        <>
          <path d={`M${eyeLeftX - 7} ${eyeY + 3} Q${eyeLeftX} ${eyeY - 6} ${eyeLeftX + 7} ${eyeY + 3}`} stroke={isDarkCoat ? "#FFFFFF" : "#2E221D"} strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d={`M${eyeRightX - 7} ${eyeY + 3} Q${eyeRightX} ${eyeY - 6} ${eyeRightX + 7} ${eyeY + 3}`} stroke={isDarkCoat ? "#FFFFFF" : "#2E221D"} strokeWidth="4" strokeLinecap="round" fill="none" />
        </>
      );
    }
    if (config.eyes === "puntitos") {
      return (
        <>
          <rect x={eyeLeftX - 4} y={eyeY - 6} width="8" height="13" rx="4" fill={isDarkCoat ? "#FFFFFF" : "#4A3B32"} />
          <rect x={eyeRightX - 4} y={eyeY - 6} width="8" height="13" rx="4" fill={isDarkCoat ? "#FFFFFF" : "#4A3B32"} />
        </>
      );
    }
    if (config.eyes === "serio") {
      return (
        <>
          {config.marking === "mascara" && (
            <>
              <rect x={eyeLeftX - 13} y={eyeY - 9} width={eyeRightX - eyeLeftX + 26} height="8" rx="4" fill={maskColor} />
              <path d={`M${eyeLeftX - 12} ${eyeY - 5} H${eyeLeftX + 12} V${eyeY + 4} C${eyeLeftX + 12} ${eyeY + 11} ${eyeLeftX + 6} ${eyeY + 15} ${eyeLeftX} ${eyeY + 15} C${eyeLeftX - 7} ${eyeY + 15} ${eyeLeftX - 12} ${eyeY + 11} ${eyeLeftX - 12} ${eyeY + 4} Z`} fill={maskColor} />
              <path d={`M${eyeRightX - 12} ${eyeY - 5} H${eyeRightX + 12} V${eyeY + 4} C${eyeRightX + 12} ${eyeY + 11} ${eyeRightX + 6} ${eyeY + 15} ${eyeRightX} ${eyeY + 15} C${eyeRightX - 7} ${eyeY + 15} ${eyeRightX - 12} ${eyeY + 11} ${eyeRightX - 12} ${eyeY + 4} Z`} fill={maskColor} />
            </>
          )}
          <path d={`M${eyeLeftX - 9} ${eyeY - 4} H${eyeLeftX + 9} V${eyeY + 3} C${eyeLeftX + 9} ${eyeY + 8} ${eyeLeftX + 5} ${eyeY + 11} ${eyeLeftX} ${eyeY + 11} C${eyeLeftX - 5} ${eyeY + 11} ${eyeLeftX - 9} ${eyeY + 8} ${eyeLeftX - 9} ${eyeY + 3} Z`} fill="#FFFFFF" />
          <path d={`M${eyeRightX - 9} ${eyeY - 4} H${eyeRightX + 9} V${eyeY + 3} C${eyeRightX + 9} ${eyeY + 8} ${eyeRightX + 5} ${eyeY + 11} ${eyeRightX} ${eyeY + 11} C${eyeRightX - 5} ${eyeY + 11} ${eyeRightX - 9} ${eyeY + 8} ${eyeRightX - 9} ${eyeY + 3} Z`} fill="#FFFFFF" />
          <path d={`M${eyeLeftX - 3} ${eyeY - 4} H${eyeLeftX + 5} V${eyeY + 2} C${eyeLeftX + 5} ${eyeY + 5} ${eyeLeftX - 3} ${eyeY + 5} ${eyeLeftX - 3} ${eyeY + 2} Z`} fill="#241D1A" />
          <path d={`M${eyeRightX - 5} ${eyeY - 4} H${eyeRightX + 3} V${eyeY + 2} C${eyeRightX + 3} ${eyeY + 5} ${eyeRightX - 5} ${eyeY + 5} ${eyeRightX - 5} ${eyeY + 2} Z`} fill="#241D1A" />
        </>
      );
    }
    // Default "tierno" Duolingo big flat circular eyes
    return (
      <>
        <circle cx={eyeLeftX} cy={eyeY} r="9.8" fill="#FFFFFF" />
        <circle cx={eyeRightX} cy={eyeY} r="9.8" fill="#FFFFFF" />
        <circle cx={barking ? eyeLeftX + 2 : eyeLeftX + 1} cy={eyeY} r="4.8" fill="#2B2E33" />
        <circle cx={barking ? eyeRightX - 2 : eyeRightX - 1} cy={eyeY} r="4.8" fill="#2B2E33" />
      </>
    );
  };

  const renderAccessory = () => {
    const collarY = config.breed === "largo" ? 76 : 84;
    if (config.accessory === "collar_verde") {
      return (
        <g>
          <rect x="40" y={collarY} width="40" height="7" rx="3.5" fill="#58CC02" />
          <circle cx="60" cy={collarY + 7} r="5" fill="#FFC800" />
        </g>
      );
    }
    if (config.accessory === "collar_azul") {
      return (
        <g>
          <rect x="40" y={collarY} width="40" height="7" rx="3.5" fill="#1CB0F6" />
          <circle cx="60" cy={collarY + 7} r="5" fill="#FFC800" />
        </g>
      );
    }
    if (config.accessory === "collar_rojo") {
      return (
        <g>
          <rect x="40" y={collarY} width="40" height="8" rx="3" fill="#FF4B4B" />
          <circle cx="60" cy={collarY + 8} r="5.5" fill="#FFC800" />
        </g>
      );
    }
    if (config.accessory === "bufanda") {
      return (
        <g>
          <rect x="34" y={collarY - 2} width="52" height="10" rx="5" fill="#FF4B4B" />
          <rect x="44" y={collarY - 2} width="8" height="10" fill="#FFC800" />
          <rect x="68" y={collarY - 2} width="8" height="10" fill="#FFC800" />
          <rect x="68" y={collarY + 4} width="10" height="16" rx="4" fill="#FF4B4B" />
        </g>
      );
    }
    if (config.accessory === "mono") {
      return (
        <g transform="translate(60, 86)">
          <path d="M-12 -5 L0 0 L-12 5 Z" fill="#FF7597" />
          <path d="M12 -5 L0 0 L12 5 Z" fill="#FF7597" />
          <circle cx="0" cy="0" r="3.8" fill="#E04F76" />
        </g>
      );
    }
    if (config.accessory === "lentes") {
      return (
        <g>
          <rect x={eyeLeftX - 13} y={eyeY - 8} width="24" height="15" rx="5" fill="#23272D" />
          <rect x={eyeRightX - 11} y={eyeY - 8} width="24" height="15" rx="5" fill="#23272D" />
          <rect x={eyeLeftX + 10} y={eyeY - 4} width={eyeRightX - eyeLeftX - 20} height="4" fill="#23272D" />
          <path d={`M${eyeLeftX - 9} ${eyeY - 4} L${eyeLeftX - 2} ${eyeY + 3}`} stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
          <path d={`M${eyeRightX - 7} ${eyeY - 4} L${eyeRightX} ${eyeY + 3}`} stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
        </g>
      );
    }
    if (config.accessory === "sombrero") {
      return (
        <g transform="translate(60, 26) rotate(8)">
          <path d="M-16 0 C-16 -16 16 -16 16 0 Z" fill="#F4A442" />
          <rect x="-42" y="-3" width="84" height="10" rx="5" fill="#FF4B4B" />
          <rect x="-40" y="2" width="80" height="5" rx="2.5" fill="#58CC02" />
          <circle cx="-30" cy="8" r="3.2" fill="#FFC800" />
          <circle cx="-15" cy="8" r="3.2" fill="#FFC800" />
          <circle cx="0" cy="8" r="3.2" fill="#FFC800" />
          <circle cx="15" cy="8" r="3.2" fill="#FFC800" />
          <circle cx="30" cy="8" r="3.2" fill="#FFC800" />
        </g>
      );
    }
    return null;
  };

  return (
    <div
      className={`mascot-stage ${interactive ? "is-interactive" : ""} ${barking ? "is-barking" : ""} ${className}`}
      style={{ width: size, height: size }}
      onClick={interactive ? triggerBark : undefined}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `Toca a ${dogName} para que ladre` : dogName}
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
      {barking && (
        <span className={`bark-bubble ${config.bark === "grave" ? "tobi-bubble" : "abi-bubble"}`}>
          {barkText}
        </span>
      )}

      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`mascot-svg ${barking ? "anim-jump" : isUrgent || isSick ? "anim-wiggle" : "anim-idle"}`}
      >
        {/* Flat Duolingo grass ground bar */}
        {showGrass && (
          <g>
            <rect x="8" y="104" width="104" height="8" rx="4" fill="#58CC02" />
            <path d="M22 104 L18 96 L26 100 L30 94 L32 104 Z" fill="#58CC02" />
            <path d="M90 104 L93 97 L97 101 L101 95 L102 104 Z" fill="#58CC02" />
          </g>
        )}

        {/* ===== BREED 1: CHIHUAHUA ===== */}
        {config.breed === "chihuahua" && (
          <g>
            <path d="M84 96 Q102 96 101 76" stroke={pal.dark} strokeWidth="8" strokeLinecap="round" fill="none" className={barking ? "tail-fast" : "tail-idle"} />
            <path d="M42 74 H82 V98 C82 102 79 105 75 105 H49 C45 105 42 102 42 98 Z" fill={pal.main} />
            {config.marking === "pecho_blanco" && <path d="M53 80 H71 V105 H53 Z" fill={pal.light} />}
            {config.marking === "manchas" && (
              <>
                <circle cx="48" cy="88" r="5" fill={pal.dark} />
                <circle cx="75" cy="92" r="4" fill={pal.dark} />
              </>
            )}
            <rect x="44" y="98" width="13" height="7" rx="3.5" fill={pal.dark} />
            <rect x="67" y="98" width="13" height="7" rx="3.5" fill={pal.dark} />
            <g className={barking ? "ears-perk" : ""}>
              <path d="M26 42 C18 22 25 14 38 22 L50 38 Z" fill={earDark} />
              <path d="M29 38 C25 26 28 21 36 26 L44 37 Z" fill={pal.earInner} />
              <path d="M94 42 C102 22 95 14 82 22 L70 38 Z" fill={earDark} />
              <path d="M91 38 C95 26 92 21 84 26 L76 37 Z" fill={pal.earInner} />
            </g>
            <rect x="28" y="34" width="64" height="50" rx="18" fill={isSick ? "#B5E655" : pal.main} />
            <path d="M28 58 H92 V66 C92 76 84 84 74 84 H46 C36 84 28 76 28 66 Z" fill={pal.main} />
            {config.marking === "mascara" && <ellipse cx="60" cy="69" rx="16" ry="11" fill={maskColor} />}
            {config.marking === "bicolor" && (
              <>
                <circle cx="45" cy="44" r="4" fill="#F4A460" />
                <circle cx="75" cy="44" r="4" fill="#F4A460" />
                <ellipse cx="60" cy="70" rx="14" ry="9" fill="#F4A460" />
              </>
            )}
          </g>
        )}

        {/* ===== BREED 2: PUG ===== */}
        {config.breed === "pug" && (
          <g>
            <g className={barking ? "tail-fast" : "tail-idle"}>
              <circle cx="22" cy="91" r="10" fill={pal.dark} />
              <path d="M22 86 A5 5 0 1 0 26 93" stroke={pal.nose} strokeWidth="3.2" strokeLinecap="round" fill="none" />
            </g>
            <path d="M24 38 C24 31 30 26 37 26 H83 C90 26 96 31 96 38 V105 H24 Z" fill={pal.main} />
            {config.marking === "pecho_blanco" && <rect x="48" y="82" width="24" height="23" rx="10" fill={pal.light} />}
            {config.marking === "manchas" && (
              <>
                <circle cx="34" cy="84" r="6" fill={pal.dark} />
                <circle cx="86" cy="92" r="5" fill={pal.dark} />
              </>
            )}
            {isSick && <path d="M24 38 C24 31 30 26 37 26 H83 C90 26 96 31 96 38 V52 H24 Z" fill="#A6E04D" opacity="0.88" />}
            <g className={barking ? "ears-perk" : ""}>
              <path d="M24 47 C16 39 18 24 31 23 C38 22 42 26 42 26 L24 47 Z" fill={earDark} />
              <path d="M96 47 C104 39 102 24 89 23 C82 22 78 26 78 26 L96 47 Z" fill={earDark} />
            </g>
            <rect x="51" y="33" width="18" height="3" rx="1.5" fill={pal.dark} />
            <rect x="47" y="39" width="26" height="3" rx="1.5" fill={pal.dark} />
            <circle cx="60" cy="67" r="11.5" fill={config.marking === "mascara" ? maskColor : pal.dark} />
            {config.marking === "bicolor" && (
              <>
                <circle cx="45" cy="44" r="3.8" fill="#F4A460" />
                <circle cx="75" cy="44" r="3.8" fill="#F4A460" />
              </>
            )}
            <path d="M40 88 V95 M44 88 V95 M48 88 V95 M40 95 H48" stroke={pal.dark} strokeWidth="2.8" strokeLinecap="round" />
            <path d="M72 88 V95 M76 88 V95 M80 88 V95 M72 95 H80" stroke={pal.dark} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        )}

        {/* ===== BREED 3: OREJÓN (Beagle / Lab / Mestizo) ===== */}
        {config.breed === "orejon" && (
          <g>
            <path d="M30 98 Q14 92 18 74" stroke={pal.dark} strokeWidth="9" strokeLinecap="round" fill="none" className={barking ? "tail-fast" : "tail-idle"} />
            <path d="M32 68 H88 V98 C88 102 84 105 80 105 H40 C36 105 32 102 32 98 Z" fill={pal.main} />
            <ellipse cx="60" cy="92" rx="14" ry="13" fill={config.marking === "solido" ? pal.dark : pal.light} />
            <rect x="30" y="96" width="18" height="9" rx="4.5" fill={pal.dark} />
            <rect x="72" y="96" width="18" height="9" rx="4.5" fill={pal.dark} />
            {/* Long floppy ears */}
            <g className={barking ? "ears-perk" : ""}>
              <path d="M32 36 L14 60 C11 64 14 72 21 72 L34 64 Z" fill={earDark} />
              <path d="M88 36 L106 60 C109 64 106 72 99 72 L86 64 Z" fill={earDark} />
              {config.marking === "manchas" && (
                <>
                  <circle cx="22" cy="59" r="4" fill={pal.main} opacity="0.5" />
                  <circle cx="98" cy="59" r="4" fill={pal.main} opacity="0.5" />
                </>
              )}
            </g>
            <path d="M32 50 C32 32 44 24 60 24 C76 24 88 32 88 50 V72 H32 Z" fill={isSick ? "#B5E655" : pal.main} />
            {/* Fluffy cloud muzzle (like Duolingo dog reference!) */}
            <circle cx="49" cy="66" r="13" fill={config.marking === "mascara" ? maskColor : pal.light} />
            <circle cx="71" cy="66" r="13" fill={config.marking === "mascara" ? maskColor : pal.light} />
            <circle cx="44" cy="64" r="2" fill={pal.dark} opacity="0.5" />
            <circle cx="76" cy="64" r="2" fill={pal.dark} opacity="0.5" />
          </g>
        )}

        {/* ===== BREED 4: ESBELTO / LARGO (Terrier / Salchicha — image_cedee7 style!) ===== */}
        {config.breed === "largo" && (
          <g>
            <path d="M82 96 Q96 86 92 70" stroke={pal.dark} strokeWidth="7" strokeLinecap="round" fill="none" className={barking ? "tail-fast" : "tail-idle"} />
            {/* Sitting haunches */}
            <circle cx="42" cy="92" r="13" fill={pal.dark} />
            <circle cx="78" cy="92" r="13" fill={pal.dark} />
            {/* Tall vertical capsule body & head */}
            <path d="M40 42 C40 28 49 22 60 22 C71 22 80 28 80 42 V105 H40 Z" fill={isSick ? "#B5E655" : pal.main} />
            <rect x="40" y="54" width="40" height="51" fill={pal.main} />
            {config.marking === "pecho_blanco" && <rect x="50" y="76" width="20" height="29" rx="8" fill={pal.light} />}
            <g className={barking ? "ears-perk" : ""}>
              <path d="M40 34 L28 44 C26 48 30 56 36 54 L42 46 Z" fill={earDark} />
              <path d="M80 34 L92 44 C94 48 90 56 84 54 L78 46 Z" fill={earDark} />
            </g>
            {/* Rounded puffy muzzle */}
            <circle cx="51" cy="59" r="12" fill={config.marking === "mascara" ? maskColor : pal.light} />
            <circle cx="69" cy="59" r="12" fill={config.marking === "mascara" ? maskColor : pal.light} />
          </g>
        )}

        {/* ===== BREED 5: ESPONJOSO (Pomerania / Poodle) ===== */}
        {config.breed === "esponjoso" && (
          <g>
            <circle cx="94" cy="84" r="11" fill={pal.light} className={barking ? "tail-fast" : "tail-idle"} />
            <circle cx="42" cy="86" r="16" fill={pal.main} />
            <circle cx="78" cy="86" r="16" fill={pal.main} />
            <rect x="38" y="76" width="44" height="29" rx="12" fill={pal.main} />
            {config.marking === "pecho_blanco" && <circle cx="60" cy="92" r="12" fill={pal.light} />}
            <g className={barking ? "ears-perk" : ""}>
              <circle cx="32" cy="36" r="12" fill={earDark} />
              <circle cx="88" cy="36" r="12" fill={earDark} />
              <circle cx="32" cy="36" r="6" fill={pal.earInner} />
              <circle cx="88" cy="36" r="6" fill={pal.earInner} />
            </g>
            {/* Fluffy cloud head */}
            <circle cx="60" cy="40" r="22" fill={isSick ? "#B5E655" : pal.main} />
            <circle cx="38" cy="56" r="18" fill={pal.main} />
            <circle cx="82" cy="56" r="18" fill={pal.main} />
            <circle cx="60" cy="60" r="24" fill={pal.main} />
            {config.marking === "mascara" && <ellipse cx="60" cy="66" rx="15" ry="11" fill={maskColor} />}
          </g>
        )}

        {/* Eyes */}
        <g className={barking ? "" : "eye-blink"}>{renderEyes()}</g>

        {/* Brows for urgent / sick */}
        {(isUrgent || isSick) && (
          <>
            <rect x={eyeLeftX - 8} y={eyeY - 13} width="14" height="4" rx="2" transform={`rotate(-14 ${eyeLeftX - 8} ${eyeY - 13})`} fill={pal.nose} />
            <rect x={eyeRightX - 6} y={eyeY - 16} width="14" height="4" rx="2" transform={`rotate(14 ${eyeRightX - 6} ${eyeY - 16})`} fill={pal.nose} />
          </>
        )}

        {/* Nose */}
        <rect
          x="53"
          y={config.breed === "largo" ? 51 : 60}
          width="14"
          height="8"
          rx="4"
          fill={pal.nose}
        />

        {/* Mouth & Barking / Happy Pink Tongue */}
        {barking ? (
          <>
            <rect x="53" y={config.breed === "largo" ? 61 : 70} width="14" height="10" rx="5" fill="#2B2E33" />
            <path d={config.breed === "largo" ? "M56 66 H64 V72 C64 75 56 75 56 72 Z" : "M56 75 H64 V81 C64 84 56 84 56 81 Z"} fill="#FF7597" />
          </>
        ) : isSick ? (
          <path d="M53 76 Q60 70 67 76" stroke="#6B7A4B" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        ) : (
          <path
            d={config.breed === "largo" ? "M56 62 H64 V69 C64 72 56 72 56 69 Z" : "M56 71 H65 V79 C65 83 56 83 56 79 Z"}
            fill="#FF7597"
          />
        )}

        {/* Accessories */}
        {renderAccessory()}

        {/* Urgent sweat drop */}
        {isUrgent && (
          <path d="M104 40 C104 40 110 48 110 52 A6 6 0 1 1 98 52 C98 48 104 40 104 40 Z" fill="#1CB0F6" />
        )}

        {/* Proud star sparkle */}
        {mood === "proud" && (
          <path d="M104 18 L107 24 L113 27 L107 30 L104 36 L101 30 L95 27 L101 24 Z" fill="#FFC800" />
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
