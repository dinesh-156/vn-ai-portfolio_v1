import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Upload, Image as ImageIcon, X } from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function UploadPage() {
    const navigate = useNavigate();
    const [file, setFile] = useState(null);
    const [title, setTitle] = useState('');
    const [preview, setPreview] = useState(null);
    const [dragOver, setDragOver] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const fileInputRef = useRef(null);

    const handleFile = (f) => {
        if (!f) return;
        if (!/^image\//.test(f.type)) {
            toast.error('Please pick an image file.');
            return;
        }
        setFile(f);
        const reader = new FileReader();
        reader.onload = (e) => setPreview(e.target.result);
        reader.readAsDataURL(f);
    };

    const submit = async () => {
        if (!file) {
            toast.error('Pick an image first.');
            return;
        }
        setSubmitting(true);
        try {
            const poem = await api.uploadPoem(file, title.trim());
            toast.success('Poem uploaded · ready to transcribe');
            navigate(`/poems/${poem.id}`);
        } catch (e) {
            toast.error(e?.response?.data?.detail || 'Upload failed');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6" data-testid="upload-page">
            <div>
                <h1 className="font-display text-3xl font-semibold">Upload a poem</h1>
                <p className="text-sm text-muted-foreground mt-1">Drop a clear photograph of your handwritten Punjabi poem. JPG, PNG, or WebP.</p>
            </div>

            <Card className="card-soft">
                <CardContent className="p-6 space-y-5">
                    <div
                        data-testid="upload-dropzone"
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files?.[0]); }}
                        className={cn(
                            'rounded-xl border-2 border-dashed border-border/70 p-8 text-center cursor-pointer transition-colors',
                            dragOver && 'bg-accent/10 border-accent ring-2 ring-ring'
                        )}
                    >
                        {!preview ? (
                            <>
                                <div className="mx-auto h-12 w-12 rounded-full bg-accent/15 text-primary flex items-center justify-center">
                                    <Upload className="h-5 w-5" />
                                </div>
                                <p className="mt-3 text-sm">Drag and drop your image, or <span className="text-primary font-medium">click to browse</span></p>
                                <p className="text-xs text-muted-foreground mt-1">Best with sharp, well-lit photos. Max ~10MB.</p>
                            </>
                        ) : (
                            <div className="relative">
                                <img src={preview} alt="preview" className="max-h-96 mx-auto rounded-lg" data-testid="upload-image-preview" />
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={(e) => { e.stopPropagation(); setFile(null); setPreview(null); }}
                                    className="absolute top-2 right-2 gap-1"
                                    data-testid="upload-clear-button"
                                >
                                    <X className="h-3.5 w-3.5" /> Remove
                                </Button>
                            </div>
                        )}
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleFile(e.target.files?.[0])}
                            className="hidden"
                            data-testid="upload-file-input"
                        />
                    </div>

                    <div>
                        <Label htmlFor="title">Poem title (optional)</Label>
                        <Input
                            id="title"
                            placeholder="e.g. ਖਾਲੀ ਸੀ ਸੱਜਣਾਂ"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="mt-1 font-gurmukhi"
                            data-testid="upload-title-input"
                        />
                        <p className="text-xs text-muted-foreground mt-1">Leave empty and Dhvani will infer the title from your handwriting after OCR.</p>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <Button variant="outline" onClick={() => navigate('/')} data-testid="upload-cancel-button">Cancel</Button>
                        <Button onClick={submit} disabled={!file || submitting} className="gap-2" data-testid="upload-poem-primary-button">
                            <ImageIcon className="h-4 w-4" />
                            {submitting ? 'Uploading…' : 'Upload poem'}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
