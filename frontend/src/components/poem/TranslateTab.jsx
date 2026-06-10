import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Languages, RefreshCw, Save } from 'lucide-react';
import { LANG_META, LANG_ORDER } from '@/lib/constants';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function TranslateTab({ poem, onUpdate }) {
    const [loading, setLoading] = useState(false);
    const [drafts, setDrafts] = useState({}); // per lang { translation, meaning }
    const [savingLang, setSavingLang] = useState(null);

    const generate = async () => {
        if (!poem.punjabi_text?.trim()) { toast.error('No Punjabi text. Go to Transcribe.'); return; }
        setLoading(true);
        toast.loading('Translating into 5 languages…', { id: 'tr' });
        try {
            const updated = await api.translate(poem.id);
            onUpdate(updated);
            toast.success('Translations ready', { id: 'tr' });
        } catch (e) {
            toast.error(e?.response?.data?.detail || 'Translation failed', { id: 'tr' });
        } finally { setLoading(false); }
    };

    const onChange = (lang, field, val) => {
        setDrafts(d => ({ ...d, [lang]: { ...(d[lang] || poem.translations?.[lang] || {}), [field]: val } }));
    };

    const save = async (lang) => {
        setSavingLang(lang);
        try {
            const body = {
                translation: drafts[lang]?.translation ?? poem.translations?.[lang]?.translation ?? '',
                meaning:     drafts[lang]?.meaning     ?? poem.translations?.[lang]?.meaning     ?? '',
            };
            const updated = await api.updateTranslation(poem.id, lang, body);
            onUpdate(updated);
            toast.success(`${LANG_META[lang].label} saved`);
        } catch (e) { toast.error(e?.response?.data?.detail || 'Save failed'); }
        finally { setSavingLang(null); }
    };

    const hasTranslations = Object.keys(poem.translations || {}).length > 0;

    return (
        <div className="space-y-5">
            <Card className="card-soft">
                <CardContent className="p-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="font-display text-xl font-semibold flex items-center gap-2"><Languages className="h-4 w-4 text-primary" /> Multi-language translations</h3>
                        <p className="text-sm text-muted-foreground">Hindi, English, Urdu, Shahmukhi (Sufi), Pashto — plus a meaning paragraph for each.</p>
                    </div>
                    <Button onClick={generate} disabled={loading} className="gap-2" data-testid="translate-generate-button">
                        <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
                        {hasTranslations ? 'Re-translate' : 'Generate translations'}
                    </Button>
                </CardContent>
            </Card>

            {!hasTranslations && !loading && (
                <div className="card-soft p-8 text-center text-muted-foreground">
                    No translations yet. Click <span className="font-medium text-foreground">Generate translations</span> above.
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {LANG_ORDER.filter(l => poem.translations?.[l]).map(lang => {
                    const meta = LANG_META[lang];
                    const data = drafts[lang] ?? poem.translations?.[lang] ?? { translation: '', meaning: '' };
                    return (
                        <Card key={lang} className="card-soft" data-testid="translate-language-card">
                            <CardContent className="p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h4 className={cn('text-lg', meta.font)} dir={meta.dir}>{meta.native}</h4>
                                        <div className="text-xs text-muted-foreground">{meta.label}</div>
                                    </div>
                                    <Button size="sm" variant="ghost" onClick={() => save(lang)} disabled={savingLang === lang} className="gap-1" data-testid={`translate-save-${lang}`}>
                                        <Save className="h-3.5 w-3.5" /> {savingLang === lang ? 'Saving…' : 'Save'}
                                    </Button>
                                </div>
                                <div>
                                    <label className="text-xs text-muted-foreground">Translation</label>
                                    <Textarea
                                        rows={6}
                                        dir={meta.dir}
                                        className={cn('mt-1', meta.font, meta.dir === 'rtl' && 'text-right')}
                                        value={data.translation || ''}
                                        onChange={(e) => onChange(lang, 'translation', e.target.value)}
                                        data-testid={`translate-translation-${lang}`}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs text-muted-foreground">Meaning / interpretation</label>
                                    <Textarea
                                        rows={4}
                                        dir={meta.dir}
                                        className={cn('mt-1', meta.font, meta.dir === 'rtl' && 'text-right')}
                                        value={data.meaning || ''}
                                        onChange={(e) => onChange(lang, 'meaning', e.target.value)}
                                        data-testid={`translate-meaning-${lang}`}
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
}
