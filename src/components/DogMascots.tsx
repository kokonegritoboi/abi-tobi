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
  agudo: ["¡Yip!", "¡Guau!", "¡Yip yip!", "¿Premio?", "¡Hola!"],
  grave: ["¡Borf!", "¡Snort!", "¿Comida?", "¡No fui yo!", "¡Woof!"],
  mediano: ["¡Guau!", "¡Arf!", "¡Vamos!", "¡Holi!", "¡Woof!"],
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
  const maskColor = isDarkCoat ? "#1B191C" : "#3B2D28";
  const earDark = config.marking === "mascara" ? "#2E2420" : pal.dark;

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

  const eyeY = config.breed === "largo" ? 45 : config.breed === "orejon" ? 50 : 56;
  const eyeLeftX = config.breed === "largo" ? 50 : 45;
  const eyeRightX = config.breed === "largo" ? 70 : 75;

  const renderEyes = () => {
    if (mood === "sleepy") {
      return (
        <>
          <rect x={eyeLeftX - 7} y={eyeY} width="14" height="4.2" rx="2.1" fill={isDarkCoat ? "#E5E5E5" : "#3C3C3C"} />
          <rect x={eyeRightX - 7} y={eyeY} width="14" height="4.2" rx="2.1" fill={isDarkCoat ? "#E5E5E5" : "#3C3C3C"} />
        </>
      );
    }
    if (config.eyes === "feliz") {
      return (
        <>
          <path
            d={`M${eyeLeftX - 7} ${eyeY + 3} Q${eyeLeftX} ${eyeY - 6} ${eyeLeftX + 7} ${eyeY + 3}`}
            stroke={isDarkCoat ? "#FFFFFF" : "#2E221D"}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M${eyeRightX - 7} ${eyeY + 3} Q${eyeRightX} ${eyeY - 6} ${eyeRightX + 7} ${eyeY + 3}`}
            stroke={isDarkCoat ? "#FFFFFF" : "#2E221D"}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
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
              <rect x={eyeLeftX - 13} y={eyeY - 9} width={eyeRightX - eyeLeftX + 26} height="9" rx="4.5" fill={maskColor} />
              <rect x={eyeLeftX - 12} y={eyeY - 6} width="24" height="21" rx="10" fill={maskColor} />
              <rect x={eyeRightX - 12} y={eyeY - 6} width="24" height="21" rx="10" fill={maskColor} />
            </>
          )}
          <rect x={eyeLeftX - 9} y={eyeY - 4} width="18" height="15" rx="7.5" fill="#FFFFFF" />
          <rect x={eyeRightX - 9} y={eyeY - 4} width="18" height="15" rx="7.5" fill="#FFFFFF" />
          {/* Soft flat eyelids */}
          <rect x={eyeLeftX - 10} y={eyeY - 8} width="20" height="7" rx="3.5" fill={config.marking === "mascara" ? maskColor : pal.main} />
          <rect x={eyeRightX - 10} y={eyeY - 8} width="20" height="7" rx="3.5" fill={config.marking === "mascara" ? maskColor : pal.main} />
          <circle cx={eyeLeftX + 1} cy={eyeY + 2} r="4.2" fill="#241D1A" />
          <circle cx={eyeRightX - 1} cy={eyeY + 2} r="4.2" fill="#241D1A" />
        </>
      );
    }
    // Default "tierno" Duolingo big flat circular eyes
    return (
      <>
        <circle cx={eyeLeftX} cy={eyeY} r="9.6" fill="#FFFFFF" />
        <circle cx={eyeRightX} cy={eyeY} r="9.6" fill="#FFFFFF" />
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
          <rect x="40" y={collarY} width="40" height="8" rx="4" fill="#FF4B4B" />
          <circle cx="60" cy={collarY + 8} r="5.5" fill="#FFC800" />
        </g>
      );
    }
    if (config.accessory === "bufanda") {
      return (
        <g>
          <rect x="34" y={collarY - 2} width="52" height="10" rx="5" fill="#FF4B4B" />
          <rect x="44" y={collarY - 2} width="8" height="10" rx="2" fill="#FFC800" />
          <rect x="68" y={collarY - 2} width="8" height="10" rx="2" fill="#FFC800" />
          <rect x="68" y={collarY + 4} width="10" height="16" rx="5" fill="#FF4B4B" />
        </g>
      );
    }
    if (config.accessory === "mono") {
      return (
        <g transform="translate(60, 86)">
          <rect x="-13" y="-5" width="12" height="10" rx="5" fill="#FF7597" />
          <rect x="1" y="-5" width="12" height="10" rx="5" fill="#FF7597" />
          <circle cx="0" cy="0" r="4" fill="#E04F76" />
        </g>
      );
    }
    if (config.accessory === "lentes") {
      return (
        <g>
          <rect x={eyeLeftX - 13} y={eyeY - 8} width="24" height="15" rx="6" fill="#23272D" />
          <rect x={eyeRightX - 11} y={eyeY - 8} width="24" height="15" rx="6" fill="#23272D" />
          <rect x={eyeLeftX + 10} y={eyeY - 4} width={eyeRightX - eyeLeftX - 20} height="4" rx="2" fill="#23272D" />
          <path d={`M${eyeLeftX - 8} ${eyeY - 3} L${eyeLeftX - 2} ${eyeY + 3}`} stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
          <path d={`M${eyeRightX - 6} ${eyeY - 3} L${eyeRightX} ${eyeY + 3}`} stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
        </g>
      );
    }
    if (config.accessory === "sombrero") {
      return (
        <g transform="translate(60, 26) rotate(8)">
          <rect x="-15" y="-15" width="30" height="20" rx="12" fill="#F4A442" />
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
        {/* Smooth rounded Duolingo grass ground bar (zero sharp zigzag points) */}
        {showGrass && (
          <g>
            <rect x="8" y="104" width="104" height="8" rx="4" fill="#58CC02" />
            <circle cx="24" cy="103" r="4.5" fill="#58CC02" />
            <circle cx="29" cy="101.5" r="3.5" fill="#58CC02" />
            <circle cx="94" cy="103" r="4.2" fill="#58CC02" />
            <circle cx="99" cy="101.5" r="3.2" fill="#58CC02" />
          </g>
        )}

        {/* ===== BREED 1: CHIHUAHUA (Abi — rounded leaf ears, zero sharp cuts) ===== */}
        {config.breed === "chihuahua" && (
          <g>
            {/* Rounded curved tail */}
            <path
              d="M81 96 Q98 95 97 78"
              stroke={pal.dark}
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
              className={barking ? "tail-fast" : "tail-idle"}
            />
            {/* Smooth rounded body */}
            <rect x="38" y="72" width="44" height="34" rx="16" fill={pal.main} />
            {config.marking === "pecho_blanco" && (
              <rect x="49" y="78" width="22" height="28" rx="11" fill={pal.light} />
            )}
            {config.marking === "manchas" && (
              <>
                <circle cx="46" cy="88" r="5" fill={pal.dark} />
                <circle cx="74" cy="92" r="4.2" fill={pal.dark} />
              </>
            )}
            {/* Soft rounded paws */}
            <rect x="40" y="97" width="15" height="9" rx="4.5" fill={pal.dark} />
            <rect x="65" y="97" width="15" height="9" rx="4.5" fill={pal.dark} />
            {/* Big rounded-leaf Chihuahua ears (capsule shapes, zero sharp tips) */}
            <g className={barking ? "ears-perk" : ""}>
              <rect x="19" y="14" width="22" height="36" rx="11" transform="rotate(-30 30 32)" fill={earDark} />
              <rect x="24" y="20" width="12" height="24" rx="6" transform="rotate(-30 30 32)" fill={pal.earInner} />
              <rect x="79" y="14" width="22" height="36" rx="11" transform="rotate(30 90 32)" fill={earDark} />
              <rect x="84" y="20" width="12" height="24" rx="6" transform="rotate(30 90 32)" fill={pal.earInner} />
            </g>
            {/* Smooth apple-dome rounded head */}
            <rect x="27" y="32" width="66" height="52" rx="24" fill={isSick ? "#B5E655" : pal.main} />
            {isSick && <rect x="27" y="54" width="66" height="30" rx="16" fill={pal.main} />}
            {config.marking === "mascara" && <ellipse cx="60" cy="68" rx="16" ry="11" fill={maskColor} />}
            {config.marking === "bicolor" && (
              <>
                <circle cx="45" cy="43" r="4" fill="#F4A460" />
                <circle cx="75" cy="43" r="4" fill="#F4A460" />
                <ellipse cx="60" cy="70" rx="14" ry="9" fill="#F4A460" />
              </>
            )}
          </g>
        )}

        {/* ===== BREED 2: PUG (Tobi — chunky rounded silhouette, soft folded ears, flat pill paws) ===== */}
        {config.breed === "pug" && (
          <g>
            {/* Curled Pug tail */}
            <g className={barking ? "tail-fast" : "tail-idle"}>
              <circle cx="23" cy="91" r="9.5" fill={pal.dark} />
              <path d="M23 86.5 A4.5 4.5 0 1 0 26.5 93" stroke={pal.nose} strokeWidth="3" strokeLinecap="round" fill="none" />
            </g>
            {/* Chunky rounded Pug body & head (generous corner radii, zero hard 90deg corners) */}
            <rect x="25" y="26" width="70" height="80" rx="24" fill={pal.main} />
            {config.marking === "pecho_blanco" && <rect x="46" y="80" width="28" height="26" rx="13" fill={pal.light} />}
            {config.marking === "manchas" && (
              <>
                <circle cx="35" cy="84" r="5.5" fill={pal.dark} />
                <circle cx="85" cy="90" r="5" fill={pal.dark} />
              </>
            )}
            {isSick && <rect x="25" y="26" width="70" height="30" rx="20" fill="#A6E04D" opacity="0.88" />}
            {/* Soft rounded folded-down dark Pug ears (no diagonal straight-line cuts) */}
            <g className={barking ? "ears-perk" : ""}>
              <rect x="16" y="24" width="21" height="28" rx="10.5" transform="rotate(20 26 38)" fill={earDark} />
              <rect x="83" y="24" width="21" height="28" rx="10.5" transform="rotate(-20 94 38)" fill={earDark} />
            </g>
            {/* Forehead wrinkle pills */}
            <rect x="51" y="33" width="18" height="3.2" rx="1.6" fill={pal.dark} />
            <rect x="47" y="39" width="26" height="3.2" rx="1.6" fill={pal.dark} />
            {/* Smooth rounded dark Pug muzzle */}
            <ellipse cx="60" cy="68" rx="14.5" ry="11.5" fill={config.marking === "mascara" ? maskColor : pal.dark} />
            {config.marking === "bicolor" && (
              <>
                <circle cx="45" cy="44" r="3.8" fill="#F4A460" />
                <circle cx="75" cy="44" r="3.8" fill="#F4A460" />
              </>
            )}
            {/* Clean flat rounded paws */}
            <rect x="35" y="94" width="17" height="12" rx="6" fill={pal.dark} />
            <rect x="68" y="94" width="17" height="12" rx="6" fill={pal.dark} />
          </g>
        )}

        {/* ===== BREED 3: OREJÓN (Beagle / Lab — smooth capsule floppy ears) ===== */}
        {config.breed === "orejon" && (
          <g>
            <path d="M30 98 Q14 92 18 74" stroke={pal.dark} strokeWidth="9" strokeLinecap="round" fill="none" className={barking ? "tail-fast" : "tail-idle"} />
            <rect x="32" y="64" width="56" height="42" rx="18" fill={pal.main} />
            <ellipse cx="60" cy="92" rx="14" ry="13" fill={config.marking === "solido" ? pal.dark : pal.light} />
            <rect x="30" y="96" width="18" height="10" rx="5" fill={pal.dark} />
            <rect x="72" y="96" width="18" height="10" rx="5" fill={pal.dark} />
            {/* Smooth rounded floppy ears */}
            <g className={barking ? "ears-perk" : ""}>
              <rect x="13" y="34" width="20" height="40" rx="10" transform="rotate(20 23 54)" fill={earDark} />
              <rect x="87" y="34" width="20" height="40" rx="10" transform="rotate(-20 97 54)" fill={earDark} />
              {config.marking === "manchas" && (
                <>
                  <circle cx="22" cy="58" r="4" fill={pal.main} opacity="0.5" />
                  <circle cx="98" cy="58" r="4" fill={pal.main} opacity="0.5" />
                </>
              )}
            </g>
            <rect x="32" y="24" width="56" height="50" rx="24" fill={isSick ? "#B5E655" : pal.main} />
            {/* Fluffy cloud muzzle */}
            <circle cx="49" cy="65" r="13" fill={config.marking === "mascara" ? maskColor : pal.light} />
            <circle cx="71" cy="65" r="13" fill={config.marking === "mascara" ? maskColor : pal.light} />
            <circle cx="44" cy="63" r="2" fill={pal.dark} opacity="0.5" />
            <circle cx="76" cy="63" r="2" fill={pal.dark} opacity="0.5" />
          </g>
        )}

        {/* ===== BREED 4: ESBELTO / LARGO (Terrier / Salchicha) ===== */}
        {config.breed === "largo" && (
          <g>
            <path d="M82 96 Q96 86 92 70" stroke={pal.dark} strokeWidth="7" strokeLinecap="round" fill="none" className={barking ? "tail-fast" : "tail-idle"} />
            <circle cx="42" cy="92" r="13" fill={pal.dark} />
            <circle cx="78" cy="92" r="13" fill={pal.dark} />
            <rect x="40" y="22" width="40" height="84" rx="20" fill={isSick ? "#B5E655" : pal.main} />
            {isSick && <rect x="40" y="54" width="40" height="52" rx="14" fill={pal.main} />}
            {config.marking === "pecho_blanco" && <rect x="50" y="76" width="20" height="30" rx="10" fill={pal.light} />}
            <g className={barking ? "ears-perk" : ""}>
              <rect x="26" y="31" width="15" height="24" rx="7.5" transform="rotate(24 33 43)" fill={earDark} />
              <rect x="79" y="31" width="15" height="24" rx="7.5" transform="rotate(-24 87 43)" fill={earDark} />
            </g>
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
            <rect x="38" y="76" width="44" height="30" rx="14" fill={pal.main} />
            {config.marking === "pecho_blanco" && <circle cx="60" cy="92" r="12" fill={pal.light} />}
            <g className={barking ? "ears-perk" : ""}>
              <circle cx="32" cy="36" r="12" fill={earDark} />
              <circle cx="88" cy="36" r="12" fill={earDark} />
              <circle cx="32" cy="36" r="6" fill={pal.earInner} />
              <circle cx="88" cy="36" r="6" fill={pal.earInner} />
            </g>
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

        {/* Smooth rounded Nose */}
        <rect
          x="53"
          y={config.breed === "largo" ? 51 : 60}
          width="14"
          height="8.5"
          rx="4.25"
          fill={pal.nose}
        />

        {/* Mouth & Barking / Happy Pink Tongue */}
        {barking ? (
          <>
            <rect x="53" y={config.breed === "largo" ? 61 : 70} width="14" height="10" rx="5" fill="#2B2E33" />
            <rect x="56" y={config.breed === "largo" ? 66 : 75} width="8" height="8" rx="4" fill="#FF7597" />
          </>
        ) : isSick ? (
          <path d="M53 76 Q60 70 67 76" stroke="#6B7A4B" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        ) : (
          <rect
            x="55.5"
            y={config.breed === "largo" ? 62 : 70.5}
            width="9"
            height="10.5"
            rx="4.5"
            fill="#FF7597"
          />
        )}

        {/* Accessories */}
        {renderAccessory()}

        {/* Urgent sweat drop */}
        {isUrgent && (
          <path d="M104 40 C104 40 110 48 110 52 A6 6 0 1 1 98 52 C98 48 104 40 104 40 Z" fill="#1CB0F6" />
        )}

        {/* Smooth curved proud sparkle */}
        {mood === "proud" && (
          <path d="M104 17 Q105.5 25 113 26.5 Q105.5 28 104 36 Q102.5 28 95 26.5 Q102.5 25 104 17 Z" fill="#FFC800" />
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
