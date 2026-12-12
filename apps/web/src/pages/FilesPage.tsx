import React, { useEffect, useState } from 'react';
import { api } from '../lib/axios';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { Folder, Upload, FileText, Image as ImageIcon, Trash2, Download } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export const FilesPage: React.FC = () => {
  const [files, setFiles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [fileToUpload, setFileToUpload] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const { currentOrg } = useAuthStore();

  useEffect(() => {
    if (currentOrg) fetchFiles();
  }, [currentOrg]);

  async function fetchFiles() {
    setIsLoading(true);
    try {
      const res: any = await api.get(`/files?organizationId=${currentOrg?._id}`);
      setFiles(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileToUpload || !currentOrg) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', fileToUpload);
      formData.append('organizationId', currentOrg._id);

      await api.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setIsUploadOpen(false);
      setFileToUpload(null);
      fetchFiles();
    } catch (err: any) {
      alert(err.message || 'File upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete file permanently?')) return;
    try {
      await api.delete(`/files/${id}`);
      fetchFiles();
    } catch (err: any) {
      alert(err.message || 'Failed to delete file');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100">Document Repository</h1>
          <p className="text-xs text-slate-400">Secure Cloudinary / AWS S3 file storage for meeting documents</p>
        </div>
        <Button onClick={() => setIsUploadOpen(true)} icon={<Upload className="w-4 h-4" />}>
          Upload Document
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : files.length === 0 ? (
        <Card className="text-center py-12 space-y-3">
          <Folder className="w-12 h-12 mx-auto text-slate-600" />
          <h3 className="text-base font-bold text-slate-200">No Files Uploaded</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Upload PDFs, presentations, or meeting notes to keep team documents centralized.
          </p>
          <Button onClick={() => setIsUploadOpen(true)} size="sm">
            Upload Document
          </Button>
        </Card>
      ) : (
        <Card className="divide-y divide-slate-800">
          {files.map((file) => (
            <div key={file._id} className="py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-brand-400 shrink-0">
                  {file.mimeType?.includes('image') ? <ImageIcon className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-100">{file.filename}</p>
                  <p className="text-[10px] text-slate-400">
                    {(file.size / 1024 / 1024).toFixed(2)} MB • Uploaded by {file.ownerId?.name || 'User'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={file.url}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button onClick={() => handleDelete(file._id)} className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </Card>
      )}

      <Modal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} title="Upload Document">
        <form onSubmit={handleUpload} className="space-y-4">
          <input
            type="file"
            onChange={(e) => setFileToUpload(e.target.files?.[0] || null)}
            className="w-full text-xs text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-600 file:text-white hover:file:bg-brand-500 cursor-pointer"
            required
          />
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button variant="ghost" type="button" onClick={() => setIsUploadOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={isUploading}>Upload File</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
