"use server"
import bcrypt from "bcrypt";
import { PrismaClient } from "../generated/prisma"

const client = new PrismaClient();
export async function signup(email: string, password: string) {
    try {
        const hashedPW = await bcrypt.hash(password, 4);
        const user = await client.user.create({
            data: {
                username: email.split("@")[0],
                email,
                password: hashedPW,
            },
            select: { id: true, username: true, email: true },
        })
        return {
            user,
            msg: "Successfully created user",
            success: true
        }
    } catch (e) {
        return {
            e,
            msg: "Failed to created user",
            success: false
        }
    }
}

export async function signin(email: string, password: string) {
    try {
        const user = await client.user.findUnique({
            where: {
                email,
            }
        })

        if (user && await bcrypt.compare(password, user.password)) {
            return {
                user: { id: user.id, username: user.username, email: user.email },
                success: true
            }
        }
        return {
            success: false,
            msg : "Invalid creds"
        }

    } catch (e) {
        return {
            e,
            msg: "Failed to signin!",
            success: false
        }
    }
}