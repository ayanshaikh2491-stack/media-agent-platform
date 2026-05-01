// Cloudinary Upload Utility
// Direct browser uploads using unsigned preset

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET

export interface CloudinaryUploadResult {
  public_id: string
  secure_url: string
  format: string
  resource_type: 'image' | 'video' | 'audio' | 'raw'
  bytes: number
  original_filename: string
}

export async function uploadToCloudinary(
  file: File,
  resourceType: 'auto' | 'image' | 'video' | 'audio' = 'auto'
): Promise<CloudinaryUploadResult> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', UPLOAD_PRESET || 'media-editor-unsigned')

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/upload`,
    {
      method: 'POST',
      body: formData
    }
  )

  if (!res.ok) {
    throw new Error(`Upload failed: ${res.statusText}`)
  }

  return res.json()
}

export function getCloudinaryUrl(publicId: string, resourceType: 'image' | 'video' | 'audio' = 'image'): string {
  return `https://res.cloudinary.com/${CLOUD_NAME}/${resourceType}/upload/${publicId}`
}

export function getTransformationUrl(
  publicId: string,
  transformations: string,
  resourceType: 'image' | 'video' | 'audio' = 'image'
): string {
  return `https://res.cloudinary.com/${CLOUD_NAME}/${resourceType}/upload/${transformations}/${publicId}`
}