// Neutral shared helper. Safe on the client, the server and in tests: it has no imports.
// Matches any canonical UUID (any version), upper or lower case.
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
