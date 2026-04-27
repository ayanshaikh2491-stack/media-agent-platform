# Media Edit Image Skill

## Description
Handle all image editing tasks via natural language commands. Uses Pillow/PIL for processing.

## Triggers
Keywords: resize, crop, background, filter, brightness, contrast, rotate, flip, compress, format, watermark, text

## Commands

### resize
Resize image to specified dimensions
```
Input: "resize to 800x600" or "make it 800 pixels wide"
Output: Resized image saved as {original}_resized.{ext}
```

### crop
Crop image to specified area or aspect ratio
```
Input: "crop to square" or "crop center 400x400"
Output: Cropped image saved as {original}_cropped.{ext}
```

### background-remove
Remove background from image (requires rembg library)
```
Input: "remove background" or "transparent background"
Output: PNG with transparent background saved as {original}_nobg.png
```

### brightness-contrast
Adjust brightness and contrast
```
Input: "increase brightness" or "boost contrast by 20%"
Output: Adjusted image saved as {original}_adjusted.{ext}
```

### rotate
Rotate image by degrees
```
Input: "rotate 90 degrees" or "flip horizontal"
Output: Rotated image saved as {original}_rotated.{ext}
```

### filter
Apply visual filters
```
Input: "add blur" or "make it grayscale" or "sepia tone"
Filters: blur, grayscale, sepia, sharpen, enhance
```

### compress
Compress image to reduce file size
```
Input: "compress to 50KB" or "reduce size"
Output: Compressed image saved as {original}_compressed.{ext}
```

### format-convert
Convert between formats
```
Input: "convert to PNG" or "make it a jpg"
Formats: PNG, JPG, WEBP, BMP
```

## Usage Example
```
User: "resize this image to 1200x800"
Skill:识别 resize command
Skill: Execute PIL resize operation
Skill: Return path to resized image
```

## Requirements
- Python Pillow: `pip install Pillow`
- Optional rembg: `pip install rembg` for background removal