export type UserRole = "student" | "coach" | "admin";

export interface UserProfile {
    uid: string;
    username: string;
    email: string;
    ratings: {
        bullet: number;
        blitz: number;
        rapid: number;
        classical: number;
    };
    name: string;
    age: number;
    gender: string;
    organisation?: string;
    coach?: string;
    /** Google / OAuth profile image URL when available. */
    photoURL?: string;
    /** Absent on existing records; treated as "student" everywhere. */
    role?: UserRole;
    /** Separate from game ratings; starts at Level 1 (100) the first time you train. */
    puzzleRating?: number;
    createdAt: string;
    /** Missing fields default to on. Stored so a player can mute a channel. */
    notify?: {
        tournaments?: boolean;
        games?: boolean;
        reengage?: boolean;
    };
    /** Last time the signed-in app loaded this profile. Used for re-engage. */
    lastActiveAt?: string;
    /** Server-played engine seat. Never logs in; the live server moves for them. */
    isBot?: boolean;
}
