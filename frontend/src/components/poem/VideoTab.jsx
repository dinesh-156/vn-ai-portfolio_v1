import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Film, Trash2, Download } from 'lucide-react';
import { VIDEO_THEMES, RATIOS } from '@/lib/constants';
import { api, fileUrl } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function VideoTab({ poem, onUpdate }) {
    const [theme, setTheme] = useState('paper');
    const [ratio, setRatio] = useState('9:16');
    const [audioTakeId, setAudioTakeId] = useState((poem.audio_takes || []).slice(-1)[0]?.id || '');
    const [loading, setLoading] = useState(false);

    const generate = async () => {
        if (!audioTakeId) { toast.error('Pick an audio take first (Audio tab).'); return; }
        setLoading(true);
        toast.loading('Rendering your slideshow video…', { id: 'vid' });
        try {
            const updated = await api.generateVideo(poem.id, { audio_take_id: audioTakeId, theme, ratio });
            onUpdate(updated);
            toast.success('Video ready', { id: 'vid' });
        } catch (e) { toast.error(e?.response?.data?.detail || 'Video failed', { id: 'vid' }); }
        finally { setLoading(false); }
    };

    const remove = async (id) => {
        try { const u = await api.deleteVideo(poem.id, id); onUpdate(u); toast.info('Video removed'); }
        catch { toast.error('Could not delete'); }
    };

    const takes = poem.audio_takes || [];

    return (
        <div className="space-y-5">
            <Card className="card-soft">
                <CardContent className="p-5 space-y-5">
                    <div className="flex items-center gap-2">
                        <Film className="h-5 w-5 text-primary" />
                        <h3 className="font-display text-xl font-semibold">Video studio</h3>
                    </div>

                    {takes.length === 0 ? (
                        <div className="text-sm text-muted-foreground">First, generate at least one audio take in the <span className="text-foreground font-medium">Audio</span> tab.</div>
                    ) : (
                        <>
                            <div>
                                <div className="text-xs text-muted-foreground mb-2">Audio take</div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                    {takes.slice().reverse().map(t => (
                                        <button key={t.id} onClick={() => setAudioTakeId(t.id)} data-testid="video-audio-take-option"
                                            className={cn('rounded-lg border text-left p-3 transition-colors', audioTakeId === t.id ? 'border-primary bg-primary/5 ring-2 ring-ring' : 'border-border/70 bg-card hover:bg-secondary')}>
                                            <div className="text-sm font-medium">{t.voice_label}</div>
                                            <div className="text-xs text-muted-foreground">{t.pace}x · {t.size_kb} KB</div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <div className="text-xs text-muted-foreground mb-2">Theme</div>
                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2" data-testid="video-theme-picker">
                                    {VIDEO_THEMES.map(t => (
                                        <button key={t.id} onClick={() => setTheme(t.id)} data-testid="video-theme-card"
                                            className={cn('rounded-lg border p-3 transition-colors text-left',
                                                theme === t.id ? 'border-primary bg-primary/5 ring-2 ring-ring' : 'border-border/70 bg-card hover:bg-secondary')}>
                                            <div className="flex items-center gap-2">
                                                <div className="h-7 w-7 rounded-md border border-border/70" style={{ background: `linear-gradient(135deg, ${t.swatch[0]} 0%, ${t.swatch[0]} 50%, ${t.swatch[1]} 50%, ${t.swatch[1]} 100%)` }} />
                                                <div className="text-sm font-medium">{t.label}</div>
                                            </div>
                                            <div className="text-xs text-muted-foreground mt-2">{t.desc}</div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <div className="text-xs text-muted-foreground mb-2">Aspect ratio</div>
                                <div className="grid grid-cols-3 gap-2">
                                    {RATIOS.map(r => (
                                        <button key={r.id} onClick={() => setRatio(r.id)} data-testid={`video-ratio-${r.id.replace(':','-')}-option`}
                                            className={cn('rounded-lg border p-3 transition-colors',
                                                ratio === r.id ? 'border-primary bg-primary/5 ring-2 ring-ring' : 'border-border/70 bg-card hover:bg-secondary')}>
                                            <div className="text-sm font-medium">{r.id}</div>
                                            <div className="text-xs text-muted-foreground">{r.label.split('·')[1]?.trim()}</div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <Button onClick={generate} disabled={loading || !audioTakeId} size="lg" className="gap-2" data-testid="video-generate-button">
                                    <Film className="h-4 w-4" /> {loading ? 'Rendering…' : 'Generate video'}
                                </Button>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

            {(poem.videos || []).length === 0 ? (
                <div className="card-soft p-6 text-center text-muted-foreground text-sm" data-testid="video-empty-state">No videos yet.</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {(poem.videos || []).slice().reverse().map(v => (
                        <Card key={v.id} className="card-soft">
                            <CardContent className="p-3 space-y-2">
                                <video controls className="w-full rounded-md bg-black" data-testid="video-preview-player" src={fileUrl(v.url)} />
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <div>{v.theme} · {v.ratio} · {v.size_kb} KB</div>
                                    <div className="flex items-center gap-1">
                                        <a href={fileUrl(v.url)} download target="_blank" rel="noreferrer">
                                            <Button size="icon" variant="ghost" data-testid="video-download-button"><Download className="h-4 w-4" /></Button>
                                        </a>
                                        <Button size="icon" variant="ghost" onClick={() => remove(v.id)} className="text-destructive" data-testid="video-delete-button"><Trash2 className="h-4 w-4" /></Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
