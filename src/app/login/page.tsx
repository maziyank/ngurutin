"use client";

import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
    const { data: session } = useSession();
    const router = useRouter();

    useEffect(() => {
        if (session) {
            router.push("/solo");
        }
    }, [session, router]);

    return (
        <div className="min-h-screen bg-retro-dark flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-md bg-white p-8 pixel-border shadow-pixel-lg">
                <div className="mb-8">
                    <Link href="/" className="text-gray-500 hover:text-black flex items-center gap-2 transition-colors font-pixel text-xs">
                        <ArrowLeft className="w-4 h-4" />
                        BACK TO HOME
                    </Link>
                </div>

                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-black mb-2 font-pixel tracking-tighter">WELCOME BACK</h1>
                    <p className="text-gray-500 font-retro text-xl">INSERT COIN TO CONTINUE</p>
                </div>

                <button
                    onClick={() => signIn("google")}
                    className="w-full bg-white text-black font-bold py-4 px-4 pixel-btn hover:bg-gray-100 transition-all flex items-center justify-center gap-3 font-pixel text-xs"
                >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path
                            fill="currentColor"
                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                            fill="currentColor"
                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                            fill="currentColor"
                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                        />
                        <path
                            fill="currentColor"
                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                        />
                    </svg>
                    SIGN IN WITH GOOGLE
                </button>
            </div>
        </div>
    );
}
