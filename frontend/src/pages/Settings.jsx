import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Settings as SettingsIcon, KeyRound, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function Settings() {
    const { data: health } = useQuery({ queryKey: ['health'], queryFn: api.health });

    const KeyRow = ({ label, ok }) => (
        <div className="flex items-center justify-between py-3 border-b border-border/60 last:border-b-0">
            <div className="flex items-center gap-3">
                <KeyRound className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">{label}</span>
            </div>
            {ok ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(47,107,87,0.14)] text-[rgb(47,107,87)] border border-[rgba(47,107,87,0.25)] px-2.5 py-1 text-xs">
                    <CheckCircle2 className="h-3 w-3" /> Configured
                </span>
            ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 text-destructive border border-destructive/30 px-2.5 py-1 text-xs">
                    <AlertTriangle className="h-3 w-3" /> Missing
                </span>
            )}
        </div>
    );

    return (
        <div className="space-y-6 max-w-3xl" data-testid="settings-page">
            <div className="flex items-center gap-3">
                <SettingsIcon className="h-6 w-6 text-primary" />
                <h1 className="font-display text-3xl font-semibold">Settings</h1>
            </div>

            <Card className="card-soft">
                <CardContent className="p-5">
                    <h3 className="text-sm font-medium mb-3">Integration keys</h3>
                    <KeyRow label="Emergent LLM Key (Gemini OCR + Translation)" ok={!!health?.emergent_llm_key} />
                    <KeyRow label="Sarvam AI API Key (Punjabi TTS)" ok={!!health?.sarvam_key} />
                    <p className="text-xs text-muted-foreground mt-3">Keys are stored on the server in <code className="font-mono">/app/backend/.env</code> and never exposed to the browser.</p>
                </CardContent>
            </Card>

            <Card className="card-soft">
                <CardContent className="p-5">
                    <h3 className="text-sm font-medium mb-3">About Dhvani</h3>
                    <p className="text-sm text-muted-foreground">
                        Dhvani is a Punjabi poetry studio for transcribing handwritten Gurmukhi poems, translating them into Hindi, English, Urdu, Shahmukhi and Pashto, and producing share-ready audio + video using authentic Indic voices.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
