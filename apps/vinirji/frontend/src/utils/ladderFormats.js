const PARTNER_FORMATS = new Set(["fixed_partner_doubles", "rotary_doubles_mixer"]);

export function supportsPartners(ladderFormat) {
  return PARTNER_FORMATS.has(ladderFormat);
}
