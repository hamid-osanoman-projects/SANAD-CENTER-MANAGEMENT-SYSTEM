
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Upload, FileText, CheckCircle, Loader2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface DocumentUploadProps {
    ticketId: string;
    docName: string;
    onUploadComplete?: () => void;
}

export const DocumentUpload: React.FC<DocumentUploadProps> = ({ ticketId, docName, onUploadComplete }) => {
    const [isUploading, setIsUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
    const { toast } = useToast();

    // Mock upload for prototype if bucket doesn't exist
    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        setProgress(0);

        try {
            // Check if bucket exists/upload works
            // For this prototype, we'll try to upload, if it fails we mock it to show UI flow
            const fileName = `${ticketId}/${Date.now()}-${file.name}`;

            // Simulation of progress
            const interval = setInterval(() => {
                setProgress(prev => {
                    if (prev >= 90) return prev;
                    return prev + 10;
                });
            }, 300);

            // Attempt actual upload
            const { data, error } = await supabase.storage
                .from('documents')
                .upload(fileName, file);

            clearInterval(interval);
            setProgress(100);

            if (error) {
                console.error("Storage upload failed:", error);
                // For 'real connection' request, we should throw here to alert the user
                throw error;
            }

            const { data: publicUrlData } = supabase.storage
                .from('documents')
                .getPublicUrl(data?.path || '');

            // Save reference in ticket_attachments table (we defined this in schema!)
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const { error: dbError } = await (supabase.from('ticket_attachments') as any)
                .insert({
                    ticket_id: ticketId,
                    file_name: file.name,
                    file_url: publicUrlData.publicUrl,
                    document_type: docName,
                    uploaded_by: (await supabase.auth.getUser()).data.user?.id
                });

            if (dbError) throw dbError;

            setUploadedUrl(URL.createObjectURL(file)); // Local preview
            toast({ title: "Document Uploaded", description: `${docName} has been attached.` });
            if (onUploadComplete) onUploadComplete();

        } catch (error: any) {
            toast({
                title: "Upload Failed",
                description: error.message,
                variant: 'destructive'
            });
            setProgress(0);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="border rounded-lg p-4 bg-white dark:bg-gray-800">
            <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-sm flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-500" />
                    {docName}
                </span>
                {uploadedUrl ? (
                    <span className="text-green-600 text-xs font-bold flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" /> Uploaded
                    </span>
                ) : (
                    <span className="text-gray-400 text-xs">Required</span>
                )}
            </div>

            {!uploadedUrl ? (
                <div className="relative">
                    <input
                        type="file"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                        onChange={handleUpload}
                        disabled={isUploading}
                        accept="image/*,application/pdf"
                    />
                    <Button variant="outline" className="w-full dashed-border" disabled={isUploading}>
                        {isUploading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                {progress}%
                            </>
                        ) : (
                            <>
                                <Upload className="mr-2 h-4 w-4" />
                                Select File
                            </>
                        )}
                    </Button>
                </div>
            ) : (
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="w-full text-green-600 border-green-200 bg-green-50">
                        View
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setUploadedUrl(null)}>
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            )}
        </div>
    );
};
