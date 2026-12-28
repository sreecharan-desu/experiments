# Vinirji Chess — What to get from the client (Zoom call)

Use this while you guide them. They share screen. They click. They send keys in chat.

**Rule:** secrets go in Zoom private chat only — not WhatsApp groups.

**Current plan:** no Vercel yet. We run everything **locally**. Live games later go on **AWS Lightsail**.

---

## Start the call

Say:

> Share your screen. We will open Firebase and AWS. After each step, paste what I ask into Zoom chat.

Ask first:
1. Which email do you use for these accounts?

---

## Part 1 — Firebase (login)

**Open together:** https://console.firebase.google.com

### Get the website keys
1. Open the chess project.
2. Click the **gear** → **Project settings**.
3. Scroll to **Your apps**.
4. Click the **web app**.
5. Ask them to copy these 6 lines into Zoom chat:
   - apiKey
   - authDomain
   - projectId
   - storageBucket
   - messagingSenderId
   - appId

### Get the private admin file
1. Same page → open **Service accounts**.
2. Click **Generate new private key** → **Generate key**.
3. A file downloads — ask them to send it in Zoom chat.

Say:

> This file is private. Only send it to me here.

### Invite you
1. Gear → **Users and permissions**.
2. **Add member** → your email → role **Editor**.

**Tick when done**
- [ ] 6 website keys received
- [ ] private JSON file received
- [ ] invite sent to you

---

## Part 2 — AWS (database + credits + Lightsail)

**Open together:** https://console.aws.amazon.com

### Check account and region
1. Make sure this is the account with the **$1,100 credits**.
2. Top right → region **Asia Pacific (Mumbai)**.

### Check credit expiry
1. Search **Billing** → **Credits**.
2. Write down the **expiry date**.

### Make keys for you
1. Search **IAM** → **Users** → **Create user**.
2. Name: `vinirjichess-deploy`.
3. Attach **AmazonDynamoDBFullAccess**.
4. Create user → **Security credentials** → **Create access key**.
5. Choose **Application running outside AWS**.
6. Paste into Zoom chat:
   - Access key ID
   - Secret access key

Say:

> Download the CSV now. The secret is shown only once.

### Add Lightsail permission (important — there is NO ready-made Lightsail policy)
AWS does not show `AmazonLightsailFullAccess` in search. Create a custom policy:

1. IAM → left menu **Policies** → **Create policy**.
2. Open the **JSON** tab.
3. Delete the sample and paste this exactly:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["lightsail:*"],
      "Resource": "*"
    }
  ]
}
```

4. Next → Policy name: `LightsailFullAccessPolicy` → **Create policy**.
5. IAM → **Users** → `vinirjichess-deploy`.
6. Permissions → **Add permissions** → **Attach policies directly**.
7. Search `LightsailFullAccessPolicy` → tick it → **Add permissions**.

**Tick when done**
- [ ] Access key ID received
- [ ] Secret access key received
- [ ] DynamoDB permission
- [ ] Lightsail permission
- [ ] Mumbai region
- [ ] Credit expiry noted

---

## Part 3 — Vercel (skip for now)

Not needed yet. We test and run locally first.

Later (when ready to go public): invite you on Vercel and set the site link.

---

## Part 4 — Live games server = AWS Lightsail

**Our choice:** AWS Lightsail **2 GB / 2 vCPU** (~$10–12/month) on their AWS account, paid from credits. A 1 GB box OOMs mid-event; resizing drops every live board.

Say:

> Live tournament games need a small server that stays on 24/7. We will use AWS Lightsail on your account so it uses your credits. Free sleeping hosts can break live games.

After keys + Lightsail permission are ready, on your machine:

```bash
cd vinirjichess
npm run lightsail:setup
```

**Tick when done**
- [ ] Client agreed to Lightsail
- [ ] Lightsail IAM permission added
- [ ] `npm run lightsail:setup` succeeded (or scheduled)

---

## End of call — must have

- [ ] Firebase 6 keys
- [ ] Firebase private JSON (or already on your laptop)
- [ ] AWS access key + secret
- [ ] AWS Lightsail permission on `vinirjichess-deploy`
- [ ] AWS credit expiry date

---

## After the call — local full test

No Vercel needed:

```bash
cd vinirjichess
npm run up
```

That starts local DynamoDB + live game server + the website on your machine.

---

## If they ask why

> Firebase is for login. AWS is for the database, your free credits, and a small always-on Lightsail server for live games. We are testing everything locally first — no public website host yet.

---

## Quick notes

| Item | Value |
|---|---|
| Date | |
| Client email | |
| Firebase project | |
| AWS credit expiry | |
| Lightsail permission added? | |
| Still missing | |
