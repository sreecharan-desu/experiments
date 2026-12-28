import { isDemoNoAuth } from "@/lib/demoMode";
import { ddbDoc } from "./dynamoClient";
import {
  BatchGetCommand,
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  TransactWriteCommand,
  UpdateCommand,
  type NativeAttributeValue,
  type TransactWriteCommandInput,
} from "@aws-sdk/lib-dynamodb";

function demoUnavailable(err: unknown): boolean {
  if (!isDemoNoAuth()) return false;
  const msg = err instanceof Error ? err.message : String(err);
  console.warn("[demo] Dynamo unavailable — returning empty:", msg);
  return true;
}

export const DynamoService = {
  // Fetch a single item by key
  async getItem<T>(tableName: string, key: object): Promise<T | null> {
    try {
      const result = await ddbDoc.send(new GetCommand({ TableName: tableName, Key: key }));
      return (result.Item as T) || null;
    } catch (err) {
      if (demoUnavailable(err)) return null;
      throw err;
    }
  },

  // Insert or overwrite an item
  async putItem(tableName: string, item: object) {
    try {
      return await ddbDoc.send(new PutCommand({ TableName: tableName, Item: item }));
    } catch (err) {
      if (demoUnavailable(err)) return undefined;
      throw err;
    }
  },

  // Insert item only if it doesn't exist (prevents duplicates)
  async putItemIfNotExists(tableName: string, item: object, keyAttribute: string) {
    try {
      return await ddbDoc.send(
        new PutCommand({
          TableName: tableName,
          Item: item,
          ConditionExpression: `attribute_not_exists(${keyAttribute})`,
        })
      );
    } catch (err) {
      if (demoUnavailable(err)) return undefined;
      throw err;
    }
  },

  // Remove a single item by key
  async deleteItem(tableName: string, key: object) {
    try {
      return await ddbDoc.send(new DeleteCommand({ TableName: tableName, Key: key }));
    } catch (err) {
      if (demoUnavailable(err)) return undefined;
      throw err;
    }
  },

  // Update item with atomic operation
  async updateItem(
    tableName: string,
    key: object,
    updateExpression: string,
    values: Record<string, unknown>,
    names?: Record<string, string>
  ) {
    try {
      return await ddbDoc.send(
        new UpdateCommand({
          TableName: tableName,
          Key: key,
          UpdateExpression: updateExpression,
          ...(Object.keys(values).length
            ? { ExpressionAttributeValues: values as Record<string, NativeAttributeValue> }
            : {}),
          ...(names && { ExpressionAttributeNames: names }),
        })
      );
    } catch (err) {
      if (demoUnavailable(err)) return undefined;
      throw err;
    }
  },

  // Query a table on its own partition key (no secondary index)
  async queryTable<T>(
    tableName: string,
    keyCondition: string,
    values: Record<string, unknown>,
    options?: { scanIndexForward?: boolean; limit?: number }
  ): Promise<T[]> {
    return queryPages<T>({
      TableName: tableName,
      KeyConditionExpression: keyCondition,
      ExpressionAttributeValues: values as Record<string, NativeAttributeValue>,
      ScanIndexForward: options?.scanIndexForward ?? true,
      limit: options?.limit,
    });
  },

  async query<T>(
    tableName: string,
    indexName: string,
    keyCondition: string,
    values: Record<string, unknown>,
    options?: {
      scanIndexForward?: boolean;
      limit?: number;
    }
  ): Promise<T[]> {
    return queryPages<T>({
      TableName: tableName,
      IndexName: indexName,
      KeyConditionExpression: keyCondition,
      ExpressionAttributeValues: values as Record<string, NativeAttributeValue>,
      ScanIndexForward: options?.scanIndexForward ?? false,
      limit: options?.limit,
    });
  },

  // Scan with optional filter (e.g. for Games by participant uid)
  async scan<T>(
    tableName: string,
    filter?: {
      expression: string;
      names?: Record<string, string>;
      values: Record<string, unknown>;
    }
  ) {
    return DynamoService.scanAll<T>(tableName, filter);
  },

  /** Paginated scan. Use this from cron jobs — a single page silently drops rows. */
  async scanAll<T>(
    tableName: string,
    filter?: {
      expression: string;
      names?: Record<string, string>;
      values: Record<string, unknown>;
    }
  ) {
    try {
      const items: T[] = [];
      let exclusiveStartKey: Record<string, NativeAttributeValue> | undefined;
      do {
        const result = await ddbDoc.send(
          new ScanCommand({
            TableName: tableName,
            ExclusiveStartKey: exclusiveStartKey,
            ...(filter && {
              FilterExpression: filter.expression,
              ExpressionAttributeValues: filter.values as Record<string, NativeAttributeValue>,
              ...(filter.names && { ExpressionAttributeNames: filter.names }),
            }),
          })
        );
        items.push(...((result.Items || []) as T[]));
        exclusiveStartKey = result.LastEvaluatedKey;
      } while (exclusiveStartKey);
      return items;
    } catch (err) {
      if (demoUnavailable(err)) return [];
      throw err;
    }
  },

  async getItems<T>(tableName: string, keys: object[]): Promise<T[]> {
    if (keys.length === 0) return [];
    try {
      const items: T[] = [];
      for (let i = 0; i < keys.length; i += 100) {
        let pending = keys.slice(i, i + 100) as Record<string, NativeAttributeValue>[];
        for (let attempt = 0; attempt < 5 && pending.length > 0; attempt += 1) {
          const result = await ddbDoc.send(
            new BatchGetCommand({
              RequestItems: { [tableName]: { Keys: pending } },
            }),
          );
          items.push(...((result.Responses?.[tableName] ?? []) as T[]));
          pending = (result.UnprocessedKeys?.[tableName]?.Keys ?? []) as Record<
            string,
            NativeAttributeValue
          >[];
          if (pending.length > 0) {
            await new Promise((resolve) => setTimeout(resolve, 40 * 2 ** attempt));
          }
        }
      }
      return items;
    } catch (err) {
      if (demoUnavailable(err)) return [];
      throw err;
    }
  },

  async count(tableName: string): Promise<number> {
    try {
      let total = 0;
      let exclusiveStartKey: Record<string, NativeAttributeValue> | undefined;
      do {
        const result = await ddbDoc.send(
          new ScanCommand({
            TableName: tableName,
            Select: "COUNT",
            ExclusiveStartKey: exclusiveStartKey,
          }),
        );
        total += result.Count ?? 0;
        exclusiveStartKey = result.LastEvaluatedKey;
      } while (exclusiveStartKey);
      return total;
    } catch (err) {
      if (demoUnavailable(err)) return 0;
      throw err;
    }
  },

  // Atomic transactions (Critical for unique usernames)
  async transactWrite(items: TransactWriteCommandInput["TransactItems"]) {
    try {
      return await ddbDoc.send(new TransactWriteCommand({ TransactItems: items }));
    } catch (err) {
      if (demoUnavailable(err)) return undefined;
      throw err;
    }
  },
};

