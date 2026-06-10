import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PoemCard from '@/components/PoemCard';
import { STATUS_LABEL } from '@/lib/constants';
import { Search, Library as LibraryIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function Library() {
    const { data: poems = [], isLoading } = useQuery({ queryKey: ['poems'], queryFn: api.listPoems });
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');

    const filtered = useMemo(() => {
        let r = poems;
        if (status !== 'all') r = r.filter(p => (p.status || 'draft') === status);
        if (search.trim()) {
            const q = search.toLowerCase();
            r = r.filter(p =>
                (p.title || '').toLowerCase().includes(q) ||
                (p.author || '').toLowerCase().includes(q) ||
                (p.punjabi_text || '').toLowerCase().includes(q)
            );
        }
        return r;
    }, [poems, search, status]);

    return (
        <div className="space-y-6" data-testid="library-page">
            <div className="flex items-center gap-3">
                <LibraryIcon className="h-6 w-6 text-primary" />
                <h1 className="font-display text-3xl font-semibold">Library</h1>
                <span className="ml-2 text-sm text-muted-foreground">{poems.length} poem{poems.length === 1 ? '' : 's'}</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by title, author or text…"
                        className="pl-9"
                        data-testid="poem-library-search-input"
                    />
                </div>
                <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger className="w-full sm:w-56" data-testid="poem-library-status-filter">
                        <SelectValue placeholder="Filter by status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All statuses</SelectItem>
                        {Object.entries(STATUS_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>

            {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {[0,1,2,3,4,5].map(i => <Skeleton key={i} className="h-72 rounded-xl" />)}
                </div>
            ) : filtered.length === 0 ? (
                <div className="card-soft p-10 text-center text-muted-foreground" data-testid="library-empty-state">
                    No poems match your filters.
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6" data-testid="poem-library-table">
                    {filtered.map(p => <PoemCard key={p.id} poem={p} />)}
                </div>
            )}
        </div>
    );
}
