'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface GameMusicProps {
    autoPlay?: boolean;
}

export const GameMusic: React.FC<GameMusicProps> = ({ autoPlay = true }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const audioContextRef = useRef<AudioContext | null>(null);
    const gainNodeRef = useRef<GainNode | null>(null);
    const scheduledNotesRef = useRef<number[]>([]);

    // Retro 8-bit melody pattern (frequencies in Hz)
    const melody = [
        { note: 523.25, duration: 0.2 }, // C5
        { note: 659.25, duration: 0.2 }, // E5
        { note: 783.99, duration: 0.2 }, // G5
        { note: 659.25, duration: 0.2 }, // E5
        { note: 523.25, duration: 0.2 }, // C5
        { note: 587.33, duration: 0.2 }, // D5
        { note: 659.25, duration: 0.4 }, // E5
        { note: 0, duration: 0.2 },      // Rest
        { note: 392.00, duration: 0.2 }, // G4
        { note: 493.88, duration: 0.2 }, // B4
        { note: 587.33, duration: 0.2 }, // D5
        { note: 493.88, duration: 0.2 }, // B4
        { note: 392.00, duration: 0.2 }, // G4
        { note: 440.00, duration: 0.2 }, // A4
        { note: 493.88, duration: 0.4 }, // B4
        { note: 0, duration: 0.2 },      // Rest
    ];

    const playNote = (frequency: number, startTime: number, duration: number, context: AudioContext, gainNode: GainNode) => {
        if (frequency === 0) return; // Rest

        // Create oscillator for square wave (retro sound)
        const oscillator = context.createOscillator();
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(frequency, startTime);

        // Create envelope for note
        const noteGain = context.createGain();
        noteGain.gain.setValueAtTime(0, startTime);
        noteGain.gain.linearRampToValueAtTime(0.3, startTime + 0.01);
        noteGain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);

        // Connect nodes
        oscillator.connect(noteGain);
        noteGain.connect(gainNode);

        // Schedule playback
        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
    };

    const playMelody = (context: AudioContext, gainNode: GainNode, startTime: number) => {
        let currentTime = startTime;

        melody.forEach((note) => {
            playNote(note.note, currentTime, note.duration, context, gainNode);
            currentTime += note.duration;
        });

        // Return the total duration of the melody
        return currentTime - startTime;
    };

    const startMusic = () => {
        if (!audioContextRef.current) {
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
            audioContextRef.current = new AudioContext();
            gainNodeRef.current = audioContextRef.current.createGain();
            gainNodeRef.current.gain.setValueAtTime(0.15, audioContextRef.current.currentTime);
            gainNodeRef.current.connect(audioContextRef.current.destination);
        }

        const context = audioContextRef.current;
        const gainNode = gainNodeRef.current!;

        // Resume context if suspended (browser autoplay policy)
        if (context.state === 'suspended') {
            context.resume();
        }

        const scheduleLoop = () => {
            const currentTime = context.currentTime;
            const melodyDuration = playMelody(context, gainNode, currentTime);

            // Schedule next loop
            const timeoutId = window.setTimeout(() => {
                if (isPlaying) {
                    scheduleLoop();
                }
            }, melodyDuration * 1000);

            scheduledNotesRef.current.push(timeoutId);
        };

        scheduleLoop();
        setIsPlaying(true);
    };

    const stopMusic = () => {
        // Clear all scheduled notes
        scheduledNotesRef.current.forEach(id => clearTimeout(id));
        scheduledNotesRef.current = [];

        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
            gainNodeRef.current = null;
        }

        setIsPlaying(false);
    };

    const toggleMute = () => {
        if (gainNodeRef.current) {
            const newMutedState = !isMuted;
            gainNodeRef.current.gain.setValueAtTime(
                newMutedState ? 0 : 0.15,
                audioContextRef.current!.currentTime
            );
            setIsMuted(newMutedState);
        }
    };

    useEffect(() => {
        if (autoPlay) {
            // Delay to allow user interaction (browser autoplay policy)
            const timer = setTimeout(() => {
                startMusic();
            }, 100);
            return () => clearTimeout(timer);
        }

        return () => {
            stopMusic();
        };
    }, [autoPlay]);

    return (
        <div className="fixed top-4 right-4 z-50">
            <button
                onClick={toggleMute}
                className="bg-black/50 hover:bg-black/70 text-white p-2 pixel-border transition-all"
                aria-label={isMuted ? "Unmute music" : "Mute music"}
            >
                {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
        </div>
    );
};
