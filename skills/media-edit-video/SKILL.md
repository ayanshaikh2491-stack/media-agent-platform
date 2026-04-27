# Media Edit Video Skill

## Description
Handle all video editing tasks via natural language commands. Uses FFmpeg for processing.

## Triggers
Keywords: trim, cut, split, merge, speed, slow, fast, reverse, rotate, format, compress, gif, thumbnail

## Commands

### trim
Cut a specific portion from video
```
Input: "trim from 0:30 to 1:00" or "cut 0:30-1:00"
Output: Trimmed video saved as {original}_trimmed.{ext}
```

### cut
Remove a section from video
```
Input: "cut from 1:00 to 1:30" or "remove middle section"
Output: Video without cut section saved as {original}_cut.{ext}
```

### split
Split video into multiple parts
```
Input: "split into 4 parts" or "divide video"
Output: Multiple video files: {original}_part1.{ext}, _part2.{ext}, etc.
```

### merge
Combine multiple videos
```
Input: "merge with video2.mp4" (requires second video selected)
Output: Combined video saved as {original}_merged.{ext}
```

### speed
Change video playback speed
```
Input: "speed up 2x" or "slow down to 0.5x" or "make it 1.5x speed"
Speed: 0.25x to 4x range
Output: Speed-adjusted video saved as {original}_sped.{ext}
```

### reverse
Play video backwards
```
Input: "reverse" or "play backwards"
Output: Reversed video saved as {original}_reversed.{ext}
```

### rotate
Rotate video by degrees
```
Input: "rotate 90 degrees" or "flip horizontal"
Output: Rotated video saved as {original}_rotated.{ext}
```

### format
Convert video format
```
Input: "convert to mp4" or "make it webm"
Formats: mp4, webm, avi, mov, mkv
Output: Converted video saved as {original}_converted.{ext}
```

### compress
Reduce video file size
```
Input: "compress" or "reduce quality"
Output: Compressed video saved as {original}_compressed.{ext}
```

### gif
Create animated GIF from video
```
Input: "make gif" or "create animated gif from 0:10-0:15"
Output: GIF file saved as {original}.gif
```

### thumbnail
Extract thumbnail image
```
Input: "get thumbnail" or "screenshot at 0:30"
Output: JPEG image saved as {original}_thumb.jpg
```

## Usage Example
```
User: "trim this video from 30 seconds to 1 minute"
Skill: Detect trim command with timestamps
Skill: Execute FFmpeg trim operation
Skill: Return path to trimmed video
```

## Requirements
- FFmpeg installed and in PATH
- Python ffmpeg-python: `pip install ffmpeg-python`

## FFmpeg Commands Reference
- Trim: `ffmpeg -i input.mp4 -ss 00:00:30 -to 00:01:00 -c copy output.mp4`
- Speed: `ffmpeg -i input.mp4 -filter:v "setpts=0.5*PTS" output.mp4`
- Reverse: `ffmpeg -i input.mp4 -vf reverse output.mp4`