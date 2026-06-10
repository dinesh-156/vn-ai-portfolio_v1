import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Play, Pause, Trash2, Mic2, Download } from 'lucide-react';
import { api, fileUrl } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import WaveSurfer from 'wavesurfer.js';

export default function AudioTab({ poem, onUpdate }) {
    const { data: health } = useQuery({ queryKey: ['health'], queryFn: api.health });
    const voices = health?.voices || [];
    const [voice, setVoice] = useState('anushka');
    const [pace, setPace] = useState(1.0);
    const [loading, setLoading] = useState(false);

    const generate = async () => {
        if (!poem.punjabi_text?.trim()) { toast.error('No Punjabi text.'); return; }
        setLoading(true);
        toast.loading('Recording your poem with Sarvam AI…', { id: 'tts' });
        try {
            const updated = await api.generateAudio(poem.id, voice, pace);
            onUpdate(updated);
            toast.success('Audio recitation ready', { id: 'tts' });
        } catch (e) {
            toast.error(e?.response?.data?.detail || 'TTS failed', { id: 'tts' });
        } finally { setLoading(false); }
    };

    const remove = async (takeId) => {
        try { const u = await api.deleteAudio(poem.id, takeId); onUpdate(u); toast.info('Take removed'); }
        catch (e) { toast.error('Could not delete'); }
    };

    return (
        <div className="space-y-5">
            <Card className="card-soft">
                <CardContent className="p-5 space-y-5">
                    <div className="flex items-center gap-2">
                        <Mic2 className="h-5 w-5 text-primary" />
                        <h3 className="font-display text-xl font-semibold">Punjabi recitation studio</h3>
                    </div>
                    <p className="text-sm text-muted-foreground -mt-2">Pick a voice and generate — each generation is a separate “take” you can keep or discard.</p>

                    <div>
                        <div className="text-xs text-muted-foreground mb-2">Voice</div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                            {voices.map(v => (
                                <button
                                    key={v.id}
                                    onClick={() => setVoice(v.id)}
                                    data-testid="audio-voice-card"
                                    className={cn(
                                        'rounded-lg border text-left p-3 transition-colors hover:bg-secondary',
                                        voice === v.id ? 'border-primary bg-primary/5 ring-2 ring-ring' : 'border-border/70 bg-card'
                                    )}
                                >
                                    <div className="flex items-center gap-2">
                                        <div className={cn(
                                            'h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold',
                                            v.gender === 'female' ? 'bg-[rgba(110,31,27,0.10)] text-[rgb(110,31,27)]' : 'bg-[rgba(47,107,87,0.14)] text-[rgb(47,107,87)]'
                                        )}>{v.label[0]}</div>
                                        <div className="min-w-0">
                                            <div className="text-sm font-medium">{v.label}</div>
                                            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{v.gender}</div>
                                        </div>
                                    </div>
                                    <div className="text-xs text-muted-foreground mt-2">{v.style}</div>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <div className="flex items-center justify-between">
                            <label className="text-xs text-muted-foreground">Pace</label>
                            <span className="text-xs text-muted-foreground">{pace.toFixed(2)}x</span>
                        </div>
                        <Slider value={[pace]} min={0.6} max={1.6} step={0.05} onValueChange={(v) => setPace(v[0])} className="mt-2" data-testid="audio-pace-slider" />
                    </div>

                    <div className="flex justify-end">
                        <Button onClick={generate} disabled={loading} size="lg" className="gap-2" data-testid="generate-audio-button">
                            <Mic2 className="h-4 w-4" /> {loading ? 'Generating…' : 'Generate recitation'}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {(poem.audio_takes || []).length === 0 ? (
                <div className="card-soft p-6 text-center text-muted-foreground text-sm" data-testid="audio-empty-state">
                    No takes yet. Generate your first recitation above.
                </div>
            ) : (
                <div className="space-y-3">
                    <h4 className="text-sm font-medium">Takes</h4>
                    {(poem.audio_takes || []).slice().reverse().map((t) => (
                        <TakeRow key={t.id} take={t} onDelete={() => remove(t.id)} />
                    ))}
                </div>
            )}
        </div>
    );
}

function TakeRow({ take, onDelete }) {
    const ref = useRef(null);
    const wsRef = useRef(null);
    const [playing, setPlaying] = useState(false);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        if (!ref.current) return;
        const ws = WaveSurfer.create({
            container: ref.current,
            waveColor: 'rgba(110,31,27,0.35)',
            progressColor: 'rgba(242,178,51,0.95)',
            cursorColor: 'rgba(31,26,20,0.6)',
            height: 44,
            barWidth: 2,
            barGap: 2,
            barRadius: 2,
            url: fileUrl(take.url),
        });
        wsRef.current = ws;
        ws.on('ready', () => setReady(true));
        ws.on('finish', () => setPlaying(false));
        ws.on('play', () => setPlaying(true));
        ws.on('pause', () => setPlaying(false));
        return () => ws.destroy();
    }, [take.url]);

    return (
        <Card className="card-soft" data-testid="audio-take-item">
            <CardContent className="p-4 flex flex-wrap items-center gap-3">
                <Button size="icon" onClick={() => wsRef.current?.playPause()} disabled={!ready} data-testid={playing ? 'audio-player-pause-button' : 'audio-player-play-button'}>
                    {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </Button>
                <div className="flex-1 min-w-[180px]">
                    <div className="text-sm font-medium">{take.voice_label} <span className="text-xs text-muted-foreground ml-1">· {take.pace}x · {take.size_kb} KB</span></div>
                    <div ref={ref} className="mt-1" data-testid="audio-player" />
                </div>
                <div className="flex items-center gap-1">
                    <a href={fileUrl(take.url)} download target="_blank" rel="noreferrer">
                        <Button size="icon" variant="ghost" data-testid="audio-download-button"><Download className="h-4 w-4" /></Button>
                    </a>
                    <Button size="icon" variant="ghost" onClick={onDelete} className="text-destructive hover:text-destructive" data-testid="audio-delete-button"><Trash2 className="h-4 w-4" /></Button>
                </div>
            </CardContent>
        </Card>
    );
}
