/**
 * Gets the user's identifier (email or mobile) from a user object
 * @param {Object} user - User object that may have email or mobile
 * @returns {string} The email or mobile number, whichever is available
 */
export const getUserIdentifier = (user) => {
  if (!user) return '';
  return user.email || user.mobile || '';
};

/**
 * Gets the display label for a user identifier
 * @param {string} identifier - Email or mobile number
 * @returns {string} "Email" or "Mobile" based on the identifier format
 */
export const getIdentifierType = (identifier) => {
  if (!identifier) return '';
  return identifier.includes('@') ? 'Email' : 'Mobile';
};

/**
 * Formats a user identifier for display
 * @param {Object} user - User object
 * @returns {Object} Object with identifier and type
 */
export const formatUserIdentifier = (user) => {
  const identifier = getUserIdentifier(user);
  const type = getIdentifierType(identifier);
  return { identifier, type };
};

