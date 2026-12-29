/** Shared Kaaju 💤 branding and safe custom-emoji fallbacks. */
export const BRAND_NAME = 'Kaaju 💤';
export const BRAND_FOOTER = 'Kaaju 💤 | Era Development';

const FALLBACKS = {
    check: '✅',
    cross: '❌',
    info: 'ℹ️',
    warning: '⚠️',
    music: '🎵',
    loading: '⏳',
    ticket: '🎫',
    moderation: '🛡️',
    settings: '⚙️',
    star: '⭐',
} as const;

export type BrandEmoji = keyof typeof FALLBACKS;

const CUSTOM_EMOJI_PATTERN = /^<a?:[A-Za-z0-9_]+:\d+>$/;

/**
 * Returns a configured Kaaju custom emoji when valid, otherwise a Unicode
 * fallback. Configure values as complete Discord emoji markup, e.g.
 * <code><:kaaju_check:123456789012345678></code>.
 */
export function getEmoji(name: BrandEmoji): string {
    const configured = process.env[`KAAJU_EMOJI_${name.toUpperCase()}`]?.trim();
    return configured && CUSTOM_EMOJI_PATTERN.test(configured)
        ? configured
        : FALLBACKS[name];
}
