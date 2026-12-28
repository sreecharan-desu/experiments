/**
 * Local-only: one command for a 16-bot Swiss simulation.
 *
 *   npm run sim
 *
 * Marks the existing test roster as engine seats, reopens the team's event
 * from round 1, seats the bots, and joins the team leader so they get a board.
 */
import { UserService } from "../src/server/services/UserService.ts";
import { DynamoUserRepository } from "../src/server/repository/DynamoUserRepository.ts";
import { TeamService } from "../src/server/services/TeamService.ts";
import { TeamRepository } from "../src/server/repository/TeamRepository.ts";
import { TournamentService } from "../src/server/services/TournamentService.ts";
import { TournamentRepository } from "../src/server/repository/TournamentRepository.ts";

const LEADER_EMAIL = "o210008@rguktong.ac.in";

if (!process.env.DDB_ENDPOINT) {
  console.error(
    "Refusing to run: DDB_ENDPOINT is not set, which means this would write to real AWS.",
  );
  process.exit(1);
}

const userService = new UserService(new DynamoUserRepository());

const PLAYERS = [
  { name: "Arjun Mehta", slug: "arjunmehta", email: "arjun.mehta@vinirjichess.test", age: 14, rating: 1240 },
  { name: "Diya Sharma", slug: "diyasharma", email: "diya.sharma@vinirjichess.test", age: 13, rating: 1180 },
  { name: "Kabir Nair", slug: "kabirnair", email: "kabir.nair@vinirjichess.test", age: 15, rating: 1310 },
  { name: "Ananya Reddy", slug: "ananyareddy", email: "ananya.reddy@vinirjichess.test", age: 12, rating: 980 },
  { name: "Rohan Iyer", slug: "rohaniyer", email: "rohan.iyer@vinirjichess.test", age: 16, rating: 1410 },
  { name: "Meera Joshi", slug: "meerajoshi", email: "meera.joshi@vinirjichess.test", age: 14, rating: 1120 },
  { name: "Vikram Rao", slug: "vikramrao", email: "vikram.rao@vinirjichess.test", age: 15, rating: 1275 },
  { name: "Sana Patel", slug: "sanapatel", email: "sana.patel@vinirjichess.test", age: 13, rating: 1050 },
  { name: "Aditya Krishnan", slug: "adityakrishnan", email: "aditya.krishnan@vinirjichess.test", age: 16, rating: 1360 },
  { name: "Ishita Gupta", slug: "ishitagupta", email: "ishita.gupta@vinirjichess.test", age: 12, rating: 920 },
  { name: "Neil Fernandes", slug: "neilfernandes", email: "neil.fernandes@vinirjichess.test", age: 15, rating: 1195 },
  { name: "Priya Menon", slug: "priyamenon", email: "priya.menon@vinirjichess.test", age: 14, rating: 1288 },
  { name: "Harsh Vardhan", slug: "harshvardhan", email: "harsh.vardhan@vinirjichess.test", age: 16, rating: 1440 },
  { name: "Kavya Pillai", slug: "kavyapillai", email: "kavya.pillai@vinirjichess.test", age: 13, rating: 1015 },
  { name: "Yash Banerjee", slug: "yashbanerjee", email: "yash.banerjee@vinirjichess.test", age: 15, rating: 1220 },
  { name: "Tanvi Shah", slug: "tanvishah", email: "tanvi.shah@vinirjichess.test", age: 14, rating: 1090 },
];

function avatarFor(name) {
  const seed = encodeURIComponent(name.replace(/\s+/g, ""));
  return `https://api.dicebear.com/9.x/initials/svg?seed=${seed}&backgroundColor=171717&textColor=d9d10b`;
}

function ratingsFor(rapid) {
  return {
    bullet: Math.max(800, rapid - 40),
    blitz: Math.max(800, rapid - 20),
    rapid,
    classical: rapid + 15,
  };
}

const leader = await userService.findByEmail(LEADER_EMAIL);
if (!leader) {
  console.error(`${LEADER_EMAIL} has no profile yet. Sign in once, then rerun.`);
  process.exit(1);
}

