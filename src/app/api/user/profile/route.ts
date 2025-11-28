import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request) {
    const session = await getServerSession(authOptions);

    if (!session || !session.user?.email) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    try {
        const { name } = await req.json();

        if (!name || typeof name !== 'string' || name.trim().length === 0) {
            return NextResponse.json({ message: "Invalid name" }, { status: 400 });
        }

        const updatedUser = await prisma.user.update({
            where: { email: session.user.email },
            data: { name: name.trim() },
        });

        return NextResponse.json({ message: "Profile updated", user: updatedUser });
    } catch (error) {
        console.error("Failed to update profile", error);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}
