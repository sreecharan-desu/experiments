import type { IUserRepository } from "../repository/UserRepository";
import type { UserProfile } from "../types/User";
import {
  validateEmail,
  validateName,
  validateOrganization,
  validateUsername,
  sanitizeString,
} from "@/lib/validation";
import { sanitizePhotoURL } from "@/lib/displayName";
import { isAvatarPackSrc } from "@/lib/avatarPack";
import { DEFAULT_RATING, MAX_NAME_LENGTH } from "@/lib/constants";
import { notifyPrefsOf } from "@/lib/pushSchedule";
import { HttpError } from "../httpError";
import { TeamService } from "./TeamService";
import { TournamentRepository } from "../repository/TournamentRepository";

export interface RegistrationDetails {
  name?: string;
  username?: string;
  organisation?: string;
  coach?: string;
  age?: number;
  gender?: string;
  photoURL?: string;
}

export type ProfileUpdates = RegistrationDetails & {
  username?: string;
  notify?: {
    tournaments?: boolean;
    games?: boolean;
    reengage?: boolean;
  };
};

export class UserService {
  private userRepo: IUserRepository;

  constructor(userRepo: IUserRepository) {
    this.userRepo = userRepo;
  }

  async getUser(uid: string) { return this.userRepo.getUserByUid(uid); }

  async getUserByUsername(username: string) {
    return this.userRepo.getUserByUsername(username);
  }

  /** Keep the Google photo on the Dynamo profile when Auth has one. */
  private async withAuthPhoto(user: UserProfile, picture?: string | null): Promise<UserProfile> {
    // Pack avatars are an explicit choice — never clobber them with Google Auth.
    if (isAvatarPackSrc(user.photoURL)) return user;
    const incoming = sanitizePhotoURL(picture);
    if (!incoming || incoming === user.photoURL) return user;
    const updated: UserProfile = { ...user, photoURL: incoming };
    await this.userRepo.updateUser(updated).catch(() => undefined);
    return updated;
  }

  /** Resolve profile by Firebase uid, falling back to email and linking migrated accounts. */
  async resolveUserForAuth(
    uid: string,
    email?: string | null,
    picture?: string | null,
  ): Promise<UserProfile | null> {
    const byUid = await this.userRepo.getUserByUid(uid);
    if (byUid) return this.withAuthPhoto(byUid, picture);

    if (!email) return null;

    const byEmail = await this.userRepo.findByEmail(email);
    if (!byEmail) return null;

    if (byEmail.uid === uid) return this.withAuthPhoto(byEmail, picture);

    const migrated: UserProfile = { ...byEmail, uid };
    const withPhoto = await this.withAuthPhoto(migrated, picture);
    await this.userRepo.migrateUid(byEmail.uid, withPhoto);
    return withPhoto;
  }

  async register(uid: string, email: string, details: RegistrationDetails): Promise<string> {
    const existing = await this.userRepo.getUserByUid(uid);
    if (existing) return existing.username;

    // Validate and sanitize email
    const emailValidation = validateEmail(email);
    if (!emailValidation.isValid) {
      throw new Error(emailValidation.error);
    }

    const existingByEmail = await this.userRepo.findByEmail(emailValidation.sanitized!);
    if (existingByEmail) {
      const linked: UserProfile = {
        ...existingByEmail,
        uid,
        photoURL: sanitizePhotoURL(details.photoURL) ?? existingByEmail.photoURL,
      };
      if (existingByEmail.uid !== uid) {
        await this.userRepo.migrateUid(existingByEmail.uid, linked);
      } else {
        await this.userRepo.updateUser(linked);
      }
      return linked.username;
    }

    // Sanitize profile details
    const sanitizedDetails: Partial<UserProfile> = {};

    if (details.name) {
      const nameValidation = validateName(details.name);
      if (!nameValidation.isValid) {
        throw new Error(nameValidation.error);
      }
      sanitizedDetails.name = nameValidation.sanitized;
    }

    if (details.organisation) {
      const orgValidation = validateOrganization(details.organisation);
      if (!orgValidation.isValid) {
        throw new Error(orgValidation.error);
      }
      sanitizedDetails.organisation = orgValidation.sanitized;
    }

    if (details.coach) {
      sanitizedDetails.coach = sanitizeString(details.coach, MAX_NAME_LENGTH);
    }

    if (details.age && typeof details.age === 'number') {
      sanitizedDetails.age = Math.max(5, Math.min(120, details.age)); // Age bounds
    }

    if (details.gender) {
      sanitizedDetails.gender = sanitizeString(details.gender, 20);
    }

    if (details.photoURL) {
      const photo = sanitizePhotoURL(details.photoURL);
      if (photo) sanitizedDetails.photoURL = photo;
    }

    const usernameValidation = validateUsername(String(details.username ?? ""));
    if (!usernameValidation.isValid || !usernameValidation.sanitized) {
      throw new HttpError(usernameValidation.error ?? "Username is required", 400);
    }
    const finalUsername = usernameValidation.sanitized;
    if (await this.userRepo.getUserByUsername(finalUsername)) {
      throw new HttpError("That username is already taken.", 409);
    }

    const newUser: UserProfile = {
      uid,
      email: emailValidation.sanitized!,
      username: finalUsername,
      ratings: {
        bullet: DEFAULT_RATING,
        blitz: DEFAULT_RATING,
        rapid: DEFAULT_RATING,
        classical: DEFAULT_RATING,
      },
      // Defaults keep required fields present when registration omits them.
      name: finalUsername,
      age: 0,
      gender: "",
      role: "student",
      ...sanitizedDetails,
      createdAt: new Date().toISOString()
    };

    await this.userRepo.saveUserWithUsername(newUser);
    return finalUsername;
  }

