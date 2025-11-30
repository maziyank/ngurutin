"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { Trophy, Edit2, LogOut, Play, Save, X } from "lucide-react";

export default function Home() {
    const { data: session, status, update } = useSession();
    const router = useRouter();
    const [isEditing, setIsEditing] = useState(false);
    const [newName, setNewName] = useState("");
    const [saving, setSaving] = useState(false);
    const [userStats, setUserStats] = useState<{ totalScore: number } | null>(null);

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
        }
    }, [status, router]);

    useEffect(() => {
        if (session?.user?.name) {
            setNewName(session.user.name);
        }

        const fetchStats = async () => {
            try {
                const res = await fetch("/api/user/stats");
                if (res.ok) {
                    const data = await res.json();
                    setUserStats(data);
                }
            } catch (error) {
                console.error("Failed to fetch stats", error);
            }
        };

        if (session) {
            fetchStats();
        }
    }, [session]);

    const handleUpdateName = async () => {
        if (!newName.trim() || saving) return;
        setSaving(true);

        try {
            const res = await fetch("/api/user/update", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: newName }),
            });

            if (res.ok) {
                await update({ name: newName });
                setIsEditing(false);
            }
        } catch (error) {
            console.error("Failed to update name", error);
        } finally {
            setSaving(false);
        }
    };

    if (status === "loading") {
        return (
            <div className="min-h-screen bg-retro-dark flex items-center justify-center">
                <div className="text-white font-pixel text-xs animate-pulse">LOADING...</div>
            </div>
        );
    }

    if (!session) return null;

    return (
        <div className="min-h-screen bg-retro-dark flex flex-col items-center justify-center p-4 font-retro relative overflow-hidden">
            {/* Background Effects */}
            <div className="absolute inset-0 bg-[url('/grid.png')] opacity-10 pointer-events-none"></div>
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50"></div>
            <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent opacity-50"></div>

            <div className="max-w-md w-full z-10 space-y-8">
                {/* Title Section */}
                <div className="text-center space-y-2">
                    <h1 className="text-4xl md:text-6xl font-bold text-white font-pixel tracking-tighter text-yellow-400 drop-shadow-[4px_4px_0_rgba(0,0,0,1)]">
                        LOMBA NGURUTIN
                    </h1>
                    <p className="text-blue-300 font-pixel text-xs tracking-widest animate-pulse">
                        Tes wawasan kamu disini
                    </p>
                </div>

                {/* User Profile Card */}
                <div className="bg-black/40 backdrop-blur-sm p-6 pixel-border border-2 border-white/20">
                    <div className="flex flex-col items-center gap-4">
                        <div className="relative group">
                            {session.user?.image ? (
                                <img
                                    src={session.user.image}
                                    alt="Profile"
                                    className="w-20 h-20 border-4 border-white shadow-lg"
                                />
                            ) : (
                                <div className="w-20 h-20 bg-blue-500 border-4 border-white shadow-lg"></div>
                            )}
                            <div className="absolute -bottom-2 -right-2 bg-yellow-400 text-black text-[10px] font-bold px-2 py-1 font-pixel border-2 border-black">
                                P1
                            </div>
                        </div>

                        <div className="w-full text-center">
                            {isEditing ? (
                                <div className="flex items-center gap-2 justify-center">
                                    <input
                                        type="text"
                                        value={newName}
                                        onChange={(e) => setNewName(e.target.value)}
                                        className="bg-black border-2 border-white text-white px-2 py-1 font-pixel text-sm w-full max-w-[200px] focus:outline-none focus:border-yellow-400"
                                        autoFocus
                                    />
                                    <button
                                        onClick={handleUpdateName}
                                        disabled={saving}
                                        className="bg-green-500 p-1 hover:bg-green-400 border-2 border-black transition-colors"
                                    >
                                        <Save size={16} className="text-white" />
                                    </button>
                                    <button
                                        onClick={() => setIsEditing(false)}
                                        className="bg-red-500 p-1 hover:bg-red-400 border-2 border-black transition-colors"
                                    >
                                        <X size={16} className="text-white" />
                                    </button>
                                </div>
                            ) : (
                                <div className="flex items-center justify-center gap-2 group cursor-pointer" onClick={() => setIsEditing(true)}>
                                    <h2 className="text-2xl font-bold text-white font-pixel uppercase">
                                        {session.user?.name || "PLAYER"}
                                    </h2>
                                    <Edit2 size={20} className="text-blue-100 hover:text-blue-400" />
                                </div>
                            )}
                            <p className="text-yellow-400 text-sm font-pixel mt-2 font-bold">
                                {userStats ? `${userStats.totalScore} PTS` : "LOADING..."}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-4">
                    <Button
                        onClick={() => router.push("/solo")}
                        className="w-full py-6 text-xl bg-pixel-green hover:bg-green-500 text-white font-bold pixel-btn shadow-[4px_4px_0_rgba(0,0,0,0.5)] active:translate-y-1 active:shadow-none transition-all font-pixel flex items-center justify-center gap-3"
                    >
                        <Play size={24} className="fill-current" />
                        START GAME
                    </Button>

                    <button
                        onClick={() => signOut()}
                        className="w-full py-4 text-sm text-red-400 hover:text-red-300 font-pixel hover:bg-red-900/20 transition-colors flex items-center justify-center gap-2"
                    >
                        <LogOut size={16} />
                        LOGOUT
                    </button>
                </div>

                {/* Footer */}
                <div className="text-center text-gray-600 text-[10px] font-pixel">
                    © 2025 LOMBA NGURUTIN
                </div>
            </div>
        </div>
    );
}
