// Languages the affirmations can be in. Buttons and titles stay in English. Safe to import in the browser.
export const languages = { en: 'English', hinglish: 'Hinglish' } as const;
export type Lang = keyof typeof languages;

/**
 * Hinglish lines wait for the owner's okay. While this is false, visitors are not asked for a language
 * and a Hinglish plan cannot be approved. Read the lines in Admin > Affirmations, then change it to true.
 */
export const hinglishReady = false;
