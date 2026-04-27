# Media Edit Audio Skill

## Description
Handle all audio editing tasks via natural language commands. Uses FFmpeg for processing.

## Triggers
Keywords: volume, music, audio, sound, fade, trim, merge, format, mp3, wav, reverse, vocal, instrumental

## Commands

### volume
Adjust audio volume
```
Input: "increase volume" or "make it louder 2x" or "volume at 50%"
Output: Volume-adjusted audio saved as {original}_vol.{ext}
```

### trim
Cut a specific portion from audio
```
Input: "trim first 30 seconds" or "cut from 1:00 to 2:00"
Output: Trimmed audio saved as {original}_trimmed.{ext}
```

### fade
Add fade in/out effects
```
Input: "add fade out" or "fade in over 3 seconds" or "fade both ends"
Output: Faded audio saved as {original}_faded.{ext}
```

### merge
Combine audio files
```
Input: "merge with track2.mp3" (requires second audio selected)
Output: Combined audio saved as {original}_merged.{ext}
```

### format
Convert audio format
```
Input: "convert to mp3" or "make it wav"
Formats: mp3, wav, ogg, flac, aac, m4a
Output: Converted audio saved as {original}_converted.{ext}
```

### reverse
Reverse audio playback
```
Input: "reverse" or "play backwards"
Output: Reversed audio saved as {original}_reversed.{ext}
```

### extract-vocals
Remove vocals to create instrumental (if understood)
```
Input: "remove vocals" or "make instrumental"
Output: Instrumental version saved as {original}_instrumental.{ext}
```

### compress
Reduce audio file size
```
Input: "compress" or "reduce size"
Output: Compressed audio saved as {original}_compressed.{ext}
```

## Usage Example
```
User: "increase the volume and add fade out"
Skill: Detect volume and fade commands
Skill: Execute FFmpeg commands in sequence
Skill: Return path to processed audio
```

## Requirements
- FFmpeg installed and in PATH
- Python ffmpeg-python: `pip install ffmpeg-python`

## FFmpeg Commands Reference
- Volume: `ffmpeg -i input.mp3 -vol 200 -c:a copy output.mp3` (200 = 2x volume)
- Fade out: `ffmpeg -i input.mp3 -af "afade=t=out:st=30:d=5" output.mp3`
- Trim: `ffmpeg -i input.mp3 -ss 0 -to 30 -c:a copy output.mp3`