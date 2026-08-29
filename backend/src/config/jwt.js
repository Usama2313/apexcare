const JWT_SECRET = process.env.JWT_SECRET || 'abuzar-pharmacy-secret-key-2024-secure';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

module.exports = { JWT_SECRET, JWT_EXPIRES_IN };
