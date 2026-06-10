import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Copy, Check, Package } from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

export default function ExportTab({ poem }) {
    const [captions, setCaptions] = useState(null);
    const [copied, setCopied] = useState(null);
    const [tab, setTab] = useState('instagram');

    useEffect(() => { api.captions(poem.id).then(setCaptions).catch(() => {}); }, [poem.id, poem.updated_at]);

    const copy = async (key, text) => {
        try { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(null), 1500); toast.success('Copied'); }
        catch { toast.error('Clipboard blocked'); }
    };

    return (
        <div className="grid lg:grid-cols-2 gap-5">
            <Card className="card-soft">
                <CardContent className="p-5">
                    <div className="flex items-center gap-2"><Package className="h-5 w-5 text-primary" /><h3 className="font-display text-xl font-semibold">Export bundle</h3></div>
                    <p className="text-sm text-muted-foreground mt-1">A ready-to-share zip with text, translations, audio takes, video files and a caption pack for every platform.</p>
                    <ul className="mt-4 text-sm space-y-1.5" data-testid="export-bundle-list">
                        <li>· Original handwritten image</li>
                        <li>· Punjabi (Gurmukhi) text</li>
                        <li>· Translations in {Object.keys(poem.translations || {}).length} language(s)</li>
                        <li>· {(poem.audio_takes || []).length} audio take(s)</li>
                        <li>· {(poem.videos || []).length} video render(s)</li>
                        <li>· Captions pack (Instagram / YouTube / Facebook)</li>
                    </ul>
                    <a href={api.exportUrl(poem.id)} download className="inline-block mt-5">
                        <Button size="lg" className="gap-2" data-testid="export-download-zip-button">
                            <Download className="h-4 w-4" /> Download bundle (.zip)
                        </Button>
                    </a>
                </CardContent>
            </Card>

            <Card className="card-soft">
                <CardContent className="p-5">
                    <div className="flex items-center justify-between">
                        <h3 className="font-display text-xl font-semibold">Caption pack</h3>
                    </div>
                    <Tabs value={tab} onValueChange={setTab} className="mt-3">
                        <TabsList className="grid grid-cols-3">
                            <TabsTrigger value="instagram" data-testid="caption-tab-instagram">Instagram</TabsTrigger>
                            <TabsTrigger value="youtube" data-testid="caption-tab-youtube">YouTube</TabsTrigger>
                            <TabsTrigger value="facebook" data-testid="caption-tab-facebook">Facebook</TabsTrigger>
                        </TabsList>
                        {['instagram','youtube','facebook'].map(k => (
                            <TabsContent key={k} value={k} className="mt-3">
                                <pre className="whitespace-pre-wrap text-sm bg-secondary/40 border border-border/60 rounded-lg p-3 max-h-72 overflow-auto" data-testid={`caption-text-${k}`}>{captions?.[k] || 'Loading…'}</pre>
                                <Button size="sm" variant="outline" className="mt-2 gap-2" onClick={() => copy(k, captions?.[k] || '')} data-testid={`export-copy-captions-${k}`}>
                                    {copied === k ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} Copy
                                </Button>
                            </TabsContent>
                        ))}
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    );
}
