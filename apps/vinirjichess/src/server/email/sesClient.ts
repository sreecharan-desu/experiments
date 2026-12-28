import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

// SES identity for vinirjichess.org lives in us-east-1 (production access). DynamoDB stays on AWS_REGION.
const region = process.env.SES_REGION || "us-east-1";

function sesCredentials() {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  if (!accessKeyId || !secretAccessKey) return undefined;
  return { accessKeyId, secretAccessKey };
}

const ses = new SESClient({
  region,
  credentials: sesCredentials(),
});

export type SendHtmlEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  from?: string;
};

export async function sendHtmlEmail(input: SendHtmlEmailInput) {
  const from = input.from || process.env.AUTH_EMAIL_FROM || "noreply@vinirjichess.org";
  await ses.send(
    new SendEmailCommand({
      Source: from,
      Destination: { ToAddresses: [input.to] },
      Message: {
        Subject: { Data: input.subject, Charset: "UTF-8" },
        Body: {
          Html: { Data: input.html, Charset: "UTF-8" },
          Text: { Data: input.text, Charset: "UTF-8" },
        },
      },
    }),
  );
}
