window.BottleSort = window.BottleSort || {};

window.BottleSort.Config = {
    VERSION: "0.1.5",
    STORAGE_KEYS: {
        SETTINGS: "bottle_sort_settings_v1",
        SCORES: "bottle_sort_scores_v1"
    },
    DEFAULT_SETTINGS: {
        sfx: true,
        music: false,
        haptics: true
    },
    DIFFICULTIES: {
        easy: {
            key: "easy",
            label: "Easy",
            tag: "Warm-up",
            count: 4,
            maxHints: 1,
            star3: 4,
            star2: 7
        },
        medium: {
            key: "medium",
            label: "Medium",
            tag: "Classic",
            count: 5,
            maxHints: 1,
            star3: 6,
            star2: 10
        },
        hard: {
            key: "hard",
            label: "Hard",
            tag: "Tricky",
            count: 6,
            maxHints: 2,
            star3: 9,
            star2: 14
        },
        extreme: {
            key: "extreme",
            label: "Extreme",
            tag: "Master",
            count: 7,
            maxHints: 2,
            star3: 12,
            star2: 18
        }
    }
};