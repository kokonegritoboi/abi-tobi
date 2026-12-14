"use client";

import React, { useState } from "react";
import {
  ACCESSORY_OPTIONS,
  BARK_OPTIONS,
  BREED_OPTIONS,
  COAT_PALETTES,
  CoatColor,
  DogAvatarConfig,
  EYE_OPTIONS,
  MARKING_OPTIONS,
} from "@/lib/types";
import { DogAvatar } from "@/components/DogMascots";
import { IconCheck, IconClose, IconPalette, IconShuffle, IconSoundOn } from "@/components/DuoIcons";
import { playDogBark } from "@/lib/sound";

interface DogCustomizerModalProps {
  dogName: string;
  initialConfig: DogAvatarConfig;
  soundEnabled: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (config: DogAvatarConfig) => void;
}

export default function DogCustomizerModal({
  dogName,
  initialConfig,
  soundEnabled,
  saving,
  onClose,
  onSave,
}: DogCustomizerModalProps) {
  const [draft, setDraft] = useState<DogAvatarConfig>(initialConfig);
  const [section, setSection] = useState<"raza" | "color" | "cara" | "extra">("raza");

  const randomize = () => {
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const coats = Object.keys(COAT_PALETTES) as CoatColor[];
    const next: DogAvatarConfig = {
      breed: pick(BREED_OPTIONS).value,
      coat: pick(coats),
      marking: pick(MARKING_OPTIONS).value,
      eyes: pick(EYE_OPTIONS).value,
      accessory: pick(ACCESSORY_OPTIONS).value,
      bark: pick(BARK_OPTIONS).value,
    };
    setDraft(next);
    playDogBark(next.bark, soundEnabled);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet customizer-sheet" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h3 className="modal-title" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
            <IconPalette size={20} />
            <span>Personalizar a {dogName}</span>
          </h3>
          <div style={{ display: "flex", gap: 6 }}>
            <button type="button" className="icon-btn" onClick={randomize} title="Aleatorio" aria-label="Aleatorio">
              <IconShuffle size={18} />
            </button>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
              <IconClose size={16} />
            </button>
          </div>
        </div>

        {/* Live Interactive Preview Stage */}
        <div className="customizer-stage">
          <DogAvatar
            config={draft}
            dogName={dogName}
            mood="happy"
            size={132}
            interactive
            showGrass
            onBark={() => playDogBark(draft.bark, soundEnabled)}
          />
          <span className="tap-hint" style={{ marginTop: 4 }}>
            <IconSoundOn size={13} />
            <span>Toca a {dogName} para escuchar su ladrido</span>
          </span>
        </div>

        {/* Category Tabs */}
        <div className="chip-row" style={{ justifyContent: "space-between" }}>
          {(
            [
              ["raza", "Raza"],
              ["color", "Color"],
              ["cara", "Ojos"],
              ["extra", "Extra"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`chip ${section === key ? "active" : ""}`}
              style={{ flex: 1, textAlign: "center" }}
              onClick={() => setSection(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Section Content */}
        <div className="customizer-body">
          {section === "raza" && (
            <div className="option-grid-2">
              {BREED_OPTIONS.map((b) => (
                <button
                  key={b.value}
                  type="button"
                  className={`choice-tile ${draft.breed === b.value ? "selected" : ""}`}
                  onClick={() => setDraft((prev) => ({ ...prev, breed: b.value }))}
                >
                  <div>{b.label}</div>
                  <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.75, marginTop: 2 }}>{b.desc}</div>
                </button>
              ))}
            </div>
          )}

          {section === "color" && (
            <>
              <div className="day-group-title" style={{ marginTop: 0 }}>Pelaje</div>
              <div className="swatch-grid">
                {(Object.keys(COAT_PALETTES) as CoatColor[]).map((coatKey) => {
                  const p = COAT_PALETTES[coatKey];
                  return (
                    <button
                      key={coatKey}
                      type="button"
                      className={`swatch-btn ${draft.coat === coatKey ? "selected" : ""}`}
                      onClick={() => setDraft((prev) => ({ ...prev, coat: coatKey }))}
                    >
                      <span className="swatch-dot" style={{ background: p.main }} />
                      <span>{p.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="day-group-title">Manchas / Patrón</div>
              <div className="option-grid-2">
                {MARKING_OPTIONS.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    className={`choice-tile ${draft.marking === m.value ? "selected" : ""}`}
                    onClick={() => setDraft((prev) => ({ ...prev, marking: m.value }))}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {section === "cara" && (
            <>
              <div className="day-group-title" style={{ marginTop: 0 }}>Expresión de ojos</div>
              <div className="option-grid-2">
                {EYE_OPTIONS.map((e) => (
                  <button
                    key={e.value}
                    type="button"
                    className={`choice-tile ${draft.eyes === e.value ? "selected" : ""}`}
                    onClick={() => setDraft((prev) => ({ ...prev, eyes: e.value }))}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
              <div className="day-group-title">Ladrido al tocar</div>
              <div className="option-grid">
                {BARK_OPTIONS.map((bk) => (
                  <button
                    key={bk.value}
                    type="button"
                    className={`choice-tile ${draft.bark === bk.value ? "selected" : ""}`}
                    onClick={() => {
                      setDraft((prev) => ({ ...prev, bark: bk.value }));
                      playDogBark(bk.value, soundEnabled);
                    }}
                  >
                    {bk.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {section === "extra" && (
            <div className="option-grid-2">
              {ACCESSORY_OPTIONS.map((acc) => (
                <button
                  key={acc.value}
                  type="button"
                  className={`choice-tile ${draft.accessory === acc.value ? "selected" : ""}`}
                  onClick={() => setDraft((prev) => ({ ...prev, accessory: acc.value }))}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className="duo-btn duo-btn-green duo-btn-full"
          disabled={saving}
          onClick={() => onSave(draft)}
        >
          {saving ? (
            "Guardando..."
          ) : (
            <>
              <IconCheck size={16} color="#FFFFFF" />
              <span>Guardar a {dogName} para toda la casa</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
