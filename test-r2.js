require('dotenv').config();
const{ PutObjectCommand } = require('@aws-sdk/client-s3')
const r2 = require('./r2');

async function test() {
    const command = new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME,
        Key: 'test.txt',
        Body: 'Hello from MusicSync',
        ContentType: 'text/plain',
    });

    await r2.send(command);

    console.log('successfully uploaded test.txt to R2');
}

test().catch((err)=>{{console.log(err)}});