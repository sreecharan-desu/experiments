const DEFAULT_EVENT_OPTIONS = {
  publicSignup: true,
  organizerDirect: false,
  autoOpenCheckIn: true,
  waitingListAtCapacity: true,
  unrated: false,
  fullyMixedMixer: false,
};

const normalizeEventOptions = (raw = {}) => {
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

const getEventOptions = (league) => normalizeEventOptions(league?.options || {});

const assertPublicSelfSignupAllowed = (league) => {
  const options = getEventOptions(league);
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
  const options = getEventOptions(league);
  if (atCapacity && !options.waitingListAtCapacity) {
    return {
      ok: false,
      status: 400,
      message: "Event is at capacity and waiting list is disabled for this event",
      options,
    };
  }
  return { ok: true, options };
};

module.exports = {
  DEFAULT_EVENT_OPTIONS,
  normalizeEventOptions,
  getEventOptions,
  assertPublicSelfSignupAllowed,
  assertWaitlistAllowed,
};
