const DEFAULT_LADDER_OPTIONS = {
  publicSignup: true,
  organizerDirect: false,
  autoOpenCheckIn: true,
  waitingListAtCapacity: true,
  unrated: false,
  fullyMixedMixer: false,
};

const normalizeLadderOptions = (raw = {}) => {
  let publicSignup = raw.publicSignup !== false;
  let organizerDirect = Boolean(raw.organizerDirect);

  // Signup mode is mutually exclusive
  if (organizerDirect) {
    publicSignup = false;
  } else {
    organizerDirect = false;
    publicSignup = raw.publicSignup !== false;
  }

  if (!publicSignup && !organizerDirect) {
    publicSignup = true;
  }

  return {
    publicSignup,
    organizerDirect,
    autoOpenCheckIn: raw.autoOpenCheckIn !== false,
    waitingListAtCapacity: raw.waitingListAtCapacity !== false,
    unrated: Boolean(raw.unrated),
    fullyMixedMixer: Boolean(raw.fullyMixedMixer),
  };
};

const normalizeEventOptions = normalizeLadderOptions;

const getLadderOptions = (league) => normalizeLadderOptions(league?.options || {});
const getEventOptions = getLadderOptions;

const assertPublicSelfSignupAllowed = (league) => {
  const options = getLadderOptions(league);
  if (options.organizerDirect || !options.publicSignup) {
    return {
      ok: false,
      status: 400,
      message: "Players must register with the organizer directly for this event",
      options,
    };
  }
  return { ok: true, options };
};

const assertWaitlistAllowed = (league, atCapacity) => {
  const options = getLadderOptions(league);
  if (atCapacity && !options.waitingListAtCapacity) {
    return {
      ok: false,
      status: 400,
      message: "Session is at capacity and waiting list is disabled",
      options,
    };
  }
  return { ok: true, options };
};

module.exports = {
  DEFAULT_LADDER_OPTIONS,
  DEFAULT_EVENT_OPTIONS: DEFAULT_LADDER_OPTIONS,
  normalizeLadderOptions,
  normalizeEventOptions,
  getLadderOptions,
  getEventOptions,
  assertPublicSelfSignupAllowed,
  assertWaitlistAllowed,
};
