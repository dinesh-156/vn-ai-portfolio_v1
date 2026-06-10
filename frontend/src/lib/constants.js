export const LANG_META = {
    hindi:     { label: 'Hindi',     native: 'हिंदी',      font: 'font-devanagari', dir: 'ltr' },
    english:   { label: 'English',   native: 'English',     font: 'font-display',    dir: 'ltr' },
    urdu:      { label: 'Urdu',      native: 'اُردُو',       font: 'font-arabic',     dir: 'rtl' },
    shahmukhi: { label: 'Shahmukhi', native: 'شاہ مکھی',     font: 'font-arabic',     dir: 'rtl' },
    pashto:    { label: 'Pashto',    native: 'پښتو',         font: 'font-arabic',     dir: 'rtl' },
};
export const LANG_ORDER = ['hindi', 'english', 'urdu', 'shahmukhi', 'pashto'];

export const STATUS_LABEL = {
    draft: 'Draft',
    ocr: 'OCR',
    locked: 'Locked',
    translated: 'Translated',
    audio: 'Audio',
    video: 'Video',
    exported: 'Exported',
};

export const VIDEO_THEMES = [
    { id: 'paper',    label: 'Paper',    desc: 'Warm parchment, classic ink', swatch: ['#FBF7F0', '#A65A1E'] },
    { id: 'sunset',   label: 'Sunset',   desc: 'Golden hour Punjab fields',   swatch: ['#FFE4B5', '#D2691E'] },
    { id: 'sufi',     label: 'Sufi',     desc: 'Deep night, saffron accents', swatch: ['#181A24', '#D49850'] },
    { id: 'festival', label: 'Festival', desc: 'Phulkari festive contrast',   swatch: ['#FAEBD7', '#C81E3C'] },
];

export const RATIOS = [
    { id: '9:16',  label: '9:16 · Reels / Shorts' },
    { id: '16:9',  label: '16:9 · YouTube' },
    { id: '1:1',   label: '1:1 · Square post' },
];