async function queryPages<T>(input: {
  TableName: string;
  IndexName?: string;
  KeyConditionExpression: string;
  ExpressionAttributeValues: Record<string, NativeAttributeValue>;
  ScanIndexForward?: boolean;
  limit?: number;
}): Promise<T[]> {
  try {
    const items: T[] = [];
    let exclusiveStartKey: Record<string, NativeAttributeValue> | undefined;
    do {
      const remaining = input.limit ? input.limit - items.length : undefined;
      const result = await ddbDoc.send(
        new QueryCommand({
          TableName: input.TableName,
          ...(input.IndexName ? { IndexName: input.IndexName } : {}),
          KeyConditionExpression: input.KeyConditionExpression,
          ExpressionAttributeValues: input.ExpressionAttributeValues,
          ScanIndexForward: input.ScanIndexForward,
          ExclusiveStartKey: exclusiveStartKey,
          ...(remaining && remaining > 0 ? { Limit: remaining } : {}),
        }),
      );
      items.push(...((result.Items || []) as T[]));
      exclusiveStartKey = result.LastEvaluatedKey;
      if (input.limit && items.length >= input.limit) break;
    } while (exclusiveStartKey);
    return input.limit ? items.slice(0, input.limit) : items;
  } catch (err) {
    if (demoUnavailable(err)) return [];
    throw err;
  }
}