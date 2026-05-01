"""
MediaEditor Backend - Flask Server
Real media processing via FFmpeg/Pillow + Cloudinary storage
"""

import os
from dotenv import load_dotenv

# Load .env file
load_dotenv()

import uuid
import subprocess
import re
import cloudinary
import cloudinary.uploader
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
from PIL import Image, ImageFilter, ImageEnhance

# Cloudinary config
cloudinary.config(
    cloud_name=os.environ.get('CLOUDINARY_CLOUD_NAME', 'dyi1autyi'),
    api_key=os.environ.get('CLOUDINARY_API_KEY', '731757367156467'),
    api_secret=os.environ.get('CLOUDINARY_API_SECRET', ''),
    secure=True
)

app = Flask(__name__)
CORS(app, resources={
    r"/*": {
        "origins": os.environ.get("ALLOWED_ORIGIN", "*"),
        "methods": ["GET", "POST", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

# Configuration
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
PROCESSED_FOLDER = os.path.join(BASE_DIR, 'processed')

ALLOWED_EXTENSIONS = {
    'images': {'png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'},
    'videos': {'mp4', 'webm', 'mov', 'avi', 'mkv'},
    'audio': {'mp3', 'wav', 'ogg', 'flac', 'aac', 'm4a'}
}

# Ensure directories exist
for folder in [UPLOAD_FOLDER, PROCESSED_FOLDER]:
    for subfolder in ['images', 'videos', 'audio']:
        os.makedirs(os.path.join(folder, subfolder), exist_ok=True)

def get_file_type(filename):
    ext = filename.rsplit('.', 1)[1].lower() if '.' in filename else ''
    for file_type, extensions in ALLOWED_EXTENSIONS.items():
        if ext in extensions:
            return file_type
    return None

def allowed_file(filename):
    return get_file_type(filename) is not None

def generate_thumbnail(input_path, output_path, file_type):
    """Generate thumbnail for media file"""
    try:
        if file_type == 'images':
            img = Image.open(input_path)
            img.thumbnail((200, 200))
            img.save(output_path, 'PNG')
        elif file_type == 'videos':
            cmd = ['ffmpeg', '-y', '-i', input_path, '-ss', '00:00:01', '-vframes', '1',
                   '-vf', 'scale=200:200:force_original_aspect_ratio=decrease', output_path]
            subprocess.run(cmd, capture_output=True, timeout=30)
        elif file_type == 'audio':
            img = Image.new('RGB', (200, 100), color='#1A1A1F')
            from PIL import ImageDraw
            draw = ImageDraw.Draw(img)
            for i in range(0, 200, 2):
                height = 20 + (i % 30)
                draw.line([(i, 50-height//2), (i, 50+height//2)], fill='#F5A623', width=1)
            img.save(output_path, 'PNG')
        return True
    except Exception as e:
        print(f"Thumbnail error: {e}")
        return False

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'message': 'MediaEditor Backend Running'})

@app.route('/api/upload', methods=['POST'])
def upload_file():
    """Upload a file"""
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400

    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400

    if not allowed_file(file.filename):
        return jsonify({'error': 'File type not allowed'}), 400

    original_filename = secure_filename(file.filename)
    file_id = str(uuid.uuid4())[:8]
    file_type = get_file_type(original_filename)
    ext = original_filename.rsplit('.', 1)[1].lower()
    new_filename = f"{file_id}.{ext}"
    filepath = os.path.join(UPLOAD_FOLDER, file_type, new_filename)

    file.save(filepath)
    file_size = os.path.getsize(filepath)

    # Generate thumbnail
    thumb_filename = f"{file_id}_thumb.png"
    thumb_path = os.path.join(UPLOAD_FOLDER, file_type, thumb_filename)
    generate_thumbnail(filepath, thumb_path, file_type)

    return jsonify({
        'success': True,
        'file': {
            'id': file_id,
            'originalName': original_filename,
            'filename': new_filename,
            'type': file_type,
            'size': file_size,
            'path': f"/api/files/{file_id}",
            'thumbnail': f"/api/thumbnail/{file_id}"
        }
    })

@app.route('/api/files', methods=['GET'])
def list_files():
    """List all uploaded files (both local and Cloudinary)"""
    files = []
    import json

    for file_type in ['images', 'videos', 'audio']:
        type_folder = os.path.join(UPLOAD_FOLDER, file_type)
        if not os.path.exists(type_folder):
            continue
        for filename in os.listdir(type_folder):
            if filename.endswith('_thumb.png') or filename.endswith('.cloudinary'):
                continue
            filepath = os.path.join(type_folder, filename)
            file_id = filename.rsplit('.', 1)[0]
            files.append({
                'id': file_id,
                'filename': filename,
                'type': file_type,
                'size': os.path.getsize(filepath),
                'path': f"/api/files/{file_id}",
                'thumbnail': f"/api/thumbnail/{file_id}",
                'isLocal': True
            })

        # Also include Cloudinary files
        marker_file = os.path.join(type_folder, f"{file_type}.cloudinary.index")
        if os.path.exists(marker_file):
            try:
                with open(marker_file, 'r') as f:
                    cloudinary_files = json.load(f)
                    files.extend(cloudinary_files)
            except:
                pass

    return jsonify({'files': files})

@app.route('/api/files', methods=['POST'])
def add_cloudinary_file():
    """Add a file from Cloudinary to the local tracking"""
    data = request.json
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    # Store in local index file per type
    file_type = data.get('type', 'images')
    index_path = os.path.join(UPLOAD_FOLDER, file_type, f"{file_type}.cloudinary.index")
    import json

    # Load existing index or create new
    cloudinary_files = []
    if os.path.exists(index_path):
        try:
            with open(index_path, 'r') as f:
                cloudinary_files = json.load(f)
        except:
            cloudinary_files = []

    # Add new file
    file_entry = {
        'id': data.get('id'),
        'publicId': data.get('publicId'),
        'url': data.get('url'),
        'originalName': data.get('originalName'),
        'filename': data.get('filename'),
        'type': file_type,
        'size': data.get('size', 0),
        'resourceType': data.get('resourceType', 'image'),
        'isCloudinary': True
    }
    cloudinary_files.append(file_entry)

    # Save index
    with open(index_path, 'w') as f:
        json.dump(cloudinary_files, f)

    return jsonify({'success': True, 'file': file_entry})

@app.route('/api/files/<file_id>', methods=['GET'])
def get_file(file_id):
    """Get file info"""
    for file_type in ['images', 'videos', 'audio']:
        type_folder = os.path.join(UPLOAD_FOLDER, file_type)
        if not os.path.exists(type_folder):
            continue
        for filename in os.listdir(type_folder):
            if filename.startswith(file_id) and not filename.endswith('_thumb.png'):
                filepath = os.path.join(type_folder, filename)
                return jsonify({
                    'id': file_id,
                    'filename': filename,
                    'type': file_type,
                    'size': os.path.getsize(filepath),
                    'path': f"/api/files/{file_id}",
                    'thumbnail': f"/api/thumbnail/{file_id}"
                })
    return jsonify({'error': 'File not found'}), 404

@app.route('/api/files/<file_id>', methods=['DELETE'])
def delete_file(file_id):
    """Delete a file"""
    deleted = False
    for file_type in ['images', 'videos', 'audio']:
        for folder in [UPLOAD_FOLDER, PROCESSED_FOLDER]:
            type_folder = os.path.join(folder, file_type)
            if not os.path.exists(type_folder):
                continue
            for filename in os.listdir(type_folder):
                if filename.startswith(file_id):
                    os.remove(os.path.join(type_folder, filename))
                    deleted = True
    if deleted:
        return jsonify({'success': True})
    return jsonify({'error': 'File not found'}), 404

@app.route('/api/thumbnail/<file_id>', methods=['GET'])
def serve_thumbnail(file_id):
    """Serve file thumbnail"""
    for file_type in ['images', 'videos', 'audio']:
        for folder in [UPLOAD_FOLDER, PROCESSED_FOLDER]:
            type_folder = os.path.join(folder, file_type)
            if not os.path.exists(type_folder):
                continue
            thumb_name = f"{file_id}_thumb.png"
            thumb_path = os.path.join(type_folder, thumb_name)
            if os.path.exists(thumb_path):
                return send_from_directory(type_folder, thumb_name)
    return jsonify({'error': 'Thumbnail not found'}), 404

@app.route('/api/process', methods=['POST'])
def process_file():
    """Process a file with given command"""
    data = request.json
    file_id = data.get('fileId')
    command = data.get('command', '').lower()

    if not file_id or not command:
        return jsonify({'error': 'Missing fileId or command'}), 400

    # Find source file
    source_path = None
    file_type = None
    original_ext = None

    for ft in ['images', 'videos', 'audio']:
        type_folder = os.path.join(UPLOAD_FOLDER, ft)
        if not os.path.exists(type_folder):
            continue
        for filename in os.listdir(type_folder):
            if filename.startswith(file_id) and not filename.endswith('_thumb.png'):
                source_path = os.path.join(type_folder, filename)
                file_type = ft
                original_ext = filename.rsplit('.', 1)[1].lower()
                break
        if source_path:
            break

    if not source_path:
        return jsonify({'error': 'File not found'}), 404

    # Generate output filename
    output_id = str(uuid.uuid4())[:8]
    output_filename = f"{output_id}.{original_ext}"
    output_path = os.path.join(PROCESSED_FOLDER, file_type, output_filename)

    result = {'success': False, 'message': '', 'outputId': output_id}

    try:
        if file_type == 'images':
            result = process_image(source_path, output_path, command)
        elif file_type == 'videos':
            result = process_video(source_path, output_path, command, original_ext)
        elif file_type == 'audio':
            result = process_audio(source_path, output_path, command, original_ext)

        # Generate thumbnail for processed file
        thumb_filename = f"{output_id}_thumb.png"
        thumb_path = os.path.join(PROCESSED_FOLDER, file_type, thumb_filename)
        generate_thumbnail(output_path, thumb_path, file_type)

        result['outputId'] = output_id
        result['outputPath'] = f"/api/files/{output_id}"
        result['thumbnail'] = f"/api/thumbnail/{output_id}"
        result['success'] = True

    except Exception as e:
        result['success'] = False
        result['message'] = f"Processing error: {str(e)}"

    return jsonify(result)

def process_image(input_path, output_path, command):
    """Process image using Pillow"""
    img = Image.open(input_path)
    result = {'success': True, 'message': 'Image processed'}

    if 'resize' in command or 'scale' in command:
        dims = re.findall(r'(\d+)\s*[x×]\s*(\d+)', command)
        percent = re.findall(r'(\d+)%', command)
        width_only = re.findall(r'(\d+)\s*(?:pixels?)?\s*(?:wide|width)', command)

        if dims:
            img = img.resize((int(dims[0][0]), int(dims[0][1])), Image.Resampling.LANCZOS)
            result['message'] = f"Resized to {dims[0][0]}x{dims[0][1]}"
        elif percent:
            new_size = (int(img.width * int(percent[0]) / 100), int(img.height * int(percent[0]) / 100))
            img = img.resize(new_size, Image.Resampling.LANCZOS)
            result['message'] = f"Scaled to {percent[0]}%"
        elif width_only:
            ratio = int(width_only[0]) / img.width
            new_height = int(img.height * ratio)
            img = img.resize((int(width_only[0]), new_height), Image.Resampling.LANCZOS)
            result['message'] = f"Resized to width {width_only[0]}px"

    elif 'crop' in command:
        if 'square' in command:
            size = min(img.width, img.height)
            left = (img.width - size) // 2
            top = (img.height - size) // 2
            img = img.crop((left, top, left + size, top + size))
            result['message'] = "Cropped to square"
        else:
            coords = re.findall(r'(\d+)\s*[x×]\s*(\d+)', command)
            if coords:
                w, h = int(coords[0][0]), int(coords[0][1])
                left = (img.width - w) // 2
                top = (img.height - h) // 2
                img = img.crop((left, top, left + w, top + h))
                result['message'] = f"Cropped to {w}x{h}"

    elif 'rotate' in command:
        if '90' in command:
            img = img.rotate(90, expand=True)
            result['message'] = "Rotated 90 degrees"
        elif '180' in command:
            img = img.rotate(180)
            result['message'] = "Rotated 180 degrees"
        elif 'horizontal' in command or 'flip left' in command:
            img = img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            result['message'] = "Flipped horizontal"
        elif 'vertical' in command or 'flip top' in command:
            img = img.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            result['message'] = "Flipped vertical"

    elif 'blur' in command:
        img = img.filter(ImageFilter.GaussianBlur(radius=5))
        result['message'] = "Applied blur effect"

    elif 'sharpen' in command:
        img = img.filter(ImageFilter.SHARPEN)
        result['message'] = "Applied sharpen effect"

    elif 'grayscale' in command or 'greyscale' in command or 'black and white' in command:
        img = img.convert('L')
        result['message'] = "Converted to grayscale"

    elif 'brightness' in command:
        factor = 1.5 if 'increase' in command or 'boost' in command else 0.5
        enhancer = ImageEnhance.Brightness(img)
        img = enhancer.enhance(factor)
        result['message'] = f"Adjusted brightness"

    elif 'contrast' in command:
        factor = 1.5 if 'increase' in command or 'boost' in command else 0.5
        enhancer = ImageEnhance.Contrast(img)
        img = enhancer.enhance(factor)
        result['message'] = f"Adjusted contrast"

    elif 'sepia' in command:
        img = img.convert('RGB')
        pixels = img.load()
        for py in range(img.height):
            for px in range(img.width):
                r, g, b = pixels[px, py]
                tr = min(255, int(0.393 * r + 0.769 * g + 0.189 * b))
                tg = min(255, int(0.349 * r + 0.686 * g + 0.168 * b))
                tb = min(255, int(0.272 * r + 0.534 * g + 0.131 * b))
                pixels[px, py] = (tr, tg, tb)
        result['message'] = "Applied sepia effect"

    elif 'convert to png' in command:
        output_path = output_path.rsplit('.', 1)[0] + '.png'
        img.save(output_path, 'PNG')
        result['outputPath'] = output_path
        result['message'] = "Converted to PNG"
        return result

    elif 'convert to jpg' in command or 'convert to jpeg' in command:
        output_path = output_path.rsplit('.', 1)[0] + '.jpg'
        rgb_img = img.convert('RGB')
        rgb_img.save(output_path, 'JPEG', quality=90)
        result['outputPath'] = output_path
        result['message'] = "Converted to JPG"
        return result

    else:
        result['success'] = False
        result['message'] = "Try: resize 800x600, crop square, rotate 90, blur, sharpen, grayscale, sepia, brightness"
        return result

    img.save(output_path)
    return result

def process_video(input_path, output_path, command, original_ext):
    """Process video using FFmpeg"""
    result = {'success': True, 'message': 'Video processed'}
    base_cmd = ['ffmpeg', '-y', '-i', input_path]

    if 'trim' in command or 'cut' in command:
        time_match = re.findall(r'(\d+):(\d+):(\d+)', command)
        if time_match:
            start = f"{time_match[0][0]}:{time_match[0][1]}:{time_match[0][2]}"
            end_parts = command.split('to')[-1].strip() if 'to' in command else ''
            end_match = re.findall(r'(\d+):(\d+):(\d+)', end_parts)
            if end_match:
                end = f"{end_match[0][0]}:{end_match[0][1]}:{end_match[0][2]}"
                cmd = base_cmd + ['-ss', start, '-to', end, '-c', 'copy', output_path]
            else:
                cmd = base_cmd + ['-ss', start, '-c', 'copy', output_path]
        else:
            seconds = re.findall(r'(\d+)', command)
            if len(seconds) >= 2:
                cmd = base_cmd + ['-ss', seconds[0], '-to', seconds[1], '-c', 'copy', output_path]
            else:
                result['success'] = False
                result['message'] = "Use format: trim from 0:30 to 1:00"
                return result
        result['message'] = "Trimmed video"

    elif 'speed' in command or 'fast' in command or 'slow' in command:
        factor = re.findall(r'(\d+\.?\d*)x?', command)
        if factor:
            factor_val = float(factor[0])
            if 'fast' in command or 'speed' in command:
                pts = 1 / factor_val
                result['message'] = f"Sped up {factor_val}x"
            else:
                pts = factor_val
                result['message'] = f"Slowed down {factor_val}x"
            cmd = base_cmd + ['-filter:v', f'setpts={pts}*PTS', '-af', f'atempo={factor_val}', output_path]
        else:
            result['success'] = False
            result['message'] = "Use format: speed up 2x"
            return result

    elif 'reverse' in command:
        cmd = base_cmd + ['-vf', 'reverse', '-af', 'areverse', output_path]
        result['message'] = "Reversed video"

    elif 'rotate' in command:
        if '90' in command:
            cmd = base_cmd + ['-vf', 'transpose=1', output_path]
            result['message'] = "Rotated 90 degrees"
        elif '180' in command:
            cmd = base_cmd + ['-vf', 'transpose=1,transpose=1', output_path]
            result['message'] = "Rotated 180 degrees"
        else:
            result['success'] = False
            result['message'] = "Use rotate 90 or rotate 180"
            return result

    elif 'thumbnail' in command:
        time_match = re.findall(r'(\d+):(\d+):(\d+)', command)
        if time_match:
            timestamp = f"{time_match[0][0]}:{time_match[0][1]}:{time_match[0][2]}"
        else:
            seconds = re.findall(r'(\d+)', command)
            if seconds:
                m, s = int(seconds[0]) // 60, int(seconds[0]) % 60
                timestamp = f"00:{m:02d}:{s:02d}"
            else:
                timestamp = "00:00:01"
        output_path = output_path.rsplit('.', 1)[0] + '.jpg'
        cmd = ['ffmpeg', '-y', '-i', input_path, '-ss', timestamp, '-vframes', '1', output_path]
        result['outputPath'] = output_path
        result['message'] = f"Extracted thumbnail"
        subprocess.run(cmd, capture_output=True, timeout=60)
        return result

    elif 'gif' in command:
        output_path = output_path.rsplit('.', 1)[0] + '.gif'
        time_match = re.findall(r'(\d+):(\d+):(\d+)', command)
        if time_match:
            start = f"{time_match[0][0]}:{time_match[0][1]}:{time_match[0][2]}"
            end_parts = command.split('to')[-1].strip() if 'to' in command else ''
            end_match = re.findall(r'(\d+):(\d+):(\d+)', end_parts)
            if end_match:
                end = f"{end_match[0][0]}:{end_match[0][1]}:{end_match[0][2]}"
                cmd = ['ffmpeg', '-y', '-i', input_path, '-ss', start, '-to', end, '-vf', 'fps=10,scale=480:-1', output_path]
            else:
                cmd = ['ffmpeg', '-y', '-i', input_path, '-t', '5', '-vf', 'fps=10,scale=480:-1', output_path]
        else:
            cmd = ['ffmpeg', '-y', '-i', input_path, '-t', '5', '-vf', 'fps=10,scale=480:-1', output_path]
        result['outputPath'] = output_path
        result['message'] = "Created GIF"
        subprocess.run(cmd, capture_output=True, timeout=120)
        return result

    elif 'convert to mp4' in command:
        output_path = output_path.rsplit('.', 1)[0] + '.mp4'
        cmd = base_cmd + ['-c:v', 'libx264', '-c:a', 'aac', output_path]
        result['outputPath'] = output_path
        result['message'] = "Converted to MP4"
    elif 'convert to webm' in command:
        output_path = output_path.rsplit('.', 1)[0] + '.webm'
        cmd = base_cmd + ['-c:v', 'libvpx-vp9', '-c:a', 'libopus', output_path]
        result['outputPath'] = output_path
        result['message'] = "Converted to WebM"
    else:
        result['success'] = False
        result['message'] = "Try: trim from 0:30 to 1:00, speed up 2x, reverse, rotate 90, thumbnail, gif, convert to mp4"
        return result

    subprocess.run(cmd, capture_output=True, timeout=300)
    return result

def process_audio(input_path, output_path, command, original_ext):
    """Process audio using FFmpeg"""
    result = {'success': True, 'message': 'Audio processed'}

    if 'volume' in command or 'louder' in command or 'quieter' in command:
        factor = re.findall(r'(\d+\.?\d*)x?', command)
        if factor:
            vol = int(float(factor[0]) * 100)
        elif 'increase' in command or 'louder' in command:
            vol = 200
        elif 'decrease' in command or 'quieter' in command:
            vol = 50
        else:
            vol = 100
        cmd = ['ffmpeg', '-y', '-i', input_path, '-af', f'volume={vol}%', output_path]
        result['message'] = f"Volume set to {vol}%"

    elif 'trim' in command or 'cut' in command:
        seconds = re.findall(r'(\d+)', command)
        if len(seconds) >= 2:
            cmd = ['ffmpeg', '-y', '-i', input_path, '-ss', seconds[0], '-to', seconds[1], '-c', 'copy', output_path]
            result['message'] = f"Trimmed to {seconds[0]}-{seconds[1]} seconds"
        elif 'first' in command and seconds:
            cmd = ['ffmpeg', '-y', '-i', input_path, '-t', seconds[0], '-c', 'copy', output_path]
            result['message'] = f"Trimmed first {seconds[0]} seconds"
        else:
            result['success'] = False
            result['message'] = "Use: trim first 30 seconds"
            return result

    elif 'fade' in command:
        if 'out' in command:
            cmd = ['ffmpeg', '-y', '-i', input_path, '-af', 'afade=t=out:st=0:d=3', output_path]
            result['message'] = "Added fade out"
        elif 'in' in command:
            cmd = ['ffmpeg', '-y', '-i', input_path, '-af', 'afade=t=in:st=0:d=3', output_path]
            result['message'] = "Added fade in"
        else:
            cmd = ['ffmpeg', '-y', '-i', input_path, '-af', 'afade=t=out:st=0:d=3', output_path]
            result['message'] = "Added fade out"

    elif 'reverse' in command:
        cmd = ['ffmpeg', '-y', '-i', input_path, '-af', 'areverse', output_path]
        result['message'] = "Reversed audio"

    elif 'convert to mp3' in command:
        output_path = output_path.rsplit('.', 1)[0] + '.mp3'
        cmd = ['ffmpeg', '-y', '-i', input_path, '-vn', '-acodec', 'libmp3lame', '-q:a', '2', output_path]
        result['outputPath'] = output_path
        result['message'] = "Converted to MP3"
    elif 'convert to wav' in command:
        output_path = output_path.rsplit('.', 1)[0] + '.wav'
        cmd = ['ffmpeg', '-y', '-i', input_path, '-acodec', 'pcm_s16le', output_path]
        result['outputPath'] = output_path
        result['message'] = "Converted to WAV"
    else:
        result['success'] = False
        result['message'] = "Try: volume up 2x, trim first 30 seconds, fade out, reverse, convert to mp3"
        return result

    subprocess.run(cmd, capture_output=True, timeout=300)
    return result

@app.route('/api/download/<file_id>', methods=['GET'])
def download_file(file_id):
    """Download processed file"""
    for file_type in ['images', 'videos', 'audio']:
        for folder in [UPLOAD_FOLDER, PROCESSED_FOLDER]:
            type_folder = os.path.join(folder, file_type)
            if not os.path.exists(type_folder):
                continue
            for filename in os.listdir(type_folder):
                if filename.startswith(file_id) and not filename.endswith('_thumb.png'):
                    return send_from_directory(type_folder, filename, as_attachment=True)
    return jsonify({'error': 'File not found'}), 404

@app.route('/api/serve/<file_id>', methods=['GET'])
def serve_file(file_id):
    """Serve file for preview"""
    for file_type in ['images', 'videos', 'audio']:
        for folder in [UPLOAD_FOLDER, PROCESSED_FOLDER]:
            type_folder = os.path.join(folder, file_type)
            if not os.path.exists(type_folder):
                continue
            for filename in os.listdir(type_folder):
                if filename.startswith(file_id) and not filename.endswith('_thumb.png'):
                    return send_from_directory(type_folder, filename)
    return jsonify({'error': 'File not found'}), 404

if __name__ == '__main__':
    print("[MediaEditor] Backend Starting...")
    print(f"   Upload folder: {UPLOAD_FOLDER}")
    print(f"   Processed folder: {PROCESSED_FOLDER}")
    print("   Running on http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=True)