  async updateProfile(uid: string, updates: ProfileUpdates): Promise<UserProfile> {
    const current = await this.userRepo.getUserByUid(uid);
    if (!current) throw new Error("User not found");

    let username = current.username;
    if (updates.username && updates.username !== current.username) {
      username = await this.changeUsername(current, updates.username);
    }

    const updatedProfile: UserProfile = {
      ...current,
      username,
      name: updates.name !== undefined ? updates.name : current.name,
      age: updates.age !== undefined ? updates.age : current.age,
      gender: updates.gender !== undefined ? updates.gender : current.gender,
      organisation: updates.organisation !== undefined ? updates.organisation : current.organisation,
      coach: updates.coach !== undefined ? updates.coach : current.coach,
      photoURL:
        updates.photoURL !== undefined
          ? updates.photoURL || undefined
          : current.photoURL,
      notify: updates.notify
        ? { ...notifyPrefsOf(current.notify), ...updates.notify }
        : current.notify,
    };

    await this.userRepo.updateUser(updatedProfile);
    return updatedProfile;
  }

  async changeUsername(current: UserProfile, nextUsername: string): Promise<string> {
    if (nextUsername === current.username) return current.username;
    const taken = await this.userRepo.getUserByUsername(nextUsername);
    if (taken && taken.uid !== current.uid) {
      throw new HttpError("That username is taken.", 409);
    }
    try {
      await this.userRepo.changeUsername(current.uid, current.username, nextUsername);
    } catch (err) {
      const name = (err as { name?: string }).name;
      if (name === "TransactionCanceledException" || name === "ConditionalCheckFailedException") {
        throw new HttpError("That username is taken.", 409);
      }
      throw err;
    }
    await Promise.all([
      TeamService.syncUsername(current.uid, nextUsername),
      this.syncTournamentUsernames(current.uid, nextUsername),
    ]);
    return nextUsername;
  }

  private async syncTournamentUsernames(userId: string, username: string) {
    const entries = await TournamentRepository.listEntriesForUser(userId).catch(() => []);
    await Promise.all(entries.map((entry) => TournamentRepository.upsertEntry({ ...entry, username })));
  }

  async updateUser(user: UserProfile): Promise<void> {
    await this.userRepo.updateUser(user);
  }

  /** Hourly at most, so a busy session does not write the Users table on every request. */
  async touchLastActive(uid: string): Promise<void> {
    const user = await this.userRepo.getUserByUid(uid);
    if (!user) return;
    const prev = user.lastActiveAt ? new Date(user.lastActiveAt).getTime() : 0;
    if (Date.now() - prev < 60 * 60 * 1000) return;
    await this.userRepo.updateUser({ ...user, lastActiveAt: new Date().toISOString() });
  }

  async findByEmail(email: string): Promise<UserProfile | null> {
    return this.userRepo.findByEmail(email);
  }

  async listAll(): Promise<UserProfile[]> {
    return this.userRepo.listAll();
  }

  async setRoleByEmail(email: string, role: UserProfile["role"]): Promise<UserProfile> {
    return this.setRole(email, role);
  }

  async setRole(who: string, role: UserProfile["role"]): Promise<UserProfile> {
    const key = who.trim();
    if (!key) throw new Error("Username or email is required.");
    const user = key.includes("@")
      ? await this.findByEmail(key)
      : await this.userRepo.getUserByUsername(key);
    if (!user) throw new Error("No account with that username or email.");
    const updated = { ...user, role };
    await this.userRepo.updateUser(updated);
    return updated;
  }
}