const memberships = await TeamRepository.listTeamsForUser(leader.uid);
const teams = await TeamRepository.getMany(memberships.map((m) => m.teamId));
const team = teams.find((t) => t.leaderId === leader.uid) ?? teams[0];
if (!team) {
  console.error(`${LEADER_EMAIL} has not created a team yet.`);
  process.exit(1);
}

console.log(`Seating ${PLAYERS.length} bots on "${team.name}"`);

for (const player of PLAYERS) {
  const existing =
    (await userService.findByEmail(player.email)) || (await userService.getUser(`bot_${player.slug}`));

  let profile = existing;
  if (profile) {
    await userService.updateUser({
      ...profile,
      isBot: true,
      photoURL: profile.photoURL || avatarFor(player.name),
      ratings: profile.ratings?.rapid ? profile.ratings : ratingsFor(player.rating),
    });
    profile = await userService.getUser(profile.uid);
  } else {
    const uid = `bot_${player.slug}`;
    const username = `bot_${player.slug}`;
    try {
      await new DynamoUserRepository().saveUserWithUsername({
        uid,
        email: `${player.slug}@vinirjichess.bot`,
        username,
        name: player.name,
        age: player.age,
        gender: "prefer-not-to-say",
        organisation: "Vinirji Chess Academy",
        photoURL: avatarFor(player.name),
        role: "student",
        isBot: true,
        ratings: ratingsFor(player.rating),
        createdAt: new Date().toISOString(),
      });
    } catch {
      const already = await userService.getUser(uid);
      if (already) {
        await userService.updateUser({ ...already, isBot: true, ratings: ratingsFor(player.rating) });
      } else {
        throw new Error(`Could not create bot ${username}`);
      }
    }
    profile = await userService.getUser(uid);
  }

  if (!profile) throw new Error(`Missing profile for ${player.name}`);

  await TeamService.joinByInviteCode(profile, team.inviteCode, { approved: true });

  console.log(`✓ ${player.name}  bot  rapid ${profile.ratings?.rapid ?? player.rating}`);
}

const events = await TournamentService.listForTeam(team.teamId);
const tournament =
  events.find((t) => /tuesday rapid/i.test(t.name)) ??
  events.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

if (!tournament) {
  console.error("No tournament on this team yet. Create one, then rerun npm run sim.");
  process.exit(1);
}

const { nextRoundAt: _drop, ...rest } = tournament;
await TournamentRepository.deletePairings(tournament.tournamentId);
await TournamentRepository.deleteEntries(tournament.tournamentId);
// Open now so you can join and pair immediately.
const registrationStartsAt = new Date(Date.now() - 5_000);
const reset = await TournamentRepository.save({
  ...rest,
  status: "open",
  currentRound: 0,
  startsAt: registrationStartsAt.toISOString(),
  maxPlayers: Math.max(tournament.maxPlayers, PLAYERS.length + 2),
});
await TournamentRepository.setNextRoundAt(reset.tournamentId, null);

const enrolled = await TournamentService.enrollTeam(reset.tournamentId);
await TournamentService.join(leader, reset.tournamentId);
enrolled.joined += 1;

const pairings = await TournamentService.pairNextRound(reset.tournamentId);
const myBoard = pairings.find(
  (p) => p.whiteUserId === leader.uid || p.blackUserId === leader.uid,
);

const entries = await TournamentRepository.listEntries(reset.tournamentId);
const bots = await TeamService.listMembersPublic(team.teamId);
const botIds = new Set(bots.filter((m) => m.isBot).map((m) => m.userId));
for (const entry of entries) {
  if (entry.status !== "joined" || !botIds.has(entry.userId) || entry.isBot) continue;
  await TournamentRepository.upsertEntry({ ...entry, isBot: true });
}

const roster = await TeamService.listMembersPublic(team.teamId);
const botCount = roster.filter((m) => m.isBot).length;

const youPlay = myBoard
  ? myBoard.bye
    ? "you have the round-1 bye"
    : `you play ${myBoard.whiteUserId === leader.uid ? "white" : "black"} on board ${myBoard.boardNumber}`
  : "refresh the page to pair";

console.log(`
${team.name}
  ${botCount} playing bots  ·  ${enrolled.joined} on the field (including you)
  ${reset.name} reopened  ·  round 1 paired  ·  ${youPlay}
  http://localhost:3000/tournaments/${reset.tournamentId}
`);
