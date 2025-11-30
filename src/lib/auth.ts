import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";

export const authOptions: NextAuthOptions = {
    adapter: PrismaAdapter(prisma),
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID || "",
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
        }),
    ],
    events: {
        createUser: async ({ user }) => {
            const ADJECTIVES = ['Pixel', 'Retro', '8-Bit', 'Arcade', 'Neon', 'Cyber', 'Mega', 'Super', 'Turbo', 'Laser'];
            const NOUNS = ['Ninja', 'Wizard', 'Racer', 'Gamer', 'Hero', 'Legend', 'Ghost', 'Bot', 'Pilot', 'Knight'];

            const randomName = `${ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]} ${NOUNS[Math.floor(Math.random() * NOUNS.length)]} ${Math.floor(Math.random() * 1000)}`;

            await prisma.user.update({
                where: { id: user.id },
                data: { name: randomName },
            });
        },
    },
    callbacks: {
        session: async ({ session, user }) => {
            if (session?.user) {
                session.user.id = user.id;
            }
            return session;
        },
    },
};
