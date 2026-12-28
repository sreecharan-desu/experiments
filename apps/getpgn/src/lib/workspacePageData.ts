import { redirect } from 'next/navigation';
import { isDevFeaturesEnabled } from '@/lib/security';
import { getSession, getCurrentUser, getPostAuthRedirectPath, hasBrokenSession } from '@/lib/session';
import { prisma } from '@/lib/db';
import { isProUser } from '@/lib/proAccess';
import { savedGameListSelect } from '@/lib/dbSelects';
import { SAVED_GAMES_INITIAL_PAGE_SIZE, buildSavedGamesWhere } from '@/lib/savedGamesQuery';
import { getReferralBonusNotice } from '@/lib/referralNotifications';

export type WorkspaceView = 'upload' | 'game' | 'account';

export async function loadWorkspacePageData() {
  let user = null;

  try {
    user = await getCurrentUser();
  } catch (err) {
    console.error('[Workspace] Failed to resolve current user:', err);
  }

  if (!user) {
    const session = await getSession();
    if (session) {
      const broken = await hasBrokenSession();
      if (broken) redirect('/auth/logout');
      redirect('/login?error=schema');
    }
    redirect('/login');
  }

  const postAuthPath = getPostAuthRedirectPath(user);
  if (postAuthPath !== '/dashboard') {
    redirect(postAuthPath);
  }

  const isPro = isProUser(user);
  const canUseSavedGames = isPro;

  let savedGames: Array<{
    id: string;
    title: string;
    whitePlayer: string;
    blackPlayer: string;
    movesJson: string;
    createdAt: Date;
    publicLink: { slug: string; enabled: boolean } | null;
  }> = [];
  let savedGamesTotal = 0;

  if (canUseSavedGames) {
    try {
      const listWhere = buildSavedGamesWhere(user.id, undefined, null);
      const [rows, total] = await Promise.all([
        prisma.savedGame.findMany({
          where: listWhere,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: SAVED_GAMES_INITIAL_PAGE_SIZE,
          select: savedGameListSelect,
        }),
        prisma.savedGame.count({ where: listWhere }),
      ]);
      savedGames = rows;
      savedGamesTotal = total;
    } catch (err) {
      console.error('[Workspace] Failed to load saved games:', err);
    }
  }

  const sanitizedUser = {
    id: user.id,
    username: user.username,
    email: user.email,
    avatarPiece: user.avatarPiece,
    createdAt: user.createdAt.toISOString(),
    plan: user.plan,
    scanCount: user.scanCount,
    bonusScanCount: user.bonusScanCount,
    monthlyScanCount: user.monthlyScanCount,
    monthlyScanMonth: user.monthlyScanMonth,
    subscriptionId: user.subscriptionId,
    subscriptionPlan: user.subscriptionPlan,
    subscriptionStatus: user.subscriptionStatus,
    subscriptionStart: user.subscriptionStart ? user.subscriptionStart.toISOString() : null,
    subscriptionEnd: user.subscriptionEnd ? user.subscriptionEnd.toISOString() : null,
    paymentProvider: user.paymentProvider,
  };

  const sanitizedGames = savedGames.map((game) => ({
    id: game.id,
    title: game.title,
    whitePlayer: game.whitePlayer,
    blackPlayer: game.blackPlayer,
    movesJson: game.movesJson,
    createdAt: game.createdAt.toISOString(),
    publicLink: game.publicLink
      ? { slug: game.publicLink.slug, enabled: game.publicLink.enabled }
      : null,
  }));

  let referralBonusNotice: { referrerUsername: string; rewardScans: number } | null =
    null;
  try {
    referralBonusNotice = await getReferralBonusNotice(user.id);
  } catch (err) {
    console.error('[Workspace] Failed to load referral bonus notice:', err);
  }

  return {
    user: sanitizedUser,
    games: sanitizedGames,
    gamesTotal: savedGamesTotal,
    isDevMode: isDevFeaturesEnabled(),
    isPro,
    referralBonusNotice,
  };
}
