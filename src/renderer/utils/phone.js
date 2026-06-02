"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizePhoneDigits = normalizePhoneDigits;
exports.phoneMatchesQuery = phoneMatchesQuery;
function normalizePhoneDigits(raw) {
    return raw.trim().replace(/[\s()-]/g, "").replace(/\D/g, "");
}
function phoneMatchesQuery(phone, query) {
    const phoneDigits = normalizePhoneDigits(phone);
    const queryDigits = normalizePhoneDigits(query);
    if (!queryDigits)
        return false;
    return phoneDigits.includes(queryDigits);
}
