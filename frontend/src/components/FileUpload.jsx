import React, { useState, useCallback } from 'react';

const CHUNK_SIZE = 1024 * 1024; // 1MB chunks
const MIN_SIZE = 5 * 1024 * 1024; // 5MB

const FileUpload = () => {
    const [file, setFile] = useState(null);
    const [progress, setProgress] = useState(0);
    const [status, setStatus] = useState('idle'); // idle, uploading, success, error
    const [message, setMessage] = useState('');

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
        
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            validateAndSetFile(e.dataTransfer.files[0]);
        }
    }, []);

    const handleDragOver = useCallback((e) => {
        e.preventDefault();
        e.stopPropagation();
    }, []);

    const handleFileSelect = (e) => {
        if (e.target.files && e.target.files[0]) {
            validateAndSetFile(e.target.files[0]);
        }
    };

    const validateAndSetFile = (selectedFile) => {
        setStatus('idle');
        setProgress(0);
        setMessage('');

        if (selectedFile.size < MIN_SIZE) {
            setStatus('error');
            setMessage(`File is too small (${(selectedFile.size / 1024 / 1024).toFixed(2)} MB). Minimum size is 5MB.`);
            setFile(null);
            return;
        }

        setFile(selectedFile);
        setMessage(`Selected: ${selectedFile.name} (${(selectedFile.size / 1024 / 1024).toFixed(2)} MB)`);
    };

    const uploadFile = async () => {
        if (!file) return;

        setStatus('uploading');
        setProgress(0);
        setMessage('Starting upload...');

        try {
            // 1. Initialize (optional, but good practice)
            const initRes = await fetch('/upload-init', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename: file.name, size: file.size })
            });

            if (!initRes.ok) {
                const err = await initRes.json();
                throw new Error(err.error || 'Initialization failed');
            }

            // 2. Upload Chunks
            const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
            let uploadedChunks = 0;

            for (let start = 0; start < file.size; start += CHUNK_SIZE) {
                const chunk = file.slice(start, start + CHUNK_SIZE);
                const chunkIndex = Math.floor(start / CHUNK_SIZE);

                const res = await fetch(`/upload-chunk?filename=${encodeURIComponent(file.name)}&chunkIndex=${chunkIndex}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/octet-stream' },
                    body: chunk
                });

                if (!res.ok) {
                    throw new Error('Chunk upload failed');
                }

                uploadedChunks++;
                const percent = Math.round((uploadedChunks / totalChunks) * 100);
                setProgress(percent);
            }

            // 3. Finalize
            setMessage('Finalizing upload...');
            const finalRes = await fetch('/upload-finalize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename: file.name })
            });

            if (!finalRes.ok) {
                const err = await finalRes.json();
                throw new Error(err.error || 'Finalization failed');
            }

            setStatus('success');
            setMessage('Upload completed successfully!');
            setFile(null); // Reset after success

        } catch (err) {
            console.error(err);
            setStatus('error');
            setMessage(`Upload failed: ${err.message}`);
        }
    };

    return (
        <div className="file-upload">
            <div 
                className={`drop-zone ${status === 'uploading' ? 'disabled' : ''}`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onClick={() => document.getElementById('fileInput').click()}
            >
                <input 
                    type="file" 
                    id="fileInput" 
                    style={{ display: 'none' }} 
                    onChange={handleFileSelect} 
                    disabled={status === 'uploading'}
                />
                <p>Drag & Drop file here or Click to Select</p>
                <p style={{ fontSize: '0.8em', color: '#888' }}>(Min size: 5MB)</p>
            </div>

            {message && (
                <div className={status === 'error' ? 'error' : status === 'success' ? 'success' : ''}>
                    {message}
                </div>
            )}

            {status === 'uploading' && (
                <div className="progress-container">
                    <div className="progress-bar" style={{ width: `${progress}%` }}></div>
                </div>
            )}

            {file && status !== 'uploading' && status !== 'success' && (
                <button onClick={uploadFile} style={{ marginTop: '20px' }}>
                    Upload File
                </button>
            )}
        </div>
    );
};

export default FileUpload;
