import React, { useCallback, useState } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { fileToBase64 } from '../utils';
import { UploadedFile } from '../types';

interface FileUploadProps {
  onFileSelect: (file: UploadedFile) => void;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFile = async (file: File) => {
    setError(null);
    
    if (file.type !== 'application/pdf') {
      setError('Please upload a valid PDF file.');
      return;
    }

    // Limit file size to approx 20MB for inlineData stability
    if (file.size > 20 * 1024 * 1024) {
      setError('File size too large. Please upload a PDF smaller than 20MB.');
      return;
    }

    setIsProcessing(true);
    try {
      const base64Data = await fileToBase64(file);
      onFileSelect({
        name: file.name,
        type: file.type,
        size: file.size,
        data: base64Data
      });
    } catch (err) {
      setError('Failed to process file. Please try again.');
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  }, [onFileSelect]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto p-6">
      <div 
        className={`
          relative border-2 border-dashed rounded-2xl p-10 text-center transition-all duration-300
          flex flex-col items-center justify-center min-h-[400px] bg-white
          ${isDragging 
            ? 'border-blue-500 bg-blue-50 scale-[1.02] shadow-xl' 
            : 'border-gray-200 hover:border-gray-300 shadow-sm hover:shadow-md'}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className={`
          w-20 h-20 rounded-full flex items-center justify-center mb-6 transition-colors duration-300
          ${isDragging ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-400'}
        `}>
          {isProcessing ? (
             <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
          ) : (
            <Upload size={40} />
          )}
        </div>

        <h3 className="text-2xl font-bold text-gray-800 mb-2">
          {isProcessing ? 'Processing Document...' : 'Upload your PDF'}
        </h3>
        
        <p className="text-gray-500 mb-8 max-w-sm">
          Drag and drop your PDF document here, or click the button below to browse.
        </p>

        {error && (
          <div className="flex items-center text-red-500 mb-6 bg-red-50 px-4 py-2 rounded-lg text-sm">
            <AlertCircle size={16} className="mr-2" />
            {error}
          </div>
        )}

        <label className="relative">
          <input
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={handleFileInput}
            disabled={isProcessing}
          />
          <span className={`
            px-8 py-3 rounded-xl font-semibold shadow-lg transition-all transform hover:-translate-y-0.5
            ${isProcessing 
              ? 'bg-gray-300 cursor-not-allowed text-gray-500' 
              : 'bg-blue-600 text-white cursor-pointer hover:bg-blue-700 hover:shadow-blue-200'}
          `}>
            Select PDF File
          </span>
        </label>
        
        <div className="mt-8 flex items-center text-xs text-gray-400 uppercase tracking-wider font-semibold">
          <FileText size={14} className="mr-1.5" />
          Supported Format: PDF (Max 20MB)
        </div>
      </div>
    </div>
  );
};