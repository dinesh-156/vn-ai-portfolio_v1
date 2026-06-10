import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Wand2, Lock, Unlock, ZoomIn, ZoomOut, RotateCw, Save } from 'lucide-react';
import { api, fileUrl } from '@/lib/api';
import { toast } from 'sonner';

export default function TranscribeTab({ poem, onUpdate }) {
    const [text, setText] = useState(poem.punjabi_text || '');
    const [title, setTitle] = useState(poem.title || '');
    const [loadingOcr, setLoadingOcr] = useState(false);
    const [saving, setSaving] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [rotate, setRotate] = useState(0);

    useEffect(() => {
        setText(poem.punjabi_text || '');
        setTitle(poem.title || '');
    }, [poem.id]);

    const runOcr = async () => {
        setLoadingOcr(true);
        toast.loading('Running OCR on your handwriting…', { id: 'ocr' });
        try {
            const updated = await api.ocr(poem.id);
            onUpdate(updated);
            setText(updated.punjabi_text || '');
            setTitle(updated.title || '');
            toast.success(`OCR complete · ${updated.lines?.length || 0} lines (${updated.ocr_confidence || 'medium'} confidence)`, { id: 'ocr' });
        } catch (e) {
            toast.error(e?.response?.data?.detail || 'OCR failed', { id: 'ocr' });
        } finally { setLoadingOcr(false); }
    };

    const saveText = async () => {
        setSaving(true);
        try {
            const updated = await api.updateText(poem.id, { punjabi_text: text, title });
            onUpdate(updated);
            toast.success('Saved');
        } catch (e) {
            toast.error(e?.response?.data?.detail || 'Save failed');
        } finally { setSaving(false); }
    };

    const lock = async () => {
        try {
            // save first
            if (text !== poem.punjabi_text || title !== poem.title) {
                await api.updateText(poem.id, { punjabi_text: text, title });
            }
            const updated = await api.lock(poem.id);
            onUpdate(updated);
            toast.success('Text locked. Ready to translate.');
        } catch (e) {
            toast.error(e?.response?.data?.detail || 'Lock failed');
        }
    };

    const unlock = async () => {
        try { const u = await api.unlock(poem.id); onUpdate(u); toast.info('Unlocked for editing.'); }
        catch (e) { toast.error(e?.response?.data?.detail || 'Unlock failed'); }
    };

    return (
        <div className="grid lg:grid-cols-12 gap-5">
            {/* Image viewer */}
            <Card className="card-soft lg:col-span-5">
                <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-medium">Original</h3>
                        <div className="flex items-center gap-1">
                            <Button size="icon" variant="ghost" onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} data-testid="transcribe-zoom-out"><ZoomOut className="h-4 w-4" /></Button>
                            <Button size="icon" variant="ghost" onClick={() => setZoom(z => Math.min(3, z + 0.1))} data-testid="transcribe-zoom-in"><ZoomIn className="h-4 w-4" /></Button>
                            <Button size="icon" variant="ghost" onClick={() => setRotate(r => (r + 90) % 360)} data-testid="transcribe-rotate"><RotateCw className="h-4 w-4" /></Button>
                        </div>
                    </div>
                    <div className="rounded-lg overflow-hidden bg-secondary aspect-[3/4] flex items-center justify-center">
                        <img
                            src={fileUrl(poem.image_url)}
                            alt={poem.title}
                            data-testid="transcribe-poem-image"
                            style={{ transform: `scale(${zoom}) rotate(${rotate}deg)`, transition: 'transform 200ms ease' }}
                            className="max-w-full max-h-full object-contain"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Editor */}
            <Card className="card-soft lg:col-span-7">
                <CardContent className="p-4 space-y-4">
                    <div className="flex flex-wrap gap-2 items-center justify-between">
                        <h3 className="text-sm font-medium">Gurmukhi text</h3>
                        <div className="flex flex-wrap gap-2">
                            <Button onClick={runOcr} disabled={loadingOcr || poem.locked} variant="secondary" className="gap-2" data-testid="transcribe-rerun-ocr-button">
                                <Wand2 className="h-4 w-4" />
                                {loadingOcr ? 'Working…' : (poem.lines?.length ? 'Re-run OCR' : 'Run OCR')}
                            </Button>
                            {poem.locked ? (
                                <Button variant="outline" onClick={unlock} className="gap-2" data-testid="transcribe-unlock-button">
                                    <Unlock className="h-4 w-4" /> Unlock
                                </Button>
                            ) : (
                                <Button onClick={lock} className="gap-2" disabled={!text.trim()} data-testid="transcribe-lock-button">
                                    <Lock className="h-4 w-4" /> Lock text
                                </Button>
                            )}
                        </div>
                    </div>

                    <div>
                        <label className="text-xs text-muted-foreground">Title</label>
                        <Input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 font-gurmukhi" disabled={poem.locked} data-testid="transcribe-title-input" />
                    </div>

                    <div>
                        <label className="text-xs text-muted-foreground">Poem (Gurmukhi)</label>
                        <Textarea
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            disabled={poem.locked}
                            rows={18}
                            placeholder="Run OCR or type your Punjabi poem here…"
                            className="font-gurmukhi text-lg leading-relaxed mt-1"
                            data-testid="transcribe-editor-textarea"
                        />
                        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                            <span>{text.split('\n').filter(l => l.trim()).length} lines · {text.length} chars</span>
                            {!poem.locked && (
                                <Button size="sm" variant="ghost" onClick={saveText} disabled={saving} className="gap-1" data-testid="transcribe-save-button">
                                    <Save className="h-3.5 w-3.5" /> {saving ? 'Saving…' : 'Save draft'}
                                </Button>
                            )}
                        </div>
                    </div>

                    {poem.locked && (
                        <div className="rounded-lg bg-secondary/60 border border-border/60 p-3 text-xs text-muted-foreground">
                            Text is locked. Move to the <span className="font-medium text-foreground">Translate</span> tab to generate translations, or unlock to keep editing.
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
