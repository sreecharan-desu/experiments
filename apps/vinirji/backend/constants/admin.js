const ADMIN_EMAIL = "vinirjisportsadmin@gmail.com";

const isAdminEmail = (email) =>
  String(email || "").toLowerCase() === ADMIN_EMAIL;

module.exports = {
  ADMIN_EMAIL,
  isAdminEmail,
};
