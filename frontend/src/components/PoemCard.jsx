import React from 'react';
import { Link } from 'react-router-dom';
import { fileUrl } from '@/lib/api';
import { STATUS_LABEL } from '@/lib/constants';
import { ArrowRight, Feather } from 'lucide-react';

export default function PoemCard({ poem }) {
    const status = poem.status || 'draft';
    return (
        <Link to={`/poems/${poem.id}`} data-testid="poem-card" className="card-soft card-hover overflow-hidden block group">
            <div className="aspect-[4/3] bg-secondary relative overflow-hidden">
                {poem.image_url ? (
                    <img src={fileUrl(poem.image_url)} alt={poem.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground"><Feather className="h-8 w-8" /></div>
                )}
                <div className="absolute top-3 left-3">
                    <span className={`status-chip status-${status}`} data-testid="poem-card-status">{STATUS_LABEL[status] || status}</span>
                </div>
            </div>
            <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="font-gurmukhi text-lg text-foreground truncate" data-testid="poem-card-title">
                            {poem.title || 'Untitled'}
                        </h3>
                        {poem.author && <p className="text-xs text-muted-foreground truncate">— {poem.author}</p>}
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1 group-hover:text-primary transition-colors" />
                </div>
                <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{poem.lines?.length || 0} lines</span>
                    <span>·</span>
                    <span>{Object.keys(poem.translations || {}).length} translations</span>
                    <span>·</span>
                    <span>{poem.audio_takes?.length || 0} audio</span>
                </div>
            </div>
        </Link>
    );
}
