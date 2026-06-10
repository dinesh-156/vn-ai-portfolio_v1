"""Build a social-media caption pack from a poem."""
from typing import Dict, Any

HASHTAG_BASE = ['#PunjabiPoetry', '#Gurmukhi', '#Sufiana', '#Dhvani', '#PunjabiLiterature', '#ShayariOfTheDay']

LANG_TITLE = {
    'hindi': 'हिन्दी अनुवाद',
    'english': 'English Translation',
    'urdu': 'اُردُو ترجمہ',
    'shahmukhi': 'شاہ مکھی',
    'pashto': 'پښتو ژباړه',
}


def build_captions_pack(poem: Dict[str, Any]) -> Dict[str, Any]:
    title = poem.get('title') or 'Untitled poem'
    author = poem.get('author') or ''
    punjabi = poem.get('punjabi_text') or ''
    trans = poem.get('translations') or {}
    short_intro = f"{title}" + (f"  \u2014 {author}" if author else '')

    instagram = f"\u270D\ufe0f {short_intro}\n\n{punjabi}\n\n" + (
        f"English: {(trans.get('english') or {}).get('translation','')}\n\n" if 'english' in trans else ''
    ) + ' '.join(HASHTAG_BASE)

    youtube = (
        f"{short_intro}\n\n"
        f"Punjabi (Gurmukhi):\n{punjabi}\n\n"
        + ''.join([
            f"\n{LANG_TITLE.get(lang, lang.title())}:\n{(t or {}).get('translation','')}\n\nMeaning:\n{(t or {}).get('meaning','')}\n\n"
            for lang, t in trans.items()
        ])
        + '\nFollow for daily Punjabi poetry: ' + ' '.join(HASHTAG_BASE)
    )

    facebook = f"{short_intro}\n\n{punjabi}\n\n{(trans.get('english') or {}).get('translation','')}\n\n{' '.join(HASHTAG_BASE)}"

    return {
        'instagram': instagram,
        'youtube': youtube,
        'facebook': facebook,
        'combined_text': f"{short_intro}\n\nPUNJABI (GURMUKHI):\n{punjabi}\n\n" + ''.join([
            f"\n{LANG_TITLE.get(lang, lang.title())}:\n{(t or {}).get('translation','')}\n\nMeaning:\n{(t or {}).get('meaning','')}\n\n"
            for lang, t in trans.items()
        ]),
        'hashtags': HASHTAG_BASE,
    }
