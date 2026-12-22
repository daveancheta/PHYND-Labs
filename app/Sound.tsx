"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createFlightAudio, type FlightAudio } from "./flightAudio";

export const FlightSound = createContext<RefObject<FlightAudio | null> | null>(null);
export function FlightSoundProvider({ children }: { children: ReactNode }) {
  const mixerRef = useRef<FlightAudio | null>(null);
  return <FlightSound.Provider value={mixerRef}>{children}</FlightSound.Provider>;
}
export function Sound() {
  const mixerRef = useContext(FlightSound);
  const audio = useRef<AudioContext | null>(null);
  const [sound, setSound] = useState(false);
  useEffect(
    () => () => {
      mixerRef?.current?.dispose();
      void audio.current?.close();
      audio.current = null;
      if (mixerRef) mixerRef.current = null;
    },
    [mixerRef],
  );
  async function toggleSound() {
    if (!audio.current) {
      const context = (audio.current = new AudioContext());
      if (mixerRef) mixerRef.current = createFlightAudio(context);
      else {
        const buffer = context.createBuffer(
          1,
          context.sampleRate * 5,
          context.sampleRate,
        );
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) {
          samples[i] = Math.random() * 2 - 1;
        }
        const wind = context.createBufferSource();
        wind.buffer = buffer;
        wind.loop = true;
        const filter = context.createBiquadFilter();
        filter.frequency.value = 340;
        const gain = context.createGain();
        gain.gain.value = 0.32;
        wind.connect(filter).connect(gain).connect(context.destination);
        wind.start();
      }
    }
    if (sound) await audio.current.suspend();
    else await audio.current.resume();
    setSound(!sound);
  }

  return (
    <button className="sound" aria-pressed={sound} onClick={toggleSound}>
      <svg
        viewBox="0 0 26 24"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M2 10v4m5-8v12m5-15v18m5-14v10m5-8v6" />
      </svg>
      Sound {sound ? "on" : "off"}
    </button>
  );
}
