export function createPageUrl(pageName: string) {
    return '/' + pageName.replace(/ /g, '-');
}

/**
 * Gets the user's identifier (email or mobile) from a user object
 * @param user - User object that may have email or mobile
 * @returns The email or mobile number, whichever is available
 */
export function getUserIdentifier(user: any): string {
    if (!user) return '';
    return user.email || user.mobile || '';
}

/**
 * Gets the display label for a user identifier
 * @param identifier - Email or mobile number
 * @returns "Email" or "Mobile" based on the identifier format
 */
export function getIdentifierType(identifier: string): string {
    if (!identifier) return 'Contact';
    return identifier.includes('@') ? 'Email' : 'Mobile';
}

/**
 * Formats a user identifier for display
 * @param user - User object
 * @returns Object with identifier and type
 */
export function formatUserIdentifier(user: any): { identifier: string; type: string } {
    const identifier = getUserIdentifier(user);
    const type = getIdentifierType(identifier);
    return { identifier, type };
}

/**
 * Formats sessions count with tiered display
 * 0-10: shows exact number
 * 11-20: shows "10+"
 * 21-30: shows "20+"
 * And so on...
 * @param count - Number of sessions
 * @returns Formatted string representation
 */
export function formatSessionsCount(count: number | null | undefined): string {
    const sessions = count || 0;
    
    // Show exact number for 0-9 (no "+" sign)
    if (sessions <= 9) {
        return sessions.toString();
    }
    
    // For 10+, show the lower bound of the 10s range with "+"
    // e.g., 10-20 -> "10+", 21-30 -> "20+", etc.
    const lowerBound = Math.floor(sessions / 10) * 10;
    return `${lowerBound}+`;
}

/**
 * Checks if an identifier is an email address
 * @param identifier - Email or mobile number
 * @returns true if identifier is an email, false otherwise
 */
export function isEmail(identifier: string | null | undefined): boolean {
    if (!identifier) return false;
    return identifier.includes('@');
}

/**
 * Checks if an identifier is a mobile number
 * @param identifier - Email or mobile number
 * @returns true if identifier is a mobile number, false otherwise
 */
export function isMobile(identifier: string | null | undefined): boolean {
    if (!identifier) return false;
    return !identifier.includes('@');
}

/**
 * Gets the user identifier from localStorage
 * Checks both user_email and user_number for backward compatibility
 * @returns The user identifier (email or mobile) or null if not found
 */
export function getUserIdentifierFromStorage(): string | null {
    if (typeof window === 'undefined') return null;
    try {
        const email = localStorage.getItem('user_email');
        const mobile = localStorage.getItem('user_number');
        return email || mobile || null;
    } catch {
        return null;
    }
}

/**
 * Gets the helper identifier from localStorage
 * Checks helper_email key which can contain either email or mobile
 * @returns The helper identifier (email or mobile) or null if not found
 */
export function getHelperIdentifierFromStorage(): string | null {
    if (typeof window === 'undefined') return null;
    try {
        return localStorage.getItem('helper_email') || null;
    } catch {
        return null;
    }
}

/**
 * Stores the user identifier in the appropriate localStorage key
 * If identifier is an email, stores in user_email
 * If identifier is a mobile, stores in user_number
 * Removes the other key to ensure only one is set
 * @param identifier - Email or mobile number to store
 */
export function setUserIdentifierInStorage(identifier: string): void {
    if (typeof window === 'undefined') return;
    try {
        if (isEmail(identifier)) {
            localStorage.setItem('user_email', identifier);
            localStorage.removeItem('user_number');
        } else {
            localStorage.setItem('user_number', identifier);
            localStorage.removeItem('user_email');
        }
    } catch (err) {
        console.warn('Failed to store user identifier in localStorage', err);
    }
}

/**
 * Validates a phone number format
 * Accepts international format (with +), digits, spaces, dashes, parentheses
 * Minimum 10 digits, maximum 15 digits (E.164 standard)
 * @param phone - Phone number to validate
 * @returns Object with valid boolean and optional error message
 */
export function validatePhoneNumber(phone: string | null | undefined): { valid: boolean; message?: string } {
    if (!phone || !phone.trim()) {
        return { valid: false, message: 'Phone number is required' };
    }

    const trimmedPhone = phone.trim();
    
    // Check if starts with + (international format)
    const hasPlus = trimmedPhone.startsWith('+');
    
    // Remove formatting characters (spaces, dashes, parentheses) and the + sign
    const digitsOnly = trimmedPhone.replace(/[\s\-()+]/g, '');
    
    // Must have 10-15 digits (E.164 standard: max 15 digits including country code)
    const digitCount = digitsOnly.length;
    if (digitCount < 10 || digitCount > 15) {
        return { 
            valid: false, 
            message: 'Phone number must be between 10 and 15 digits' 
        };
    }
    
    // Must be all digits
    if (!/^\d+$/.test(digitsOnly)) {
        return { 
            valid: false, 
            message: 'Phone number must contain only digits (and optional + at the start)' 
        };
    }
    
    // If starts with +, the part after + should start with 1-9 (country codes don't start with 0)
    if (hasPlus && digitsOnly.length > 0 && digitsOnly[0] === '0') {
        return { 
            valid: false, 
            message: 'International phone numbers should not start with 0 after the + sign' 
        };
    }
    
    return { valid: true };
}