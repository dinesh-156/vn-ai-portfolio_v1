import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ArrowLeft, ScanLine, Languages, Mic2, Film, Download } from 'lucide-react';
import { STATUS_LABEL } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import TranscribeTab from '@/components/poem/TranscribeTab';
import TranslateTab from '@/components/poem/TranslateTab';
import AudioTab from '@/components/poem/AudioTab';
import VideoTab from '@/components/poem/VideoTab';
import ExportTab from '@/components/poem/ExportTab';
import { Skeleton } from '@/components/ui/skeleton';

export default function PoemDetail() {
    const { id } = useParams();
    const qc = useQueryClient();
    const { data: poem, isLoading, refetch } = useQuery({
        queryKey: ['poem', id], queryFn: () => api.getPoem(id),
    });
    const [tab, setTab] = useState('transcribe');

    // After OCR runs the first time, auto-jump to transcribe (default). After lock -> translate. After translate -> audio. etc.
    useEffect(() => {
        if (!poem) return;
        if (poem.audio_takes?.length > 0 && tab === 'transcribe' && poem.locked) {
            // do nothing — keep user choice
        }
    }, [poem?.id]);

    const onUpdate = (updated) => {
        if (updated) qc.setQueryData(['poem', id], updated);
        qc.invalidateQueries({ queryKey: ['poems'] });
        qc.invalidateQueries({ queryKey: ['cost'] });
    };

    if (isLoading || !poem) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-10 w-48 rounded-lg" />
                <Skeleton className="h-[600px] rounded-xl" />
            </div>
        );
    }

    return (
        <div className="space-y-5" data-testid="poem-detail-page">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <Link to="/library" className="inline-flex items-center text-xs text-muted-foreground hover:text-primary transition-colors mb-2" data-testid="poem-back-to-library">
                        <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back to library
                    </Link>
                    <h1 className="font-gurmukhi text-3xl sm:text-4xl text-foreground truncate" data-testid="poem-detail-title">
                        {poem.title || 'Untitled poem'}
                    </h1>
                    {poem.author && <p className="text-sm text-muted-foreground mt-1">— {poem.author}</p>}
                </div>
                <div className="flex items-center gap-2">
                    <span className={`status-chip status-${poem.status || 'draft'}`} data-testid="poem-status-chip">{STATUS_LABEL[poem.status] || 'Draft'}</span>
                    <Button asChild variant="outline" size="sm" className="gap-2" data-testid="poem-quick-export-button">
                        <a href={api.exportUrl(id)} download>
                            <Download className="h-3.5 w-3.5" /> Export
                        </a>
                    </Button>
                </div>
            </div>

            <Tabs value={tab} onValueChange={setTab} className="w-full" data-testid="poem-workflow-tabs">
                <TabsList className="sticky top-[88px] z-20 w-full grid grid-cols-5 bg-card border border-border/70 p-1 h-auto">
                    <TabsTrigger value="transcribe" data-testid="poem-workflow-tab-transcribe" className="gap-2 data-[state=active]:bg-secondary"><ScanLine className="h-4 w-4" /><span className="hidden sm:inline">Transcribe</span></TabsTrigger>
                    <TabsTrigger value="translate"  data-testid="poem-workflow-tab-translate"  className="gap-2 data-[state=active]:bg-secondary"><Languages className="h-4 w-4" /><span className="hidden sm:inline">Translate</span></TabsTrigger>
                    <TabsTrigger value="audio"      data-testid="poem-workflow-tab-audio"      className="gap-2 data-[state=active]:bg-secondary"><Mic2 className="h-4 w-4" /><span className="hidden sm:inline">Audio</span></TabsTrigger>
                    <TabsTrigger value="video"      data-testid="poem-workflow-tab-video"      className="gap-2 data-[state=active]:bg-secondary"><Film className="h-4 w-4" /><span className="hidden sm:inline">Video</span></TabsTrigger>
                    <TabsTrigger value="export"     data-testid="poem-workflow-tab-export"     className="gap-2 data-[state=active]:bg-secondary"><Download className="h-4 w-4" /><span className="hidden sm:inline">Export</span></TabsTrigger>
                </TabsList>

                <div className="mt-5">
                    <TabsContent value="transcribe"><TranscribeTab poem={poem} onUpdate={onUpdate} /></TabsContent>
                    <TabsContent value="translate"><TranslateTab poem={poem} onUpdate={onUpdate} /></TabsContent>
                    <TabsContent value="audio"><AudioTab poem={poem} onUpdate={onUpdate} /></TabsContent>
                    <TabsContent value="video"><VideoTab poem={poem} onUpdate={onUpdate} /></TabsContent>
                    <TabsContent value="export"><ExportTab poem={poem} onUpdate={onUpdate} /></TabsContent>
                </div>
            </Tabs>
        </div>
    );
}
