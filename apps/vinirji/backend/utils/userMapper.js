const { isAdminEmail } = require("../constants/admin");

const mapUserForClient = (user) => {
  if (!user) return null;

  const isAdmin = user.role === "admin" || isAdminEmail(user.email);

  return {
    id: user._id,
    firstName: user.firstName,
    middleName: user.middleName || "",
    lastName: user.lastName,
    email: user.email,
    fullName: user.fullName || "",
    playerId: user.playerId ?? null,
    role: isAdmin ? "admin" : "player",
    isAdmin,
    gender: user.gender || "",
    dob: user.dob,
    age: user.age,
    mobileNumber: user.mobileNumber || "",
    city: user.city || "",
    state: user.state || "",
    country: user.country || "",
    countryCode: user.countryCode || "",
    region: user.region || "other",
    interestedSport: user.interestedSport || "",
    experience: user.experience || "",
    rating: user.rating ?? null,
    socialMediaLinks: user.socialMediaLinks || "",
    profilePhoto: user.profilePhoto || "",
    createdAt: user.createdAt,
  };
};

module.exports = { mapUserForClient };
