import React, { useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Loader2, Upload, File, X, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/features/auth/AuthContext';

interface DocumentUploaderProps {
    ticketId: string;
    docName: string; // The requirement name (e.g., 'ID Card')
    onUploadComplete: () => void;
}

export const DocumentUploader: React.FC<DocumentUploaderProps> = ({ ticketId, docName, onUploadComplete }) => {
    const { toast } = useToast();
    const { profile } = useAuth();
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;

        const file = e.target.files[0];
        setIsUploading(true);

        try {
            // 1. Upload to Storage Bucket 'ticket-attachments'
            // Path: branch_id/ticket_id/filename
            const fileExt = file.name.split('.').pop();
            const filePath = `${profile?.branch_id}/${ticketId}/${docName.replace(/\s+/g, '_')}_${Date.now()}.${fileExt}`;

            const { error: uploadError } = await supabase.storage
                .from('ticket-documents') // Ensure this bucket exists!
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            // 2. Create Record in ticket_attachments table
            const { error: dbError } = await supabase
                .from('ticket_attachments')
                .insert({
                    ticket_id: ticketId,
                    uploader_id: profile?.id,
                    file_path: filePath,
                    file_name: file.name,
                    file_type: file.type
                });

            if (dbError) throw dbError;

            toast({ title: "File Uploaded", description: `${file.name} saved successfully.` });
            onUploadComplete();

        } catch (error: any) {
            console.error('Upload failed:', error);
            toast({
                title: "Upload Failed",
                description: error.message || "Could not upload file.",
                variant: 'destructive'
            });
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    return (
        <div>
            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                onChange={handleFileSelect}
                accept="image/*,application/pdf"
            />
            <Button
                variant="ghost"
                size="sm"
                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
            >
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4 mr-1" />}
                {isUploading ? 'Uploading...' : 'Upload'}
            </Button>
        </div>
    );
};
