const express = require('express');
const { spawn } = require('child_process');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.post('/download', (req, res) => {
    const { song, artist } = req.body;

    const query = `${song} ${artist}`;

    const py = spawn('python', ['download.py', query]);

    let output = '';
    let errorOutput = '';

    py.stdout.on('data', (data) => {
        output += data.toString();
        console.log(data.toString());
    });

    py.stderr.on('data', (data) => {
        errorOutput += data.toString();
        console.error(data.toString());
    });

    py.on('close', (code) => {
        if (code === 0) {
            res.json({ success: true, message: "Downloaded" });
        } else {
            res.status(500).json({
                success: false,
                error: errorOutput
            });
        }
    });
});

app.listen(3000, () => console.log("Server running on port 3000"));