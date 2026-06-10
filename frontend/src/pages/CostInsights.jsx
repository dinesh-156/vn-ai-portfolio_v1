import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { BarChart3, Coins, TrendingUp, Package } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { STATUS_LABEL } from '@/lib/constants';
import { Skeleton } from '@/components/ui/skeleton';

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export default function CostInsights() {
    const { data, isLoading } = useQuery({ queryKey: ['cost'], queryFn: api.cost });
    const { data: events = [] } = useQuery({ queryKey: ['cost-events'], queryFn: () => fetch(`${process.env.REACT_APP_BACKEND_URL}/api/cost/events`).then(r => r.json()) });

    if (isLoading || !data) return <div className="space-y-4"><Skeleton className="h-10 w-48 rounded-lg" /><Skeleton className="h-96 rounded-xl" /></div>;

    const stepData = Object.entries(data.by_step || {}).map(([step, usd]) => ({ step, usd: Number(usd) }));
    const dayData = Object.entries(data.by_day || {}).sort().map(([day, usd]) => ({ day: day.slice(5), usd: Number(usd) }));
    const statusData = Object.entries(data.poems_by_status || {}).map(([s, n]) => ({ name: STATUS_LABEL[s] || s, value: n }));

    return (
        <div className="space-y-6" data-testid="cost-page">
            <div className="flex items-center gap-3">
                <BarChart3 className="h-6 w-6 text-primary" />
                <h1 className="font-display text-3xl font-semibold">Cost & Insights</h1>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Kpi icon={Coins} label="Total spend (USD)" value={`$${data.total_usd.toFixed(4)}`} testid="cost-monthly-spend" />
                <Kpi icon={Package} label="Poems" value={data.poem_count} testid="cost-poem-count" />
                <Kpi icon={TrendingUp} label="Events" value={data.event_count} testid="cost-events-count" />
                <Kpi icon={Coins} label="Avg / poem" value={data.poem_count > 0 ? `$${(data.total_usd / data.poem_count).toFixed(4)}` : '—'} testid="cost-avg-per-poem" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <Card className="card-soft">
                    <CardContent className="p-5">
                        <h3 className="text-sm font-medium mb-3">Spend by step</h3>
                        <div className="h-64" data-testid="cost-chart-spend-by-step">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stepData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                    <XAxis dataKey="step" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(v) => `$${v.toFixed(3)}`} />
                                    <Tooltip formatter={(v) => `$${Number(v).toFixed(4)}`} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                                    <Bar dataKey="usd" fill="hsl(var(--chart-1))" radius={[6,6,0,0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                <Card className="card-soft">
                    <CardContent className="p-5">
                        <h3 className="text-sm font-medium mb-3">Poems by status</h3>
                        <div className="h-64" data-testid="cost-chart-poems-by-status">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                                        {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                    </Pie>
                                    <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {dayData.length > 0 && (
                <Card className="card-soft">
                    <CardContent className="p-5">
                        <h3 className="text-sm font-medium mb-3">Daily spend</h3>
                        <div className="h-56">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={dayData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                                    <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickFormatter={(v) => `$${v.toFixed(3)}`} />
                                    <Tooltip formatter={(v) => `$${Number(v).toFixed(4)}`} contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                                    <Line type="monotone" dataKey="usd" stroke="hsl(var(--chart-2))" strokeWidth={2.5} dot={{ r: 3 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            )}

            <Card className="card-soft">
                <CardContent className="p-5">
                    <h3 className="text-sm font-medium mb-3">Recent events</h3>
                    <div className="divide-y divide-border/60">
                        {events.slice(0, 12).map((e) => (
                            <div key={e.id} className="py-2 flex items-center justify-between text-sm" data-testid="cost-event-row">
                                <div>
                                    <div className="font-medium capitalize">{e.step}</div>
                                    <div className="text-xs text-muted-foreground">{new Date(e.timestamp).toLocaleString()}</div>
                                </div>
                                <div className="font-mono text-sm">${e.estimated_usd.toFixed(4)}</div>
                            </div>
                        ))}
                        {events.length === 0 && <div className="text-sm text-muted-foreground py-3">No events yet.</div>}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

function Kpi({ icon: Icon, label, value, testid }) {
    return (
        <Card className="card-soft" data-testid={testid}>
            <CardContent className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground text-xs"><Icon className="h-3.5 w-3.5" /> {label}</div>
                <div className="text-2xl font-semibold mt-1">{value}</div>
            </CardContent>
        </Card>
    );
}
