import yt_dlp
import sys
import os

query = sys.argv[1]
download_path = sys.argv[2]

ydl_opts = {
    'format': 'bestaudio/best',
    'nocheckcertificate': True,
    'default_search': 'ytsearch1',

    'outtmpl': os.path.join(
        download_path,
        '%(title)s.%(ext)s'
    ),

    'postprocessors': [{
        'key': 'FFmpegExtractAudio',
        'preferredcodec': 'mp3',
        'preferredquality': '192',
    }],
}

try:
    print("Searching and downloading...")

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        ydl.download([query])

    print("DONE")

except Exception as e:
    print(f"ERROR: {e}")
    sys.exit(1)