export const AppState = {
    vocab: [],
    displayVocab: [],
    user: localStorage.getItem('study_english_user'),
    audio: { ctx: null, current: null, speechUnlocked: false },
    practice: { active: false, word: null, score: 0, timeLeft: 60, timer: null },
    ui: { searchTimeout: null }
};

export const CONFIG = {
    TABS: {
        INACTIVE: 'w-full text-left px-4 py-3 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded font-semibold transition',
        ACTIVE: 'w-full text-left px-4 py-3 bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 rounded font-semibold transition hover:bg-indigo-200 dark:hover:bg-indigo-800'
    },
    COLLATOR: new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
};