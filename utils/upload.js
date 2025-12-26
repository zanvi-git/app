import * as FileSystem from 'expo-file-system';
import * as Crypto from 'expo-crypto';
import axios from 'axios';

const CHUNK_SIZE = 4 * 1024 * 1024; // 4MB

export const uploadFile = async (uri, category, serverUrl, apiKey, onProgress) => {
    try {
        const fileInfo = await FileSystem.getInfoAsync(uri);
        if (!fileInfo.exists) throw new Error('File does not exist');

        const fileSize = fileInfo.size;
        const filename = uri.split('/').pop();
        const fileId = `${Date.now()}_${Math.random().toString(36).substring(7)}`;
        const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);

        console.log(`Starting upload: ${filename}, ${totalChunks} chunks`);

        for (let i = 0; i < totalChunks; i++) {
            const start = i * CHUNK_SIZE;
            const length = Math.min(CHUNK_SIZE, fileSize - start);

            // Read chunk as base64
            const chunkBase64 = await FileSystem.readAsStringAsync(uri, {
                encoding: FileSystem.EncodingType.Base64,
                position: start,
                length: length
            });

            // Calculate checksum of the chunk
            // Note: Expo Crypto needs the content to be hashed. 
            // For larger chunks, this might be intensive.
            const checksum = await Crypto.digestStringAsync(
                Crypto.CryptoDigestAlgorithm.SHA256,
                chunkBase64 // We'll hash the base64 for simplicity here, or we could hash raw if RN supported it better
            );

            // Prepare form data
            const formData = new FormData();
            formData.append('filename', filename);
            formData.append('chunk_index', i.toString());
            formData.append('total_chunks', totalChunks.toString());
            formData.append('file_id', fileId);
            formData.append('category', category);
            formData.append('checksum', checksum);

            // Convert base64 back to a blob-like structure for FormData if needed, 
            // or just send as a file part. Expo's FormData handles this specifically.
            // In RN, we usually attach a file reference. But since we need chunks, 
            // we might need to write the chunk to a temp file.

            const chunkPath = `${FileSystem.cacheDirectory}chunk_${i}`;
            await FileSystem.writeAsStringAsync(chunkPath, chunkBase64, {
                encoding: FileSystem.EncodingType.Base64
            });

            formData.append('chunk', {
                uri: chunkPath,
                name: `chunk_${i}`,
                type: 'application/octet-stream'
            });

            const response = await axios.post(`${serverUrl}/upload/chunked`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    'X-API-Key': apiKey
                },
                onUploadProgress: (progressEvent) => {
                    // This is progress for the CURRENT chunk
                    const chunkProgress = progressEvent.loaded / progressEvent.total;
                    const overallProgress = ((i + chunkProgress) / totalChunks) * 100;
                    if (onProgress) onProgress(overallProgress);
                }
            });

            // Clean up temp chunk file
            await FileSystem.deleteAsync(chunkPath, { idempotent: true });

            if (response.status !== 200) {
                throw new Error(`Chunk upload failed: ${response.data.error || response.statusText}`);
            }
        }

        // Merge chunks
        const mergeResponse = await axios.post(`${serverUrl}/upload/merge/${fileId}`, {}, {
            headers: { 'X-API-Key': apiKey }
        });

        if (mergeResponse.status !== 201) {
            throw new Error(`Merge failed: ${mergeResponse.data.error || mergeResponse.statusText}`);
        }

        return mergeResponse.data;
    } catch (error) {
        console.error('Upload error:', error);
        throw error;
    }
};
