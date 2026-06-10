import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Upload, BookOpen, Coins, Package, Feather, Sparkles, Languages, Mic2, Film } from 'lucide-react';
import PoemCard from '@/components/PoemCard';
import { Skeleton } from '@/components/ui/skeleton';

export default function Dashboard() {
    const { data: poems = [], isLoading } = useQuery({ queryKey: ['poems'], queryFn: api.listPoems });
    const { data: cost } = useQuery({ queryKey: ['cost'], queryFn: api.cost });

    const totalPoems = poems.length;
    const exportsReady = poems.filter(p => p.status === 'exported' || p.videos?.length > 0).length;
    const monthlySpend = cost?.total_usd ?? 0;
    const recent = poems.slice(0, 6);

    return (
        <div className="space-y-8" data-testid="dashboard-page">
            {/* Hero */}
            <section className="card-soft p-6 sm:p-8 lg:p-10 relative overflow-hidden">
                <div className="absolute inset-0 -z-10" style={{
                    background: 'radial-gradient(900px circle at 10% 0%, rgba(242,178,51,0.15), transparent 55%), radial-gradient(700px circle at 95% 10%, rgba(110,31,27,0.10), transparent 60%)'
                }} />
                <div className="grid lg:grid-cols-2 gap-8 items-center">
                    <div>
                        <div className="inline-flex items-center gap-2 rounded-full bg-accent/20 text-foreground/80 border border-accent/30 px-3 py-1 text-xs mb-4">
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Handwritten → Audio + Video, in your Punjabi voice</span>
                        </div>
                        <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-foreground">
                            <span className="font-gurmukhi text-primary block mb-2">ਦਿਲ ਦੀਆਂ ਗੱਲਾਂ</span>
                            Bring your poems alive.
                        </h1>
                        <p className="mt-4 text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                            Upload a photograph of any handwritten Punjabi poem. Dhvani extracts the Gurmukhi text, translates it into 5 languages, recites it in authentic Punjabi voices, and renders share-ready videos — all in minutes.
                        </p>
                        <div className="mt-6 flex flex-wrap gap-3">
                            <Link to="/upload">
                                <Button size="lg" data-testid="dashboard-upload-cta" className="gap-2">
                                    <Upload className="h-4 w-4" /> Upload new poem
                                </Button>
                            </Link>
                            <Link to="/library">
                                <Button size="lg" variant="outline" className="gap-2">
                                    <BookOpen className="h-4 w-4" /> Open library
                                </Button>
                            </Link>
                        </div>
                    </div>

                    {/* KPIs */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <Kpi icon={BookOpen} label="Poems" value={totalPoems} testid="dashboard-kpi-poems-remaining" />
                        <Kpi icon={Coins} label="Spend (USD)" value={`$${monthlySpend.toFixed(3)}`} testid="dashboard-kpi-monthly-spend" />
                        <Kpi icon={Package} label="Ready to share" value={exportsReady} testid="dashboard-kpi-exports-ready" />
                    </div>
                </div>
            </section>

            {/* Workflow strip */}
            <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                {[
                    { icon: Upload, label: 'Upload', sub: 'Photo of poem' },
                    { icon: Feather, label: 'Transcribe', sub: 'Gurmukhi text' },
                    { icon: Languages, label: 'Translate', sub: '5 languages' },
                    { icon: Mic2, label: 'Recite', sub: 'Punjabi voices' },
                    { icon: Film, label: 'Video', sub: 'Reel-ready MP4' },
                ].map((s, i) => (
                    <div key={s.label} className="card-soft p-4 flex items-center gap-3">
                        <div className="h-9 w-9 rounded-lg bg-accent/15 text-primary flex items-center justify-center">
                            <s.icon className="h-4 w-4" />
                        </div>
                        <div>
                            <div className="text-xs text-muted-foreground">Step {i+1}</div>
                            <div className="text-sm font-medium">{s.label}</div>
                            <div className="text-xs text-muted-foreground">{s.sub}</div>
                        </div>
                    </div>
                ))}
            </section>

            {/* Recent poems */}
            <section>
                <div className="flex items-end justify-between mb-4">
                    <div>
                        <h2 className="font-display text-2xl font-semibold tracking-tight">Recent poems</h2>
                        <p className="text-sm text-muted-foreground">Pick up where you left off.</p>
                    </div>
                    <Link to="/library" className="text-sm text-primary hover:underline" data-testid="dashboard-view-all-link">View all →</Link>
                </div>
                {isLoading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                        {[0,1,2].map(i => <Skeleton key={i} className="h-72 rounded-xl" />)}
                    </div>
                ) : recent.length === 0 ? (
                    <EmptyState />
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                        {recent.map(p => <PoemCard key={p.id} poem={p} />)}
                    </div>
                )}
            </section>
        </div>
    );
}

function Kpi({ icon: Icon, label, value, testid }) {
    return (
        <Card className="card-soft" data-testid={testid}>
            <CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground text-xs">
                    <Icon className="h-3.5 w-3.5" /> {label}
                </div>
                <div className="text-2xl font-semibold mt-1">{value}</div>
            </CardContent>
        </Card>
    );
}

function EmptyState() {
    return (
        <div className="card-soft p-10 text-center" data-testid="dashboard-empty-state">
            <div className="phulkari-strip mx-auto mb-6 max-w-xs" aria-hidden />
            <Feather className="h-10 w-10 mx-auto text-primary" />
            <h3 className="mt-3 font-display text-2xl font-semibold">Your first poem awaits</h3>
            <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
                Snap a photo of one of your handwritten poems and upload it here. Dhvani will handle the rest.
            </p>
            <Link to="/upload"><Button className="mt-5 gap-2" data-testid="empty-state-upload-button"><Upload className="h-4 w-4"/>Upload poem</Button></Link>
        </div>
    );
}
