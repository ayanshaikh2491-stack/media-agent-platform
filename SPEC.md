# MediaEditor - Real Working Platform

## Concept & Vision

A cinematic media editing studio in your browser. Dark, focused, professional — like a film colorist's workstation. Upload any media, chat what you want, get results. No learning curve, just creative flow.

## Design Language

### Aesthetic Direction
**"Cinematic Studio"** — Inspired by DaVinci Resolve and film editing suites. Deep blacks with amber highlights, professional and focused.

### Color Palette
```css
--bg-deep: #08080A;
--bg-surface: #111114;
--bg-elevated: #1A1A1F;
--border: #2A2A32;
--text-primary: #F5F5F7;
--text-secondary: #8A8A94;
--text-muted: #5A5A64;
--accent: #F5A623;      /* Amber - main accent */
--accent-hover: #FFB940;
--success: #34C759;
--error: #FF453A;
--processing: #0A84FF;
```

### Typography
- **Display:** "Space Grotesk" for headings — geometric, modern
- **Body:** "IBM Plex Sans" for UI text — clean, technical
- **Mono:** "IBM Plex Mono" for timestamps, file names, code

### Spatial System
- 8px base grid
- Generous padding in main areas (32px+)
- Tight, efficient file/chat lists
- Asymmetric layout: 65% preview area, 35% chat/tools

### Motion Philosophy
- Subtle, professional — not bouncy/playful
- 200ms ease-out for hovers
- 300ms for panel transitions
- Pulsing amber glow on processing states
- Smooth fade-in for new messages

### Visual Assets
- Lucide icons (consistent stroke weight)
- Subtle noise texture overlay on surfaces
- Thin 1px borders, not heavy shadows
- Rounded corners: 8px for cards, 12px for main containers

## Layout & Structure

```
┌─────────────────────────────────────────────────────────────────┐
│  LOGO                              [Upload] [Files] [Settings]  │
├────────────────────────────────────┬────────────────────────────┤
│                                    │                            │
│         PREVIEW AREA               │      CHAT PANEL            │
│                                    │                            │
│   [Media display or drop zone]     │   ┌──────────────────┐     │
│                                    │   │ AI Assistant     │     │
│                                    │   │ "What would you  │     │
│                                    │   │ like to edit?"   │     │
│                                    │   └──────────────────┘     │
│                                    │                            │
│                                    │   [User message]           │
│                                    │   [AI response]            │
│                                    │                            │
│                                    │   ┌──────────────────┐     │
│                                    │   │ Type your edit   │     │
├────────────────────────────────────┤   │ command...       │     │
│  File: video.mp4  Size: 45MB       │   └──────────────────┘     │
│  [Download] [Delete] [New File]    │   [Send]                   │
└────────────────────────────────────┴────────────────────────────┘
```

### Responsive Strategy
- Desktop: Side-by-side preview + chat
- Tablet: Stacked, preview on top
- Mobile: Full-screen chat with preview modal

## Features & Interactions

### 1. File Upload
- **Drop zone** in preview area — drag & drop or click to browse
- Accepts: images (jpg, png, webp, gif), videos (mp4, webm, mov), audio (mp3, wav, ogg)
- On drop: Show file info, upload to server, generate thumbnail
- Error: Red border flash, error message toast

### 2. Chat Interface
- Natural language input: "resize to 800x600", "remove background", "add fade out"
- AI parses command, shows what it understood: "🎬 I'll resize your video to 800x600"
- Processing: Pulsing amber indicator
- Complete: Shows result with download link
- Error: Red message with retry button

### 3. Supported Edits
**Images:**
- Resize: "resize to 800x600" or "make it 50% smaller"
- Crop: "crop to square", "crop center 400x400"
- Rotate: "rotate 90 degrees"
- Format: "convert to png"
- Filters: "add blur", "make it grayscale"

**Videos:**
- Trim: "trim from 0:30 to 1:00"
- Speed: "speed up 2x", "slow to 0.5x"
- Reverse: "reverse"
- Format: "convert to mp4"
- Thumbnail: "get thumbnail at 0:15"
- GIF: "make gif from 0:05-0:10"

**Audio:**
- Trim: "trim first 30 seconds"
- Volume: "increase volume 2x"
- Fade: "add fade out"
- Format: "convert to mp3"

### 4. Preview Area
- Shows current media with zoom controls
- Image: Fit to container, click to expand
- Video: Custom player with progress bar, volume
- Audio: Waveform visualization with play button
- Empty: Animated drop zone with dashed border

### 5. File Management
- File list panel showing all uploaded files
- Click to switch active file
- Delete with confirmation
- Download processed files

## Component Inventory

### Upload Drop Zone
- **Default:** Dashed border (#2A2A32), icon + "Drop file or click to upload"
- **Hover:** Border becomes amber, subtle glow
- **Dragging:** Pulsing amber border, "Release to upload" text
- **Uploading:** Progress bar, file name, cancel button
- **Error:** Red border, error message

### Chat Message (User)
- Right-aligned
- Amber background (#F5A62320), amber left border
- Rounded corners (top-left sharp)
- Timestamp in mono below

### Chat Message (AI)
- Left-aligned
- Surface background (#1A1A1F)
- Thin border
- AI icon + "MediaEditor" label
- Contains: action description, processing state, or result

### Processing Indicator
- Amber pulsing dot + "Processing..."
- Transforms into result message on complete

### Send Button
- **Default:** Amber background, dark text
- **Hover:** Lighter amber
- **Disabled:** Muted, no hover effect
- **Loading:** Spinner instead of arrow icon

### File Card (in file list)
- Thumbnail (or type icon), filename, size, date
- **Hover:** Elevated background, border highlight
- **Active:** Amber left border
- **Processing:** Pulsing border

## Technical Approach

### Frontend (Next.js 14 on :3000)
- App Router with client components
- Tailwind CSS for styling
- Fetch API for backend communication
- Local state management (no Redux needed)

### Backend (Flask on :5000)
```
/upload          POST   - Upload file, return file_id
/files           GET    - List all files
/files/:id       GET    - Get file info
/files/:id       DELETE - Delete file
/process         POST   - Process file with command
/download/:id    GET    - Download processed file
```

### Processing Pipeline
1. Frontend sends file + command to Flask
2. Flask saves to uploads/ folder
3. Python script runs FFmpeg/Pillow
4. Result saved to processed/ folder
5. Frontend polls or receives response
6. New file appears in list, preview updates

### File Storage
```
uploads/
  ├── images/
  ├── videos/
  └── audio/
processed/
  ├── images/
  ├── videos/
  └── audio/
```

### Environment
- Python 3.9+
- Flask + Flask-CORS
- FFmpeg (in PATH)
- Pillow (images)
- moviepy (video)
- pydub (audio)