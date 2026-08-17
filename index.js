require('dotenv').config();

const express = require('express');
const { spawn } = require('child_process');
const cors = require('cors');

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const {
    PutObjectCommand
} = require('@aws-sdk/client-s3');

const r2 = require('./r2');

const app = express();

app.use(cors());
app.use(express.json());


app.post('/api/download', async (req, res) => {

    const { song, artist } = req.body;

    if (!song || !artist) {
        return res.status(400).json({
            success: false,
            error: 'Song and artist are required'
        });
    }

    const query = `${song} ${artist}`;

    // Create a unique temporary directory
    const tempDir = await fs.promises.mkdtemp(
        path.join(os.tmpdir(), 'musicsync-')
    );

    console.log('Temporary directory:', tempDir);

    try {

        // Run Python downloader
        const py = spawn('python', [
            'download.py',
            query,
            tempDir
        ]);

        let output = '';
        let errorOutput = '';

        py.stdout.on('data', (data) => {
            const text = data.toString();

            output += text;

            console.log('[yt-dlp]', text);
        });

        py.stderr.on('data', (data) => {
            const text = data.toString();

            errorOutput += text;

            console.error('[yt-dlp]', text);
        });

        py.on('close', async (code) => {

            try {

                // Check if Python downloader failed
                if (code !== 0) {
                    await fs.promises.rm(tempDir, {
                        recursive: true,
                        force: true
                    }).catch(() => {});

                    return res.status(500).json({
                        success: false,
                        error: errorOutput || 'Download failed'
                    });
                }

                // Find the downloaded audio file
                const files = await fs.promises.readdir(tempDir);

                const audioFile = files.find(file => {
                    const ext = path.extname(file).toLowerCase();

                    return ext === '.mp3' || ext === '.webm';
                });

                if (!audioFile) {

                    await fs.promises.rm(tempDir, {
                        recursive: true,
                        force: true
                    }).catch(() => {});

                    return res.status(500).json({
                        success: false,
                        error: 'No MP3 or WebM file was created'
                    });
                }

                const localFilePath = path.join(
                    tempDir,
                    audioFile
                );

                console.log('Downloaded file:', localFilePath);

                // Detect file extension
                const extension = path
                    .extname(audioFile)
                    .toLowerCase();

                // Determine MIME type
                let contentType;

                if (extension === '.mp3') {
                    contentType = 'audio/mpeg';
                } else if (extension === '.webm') {
                    contentType = 'audio/webm';
                }

                // Generate unique filename for R2
                const objectKey = `songs/${crypto.randomUUID()}${extension}`;

                console.log('Uploading to R2:', objectKey);

                // Read file as a stream
                const fileStream = fs.createReadStream(
                    localFilePath
                );

                // Upload to R2
                await r2.send(
                    new PutObjectCommand({
                        Bucket: process.env.R2_BUCKET_NAME,
                        Key: objectKey,
                        Body: fileStream,
                        ContentType: contentType,
                    })
                );

                console.log('Uploaded successfully to R2');

                // Delete temporary files
                await fs.promises.rm(tempDir, {
                    recursive: true,
                    force: true
                });

                console.log('Temporary files deleted');

                // Send response
                res.json({
                    success: true,
                    message: 'Downloaded and uploaded to R2',
                    key: objectKey,
                    filename: audioFile
                });

            } catch (error) {

                console.error('Processing error:', error);

                // Clean up temporary files
                await fs.promises.rm(tempDir, {
                    recursive: true,
                    force: true
                }).catch(() => {});

                res.status(500).json({
                    success: false,
                    error: error.message
                });
            }
        });

    } catch (error) {

        console.error('Server error:', error);

        // Clean up temporary files
        await fs.promises.rm(tempDir, {
            recursive: true,
            force: true
        }).catch(() => {});

        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});


app.listen(8001, () => {
    console.log('Server running on port 8001');
});