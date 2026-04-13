import yt_dlp
import sys

query = sys.argv[1]

ydl_opts = {
    'format': 'bestaudio/best',
    'nocheckcertificate': True,
    'default_search': 'ytsearch1',
    'postprocessors': [{
        'key': 'FFmpegExtractAudio',
        'preferredcodec': 'mp3',
        'preferredquality': '192',
    }],
    'outtmpl': '%(title)s.%(ext)s',
}

try:
    print("Searching and downloading...")
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        ydl.download([query])
    print("DONE")
except Exception as e:
    print(f"ERROR: {e}")