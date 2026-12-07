import "server-only";

import { ZxcvbnFactory } from "@zxcvbn-ts/core";
import * as zxcvbnCommon from "@zxcvbn-ts/language-common";
import * as zxcvbnEn from "@zxcvbn-ts/language-en";

// Strength check for NEW passwords (register), per NIST SP 800-63B / OWASP.
// Server only: the dictionaries are ~800 KB gzipped and must not reach the browser.

/** zxcvbn score 0-4. 3 means at least ~10^8 guesses. */
export const MIN_PASSWORD_SCORE = 3;

const APP_WORDS = ["hackhub", "hackathon", "tashkent", "toshkent", "samarkand", "bukhara", "uzbekistan"];

export const WEAK_PASSWORD_HINT = "Try a longer phrase of a few unrelated words.";

export type PasswordStrength = { ok: true } | { ok: false; message: string };

let estimator: ZxcvbnFactory | undefined;
function getEstimator(): ZxcvbnFactory {
    estimator ??= new ZxcvbnFactory({
        translations: zxcvbnEn.translations,
        graphs: zxcvbnCommon.adjacencyGraphs,
        dictionary: { ...zxcvbnCommon.dictionary, ...zxcvbnEn.dictionary },
    });
    return estimator;
}

function emailWords(email: string | undefined): string[] {
    const local = email?.trim().toLowerCase().split("@")[0] ?? "";
    if (!local) return [];
    const squashed = local.replace(/[^\p{L}\p{N}]/gu, "");
    return [...new Set([local, squashed, ...local.split(/[^\p{L}\p{N}]+/u)])].filter((w) => w.length >= 4);
}

export function checkPasswordStrength(password: string, context: { email?: string } = {}): PasswordStrength {
    const result = getEstimator().check(password, [...emailWords(context.email), ...APP_WORDS]);
    if (result.score >= MIN_PASSWORD_SCORE) return { ok: true };
    const reason = result.feedback.warning ?? "That password is too easy to guess.";
    return { ok: false, message: `${reason} ${WEAK_PASSWORD_HINT}` };
}