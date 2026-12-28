import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

const ddbEndpoint = process.env.DDB_ENDPOINT;
const isLocalDynamo =
  ddbEndpoint &&
  (ddbEndpoint.includes("localhost") || ddbEndpoint.includes("127.0.0.1"));

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || "ap-south-1",
  ...(isLocalDynamo && {
    endpoint: ddbEndpoint,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || "local",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "local",
    },
  }),
});

export const ddbDoc = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});