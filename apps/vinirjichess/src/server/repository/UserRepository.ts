import type { UserProfile } from "@/server/types/User";

export interface IUserRepository {
  getUserByUsername(username: string): Promise<UserProfile | null>;
  getUserByUid(uid: string): Promise<UserProfile | null>;
  findByEmail(email: string): Promise<UserProfile | null>;
  listAll(): Promise<UserProfile[]>;
  saveUserWithUsername(user: UserProfile): Promise<void>;
  changeUsername(uid: string, from: string, to: string): Promise<void>;
  updateUser(user: UserProfile): Promise<void>;
  migrateUid(previousUid: string, user: UserProfile): Promise<void>;
}