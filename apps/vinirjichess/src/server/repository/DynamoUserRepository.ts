import type { IUserRepository } from "./UserRepository";
import type { UserProfile } from "../types/User";
import { DynamoService } from "../aws/dynamoService";

const USERS_TABLE = process.env.DDB_USERS_TABLE!;
const USERNAMES_TABLE = process.env.DDB_USERNAMES_TABLE!;

type UsernameRow = { username: string; uid: string };

export class DynamoUserRepository implements IUserRepository {
  async getUserByUid(uid: string) {
    return DynamoService.getItem<UserProfile>(USERS_TABLE, { uid });
  }

  async getUserByUsername(username: string) {
    const trimmed = username.trim();
    if (!trimmed) return null;
    const keys = [...new Set([trimmed.toLowerCase(), trimmed])];
    for (const key of keys) {
      const row = await DynamoService.getItem<UsernameRow>(USERNAMES_TABLE, { username: key });
      if (row?.uid) return this.getUserByUid(row.uid);
    }
    return null;
  }

  async findByEmail(email: string) {
    const normalised = email.trim().toLowerCase();
    const users = await DynamoService.scan<UserProfile>(USERS_TABLE);
    return users.find((u) => u.email?.toLowerCase() === normalised) ?? null;
  }

  async listAll() {
    return DynamoService.scan<UserProfile>(USERS_TABLE);
  }

  async saveUserWithUsername(user: UserProfile) {
    await DynamoService.transactWrite([
      { Put: { TableName: USERS_TABLE, Item: user, ConditionExpression: "attribute_not_exists(uid)" } },
      {
        Put: {
          TableName: USERNAMES_TABLE,
          Item: { username: user.username, uid: user.uid },
          ConditionExpression: "attribute_not_exists(username)",
        },
      },
    ]);
  }

  async changeUsername(uid: string, from: string, to: string) {
    if (from === to) return;
    await DynamoService.transactWrite([
      { Delete: { TableName: USERNAMES_TABLE, Key: { username: from } } },
      {
        Put: {
          TableName: USERNAMES_TABLE,
          Item: { username: to, uid },
          ConditionExpression: "attribute_not_exists(username)",
        },
      },
      {
        Update: {
          TableName: USERS_TABLE,
          Key: { uid },
          UpdateExpression: "SET username = :u",
          ExpressionAttributeValues: { ":u": to },
        },
      },
    ]);
  }

  async updateUser(user: UserProfile) {
    await DynamoService.putItem(USERS_TABLE, user);
  }

  async migrateUid(previousUid: string, user: UserProfile) {
    if (previousUid === user.uid) {
      await this.updateUser(user);
      return;
    }

    await DynamoService.transactWrite([
      { Put: { TableName: USERS_TABLE, Item: user } },
      { Delete: { TableName: USERS_TABLE, Key: { uid: previousUid } } },
      {
        Put: {
          TableName: USERNAMES_TABLE,
          Item: { username: user.username, uid: user.uid },
        },
      },
    ]);
  }
}