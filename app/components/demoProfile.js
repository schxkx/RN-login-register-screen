// The example stores only non-secret demo profile fields. There is no backend.
function clearLegacyPassword(storage) {
  return storage.removeItem("password");
}

async function saveDemoProfile(storage, profile) {
  await clearLegacyPassword(storage);
  await storage.setItem("email", profile.email.trim());
  if (typeof profile.name === "string") {
    await storage.setItem("name", profile.name.trim());
  }
}

function validateLogin(email, password) {
  if (!email.trim() || !password) {
    return "Enter a demo username and password.";
  }
  return null;
}

function validateRegistration(name, email, password, confirmation) {
  if (!name.trim()) return "Enter a demo name.";
  const error = validateLogin(email, password);
  if (error) return error;
  if (password !== confirmation) return "Passwords do not match.";
  return null;
}

module.exports = {
  clearLegacyPassword,
  saveDemoProfile,
  validateLogin,
  validateRegistration
};
