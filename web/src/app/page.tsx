'use client'

import { useState, useEffect, useRef } from 'react'
import { Upload, MessageSquare, Image, Video, Music, X, Send, Trash2, Download, Loader2, FileIcon, ChevronDown, ZoomIn, ZoomOut, Crop, Maximize2, RotateCw, Palette, Scissors, Wand2 } from 'lucide-react'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api'

interface MediaFile {
  id: string
  filename: string
  originalName: string
  type: 'images' | 'videos' | 'audio'
  size: number
  path: string
  thumbnail: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  processing?: boolean
  resultFile?: MediaFile
}

// Manual tools configuration
type EditMode = 'chat' | 'manual'

const manualTools = {
  images: [
    { id: 'resize', icon: <Maximize2 className="w-4 h-4" />, label: 'Resize', cmd: 'resize to 800x600' },
    { id: 'crop', icon: <Crop className="w-4 h-4" />, label: 'Crop', cmd: 'crop center' },
    { id: 'rotate', icon: <RotateCw className="w-4 h-4" />, label: 'Rotate', cmd: 'rotate 90 degrees' },
    { id: 'blur', icon: <Palette className="w-4 h-4" />, label: 'Blur', cmd: 'add blur filter' },
    { id: 'gray', icon: <Image className="w-4 h-4" />, label: 'Grayscale', cmd: 'make it grayscale' },
  ],
  videos: [
    { id: 'trim', icon: <Scissors className="w-4 h-4" />, label: 'Trim 30s', cmd: 'trim first 30 seconds' },
    { id: 'speed', icon: <Wand2 className="w-4 h-4" />, label: 'Speed 2x', cmd: 'speed up 2x' },
    { id: 'reverse', icon: <RotateCw className="w-4 h-4" />, label: 'Reverse', cmd: 'reverse the video' },
    { id: 'gif', icon: <Video className="w-4 h-4" />, label: 'Make GIF', cmd: 'make gif from 0:05-0:10' },
  ],
  audio: [
    { id: 'vol', icon: <Volume2 className="w-4 h-4" />, label: 'Volume+', cmd: 'increase volume 2x' },
    { id: 'fade', icon: <Music className="w-4 h-4" />, label: 'Fade Out', cmd: 'add fade out' },
    { id: 'trim', icon: <Scissors className="w-4 h-4" />, label: 'Trim 30s', cmd: 'trim first 30 seconds' },
  ]
}

function Volume2({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  )
}

export default function Home() {
  const [files, setFiles] = useState<MediaFile[]>([])
  const [selectedFile, setSelectedFile] = useState<MediaFile | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "👋 Welcome! Upload a file and edit via chat or use manual tools below."
    }
  ])
  const [input, setInput] = useState('')
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [showFiles, setShowFiles] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [previewZoom, setPreviewZoom] = useState(1)
  const [editMode, setEditMode] = useState<EditMode>('chat')
  const chatEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Load files on mount
  useEffect(() => {
    loadFiles()
  }, [])

  // Scroll to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadFiles = async () => {
    try {
      const res = await fetch(`${API_BASE}/files`)
      const data = await res.json()
      setFiles(data.files || [])
    } catch (err) {
      console.error('Failed to load files:', err)
    }
  }

  const uploadFile = async (file: File) => {
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        body: formData
      })
      const data = await res.json()
      if (data.success) {
        await loadFiles()
        setSelectedFile(data.file)
        addMessage('assistant', `✅ Uploaded: ${file.name}`)
      } else {
        addMessage('assistant', `❌ Upload failed: ${data.error}`)
      }
    } catch (err) {
      addMessage('assistant', `❌ Upload failed. Is backend running?`)
    }
    setUploading(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) uploadFile(file)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) uploadFile(file)
  }

  const deleteFile = async (file: MediaFile) => {
    try {
      await fetch(`${API_BASE}/files/${file.id}`, { method: 'DELETE' })
      await loadFiles()
      if (selectedFile?.id === file.id) setSelectedFile(null)
      addMessage('assistant', `🗑️ Deleted: ${file.originalName}`)
    } catch (err) {
      addMessage('assistant', `❌ Delete failed`)
    }
  }

  const addMessage = (role: 'user' | 'assistant', content: string, processing = false) => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role,
      content,
      processing
    }])
  }

  const processCommand = async (command: string) => {
    if (!selectedFile) {
      addMessage('assistant', '⚠️ Please upload a file first!')
      return
    }

    setProcessing(true)
    addMessage('user', command)

    const thinkingId = (Date.now() + 1).toString()
    setMessages(prev => [...prev, {
      id: thinkingId,
      role: 'assistant',
      content: '🎬 Processing...',
      processing: true
    }])

    try {
      const res = await fetch(`${API_BASE}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileId: selectedFile.id,
          command: command
        })
      })
      const data = await res.json()

      setMessages(prev => prev.filter(m => m.id !== thinkingId))

      if (data.success) {
        addMessage('assistant', `✅ ${data.message}`)
        await loadFiles()
      } else {
        addMessage('assistant', `❌ ${data.message}`)
      }
    } catch (err) {
      setMessages(prev => prev.filter(m => m.id !== thinkingId))
      addMessage('assistant', `❌ Processing failed. Is backend running?`)
    }

    setProcessing(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim() && !processing && selectedFile) {
      processCommand(input.trim())
      setInput('')
    }
  }

  const handleManualTool = (cmd: string) => {
    if (selectedFile) {
      processCommand(cmd)
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'images': return <Image className="w-4 h-4" />
      case 'videos': return <Video className="w-4 h-4" />
      case 'audio': return <Music className="w-4 h-4" />
      default: return <FileIcon className="w-4 h-4" />
    }
  }

  const getTools = () => {
    if (!selectedFile) return []
    return manualTools[selectedFile.type] || []
  }

  return (
    <div className="min-h-screen bg-[#08080A] text-[#F5F5F7] font-sans">
      {/* Noise overlay */}
      <div className="fixed inset-0 opacity-[0.03] pointer-events-none" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`
      }} />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-14 bg-[#111114]/90 backdrop-blur-xl border-b border-[#2A2A32] z-50 flex items-center px-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#F5A623] to-[#E8960F] flex items-center justify-center">
            <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <span className="text-base font-semibold tracking-tight">MediaEditor</span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setShowFiles(!showFiles)}
            className="flex items-center gap-2 px-3 py-1.5 bg-[#1A1A1F] hover:bg-[#2A2A32] border border-[#2A2A32] rounded-lg text-sm transition-colors"
          >
            <FileIcon className="w-4 h-4" />
            <span className="hidden sm:inline">Files ({files.length})</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${showFiles ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </header>

      {/* Files Panel */}
      <div className={`fixed top-14 left-0 bottom-14 w-64 bg-[#111114] border-r border-[#2A2A32] z-40 transform transition-transform ${showFiles ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-3 border-b border-[#2A2A32] flex items-center justify-between">
          <h2 className="font-medium text-sm">Files</h2>
          <button onClick={() => setShowFiles(false)} className="p-1 hover:bg-[#2A2A32] rounded">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto h-[calc(100%-49px)]">
          {files.length === 0 ? (
            <p className="p-4 text-[#5A5A64] text-sm">No files yet</p>
          ) : (
            <div className="p-2">
              {files.map(file => (
                <div
                  key={file.id}
                  onClick={() => setSelectedFile(file)}
                  className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors ${selectedFile?.id === file.id ? 'bg-[#F5A623]/10 border border-[#F5A623]/30' : 'hover:bg-[#1A1A1F]'}`}
                >
                  <div className="w-8 h-8 rounded bg-[#1A1A1F] flex items-center justify-center text-[#8A8A94]">
                    {getFileIcon(file.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs truncate">{file.originalName}</p>
                    <p className="text-[10px] text-[#5A5A64]">{formatSize(file.size)}</p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteFile(file) }}
                    className="p-1 hover:bg-[#FF453A]/20 rounded text-[#8A8A94] hover:text-[#FF453A] transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="pt-14 h-screen flex">
        {/* Preview Area */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1 p-4 flex items-center justify-center overflow-hidden">
            {selectedFile ? (
              <div className="relative max-w-full max-h-full">
                {/* Small upload button overlay */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute top-2 right-2 z-10 p-2 bg-[#111114]/80 hover:bg-[#1A1A1F] rounded-lg border border-[#2A2A32] transition-colors"
                  title="Upload new file"
                >
                  <Upload className="w-4 h-4" />
                </button>

                {/* Zoom controls */}
                <div className="absolute -top-10 right-0 flex items-center gap-1 bg-[#1A1A1F] rounded-lg p-1 border border-[#2A2A32]">
                  <button onClick={() => setPreviewZoom(z => Math.max(0.5, z - 0.25))} className="p-1 hover:bg-[#2A2A32] rounded transition-colors">
                    <ZoomOut className="w-3 h-3" />
                  </button>
                  <span className="text-[10px] text-[#8A8A94] w-10 text-center">{Math.round(previewZoom * 100)}%</span>
                  <button onClick={() => setPreviewZoom(z => Math.min(3, z + 0.25))} className="p-1 hover:bg-[#2A2A32] rounded transition-colors">
                    <ZoomIn className="w-3 h-3" />
                  </button>
                </div>

                {/* Preview content */}
                <div style={{ transform: `scale(${previewZoom})`, transition: 'transform 0.2s' }} className="origin-center">
                  {selectedFile.type === 'images' ? (
                    <img
                      src={`${API_BASE}/serve/${selectedFile.id}`}
                      alt={selectedFile.originalName}
                      className="max-w-[500px] max-h-[450px] rounded-lg shadow-2xl"
                    />
                  ) : selectedFile.type === 'videos' ? (
                    <video
                      src={`${API_BASE}/serve/${selectedFile.id}`}
                      controls
                      className="max-w-[500px] max-h-[450px] rounded-lg shadow-2xl"
                    />
                  ) : (
                    <div className="bg-[#1A1A1F] rounded-lg p-6 shadow-2xl w-[300px]">
                      <div className="flex items-center justify-center w-16 h-16 rounded-full bg-[#F5A623]/20 mb-3 mx-auto">
                        <Music className="w-8 h-8 text-[#F5A623]" />
                      </div>
                      <audio
                        src={`${API_BASE}/serve/${selectedFile.id}`}
                        controls
                        className="w-full mt-3"
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Drop Zone - Small upload button style */
              <div
                onDrop={handleDrop}
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full max-w-md aspect-video border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all ${dragging ? 'border-[#F5A623] bg-[#F5A623]/5' : 'border-[#2A2A32] hover:border-[#3A3A42]'}`}
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-10 h-10 text-[#F5A623] animate-spin mb-3" />
                    <p className="text-[#8A8A94] text-sm">Uploading...</p>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-[#1A1A1F] flex items-center justify-center mb-3">
                      <Upload className="w-6 h-6 text-[#5A5A64]" />
                    </div>
                    <p className="text-base font-medium mb-1">Drop file or click to upload</p>
                    <p className="text-[#5A5A64] text-xs">Images, Videos, Audio</p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* File Info Bar */}
          {selectedFile && (
            <div className="h-12 px-4 border-t border-[#2A2A32] bg-[#111114] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-[#1A1A1F] flex items-center justify-center text-[#F5A623]">
                  {getFileIcon(selectedFile.type)}
                </div>
                <div>
                  <p className="text-xs font-medium truncate max-w-[200px]">{selectedFile.originalName}</p>
                  <p className="text-[10px] text-[#5A5A64]">{formatSize(selectedFile.size)}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <a
                  href={`${API_BASE}/download/${selectedFile.id}`}
                  className="p-1.5 hover:bg-[#1A1A1F] rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setSelectedFile(null)}
                  className="p-1.5 hover:bg-[#1A1A1F] rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Chat Panel */}
        <div className="w-80 md:w-96 border-l border-[#2A2A32] flex flex-col bg-[#111114]">
          <div className="p-3 border-b border-[#2A2A32]">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#F5A623]" />
              <h2 className="font-medium text-sm">Editor</h2>
              <div className="ml-auto flex bg-[#1A1A1F] rounded-lg p-0.5">
                <button
                  onClick={() => setEditMode('chat')}
                  className={`px-2 py-1 text-xs rounded-md transition-colors ${editMode === 'chat' ? 'bg-[#F5A623] text-black' : 'text-[#8A8A94] hover:text-white'}`}
                >
                  Chat
                </button>
                <button
                  onClick={() => setEditMode('manual')}
                  className={`px-2 py-1 text-xs rounded-md transition-colors ${editMode === 'manual' ? 'bg-[#F5A623] text-black' : 'text-[#8A8A94] hover:text-white'}`}
                >
                  Tools
                </button>
              </div>
            </div>
          </div>

          {/* Messages or Manual Tools */}
          <div className="flex-1 overflow-y-auto p-3">
            {editMode === 'chat' ? (
              <div className="space-y-3">
                {messages.map(msg => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-xl px-3 py-2 text-xs ${
                        msg.role === 'user'
                          ? 'bg-[#F5A623] text-black rounded-br-sm'
                          : msg.processing
                          ? 'bg-[#1A1A1F] border border-[#2A2A32]'
                          : 'bg-[#1A1A1F] border border-[#2A2A32] rounded-bl-sm'
                      }`}
                    >
                      {msg.processing ? (
                        <div className="flex items-center gap-2">
                          <Loader2 className="w-3 h-3 animate-spin text-[#F5A623]" />
                          <span className="text-[#8A8A94]">{msg.content}</span>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
            ) : (
              /* Manual Tools */
              <div className="space-y-3">
                {!selectedFile ? (
                  <p className="text-[#5A5A64] text-xs text-center py-8">Upload a file to use tools</p>
                ) : (
                  <>
                    <p className="text-[#8A8A94] text-xs mb-2">Click to apply:</p>
                    <div className="grid grid-cols-2 gap-2">
                      {getTools().map(tool => (
                        <button
                          key={tool.id}
                          onClick={() => handleManualTool(tool.cmd)}
                          disabled={processing}
                          className="flex items-center gap-2 px-3 py-2 bg-[#1A1A1F] hover:bg-[#2A2A32] border border-[#2A2A32] rounded-lg text-xs transition-colors disabled:opacity-50"
                        >
                          {tool.icon}
                          {tool.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[#5A5A64] text-[10px] mt-3 text-center">Or switch to Chat mode for custom commands</p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-3 border-t border-[#2A2A32]">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type edit command..."
                disabled={processing || !selectedFile}
                className="flex-1 bg-[#1A1A1F] border border-[#2A2A32] rounded-lg px-3 py-2 text-xs placeholder:text-[#5A5A64] focus:outline-none focus:border-[#F5A623] disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={processing || !input.trim() || !selectedFile}
                className="p-2 bg-[#F5A623] hover:bg-[#FFB940] disabled:bg-[#2A2A32] disabled:text-[#5A5A64] rounded-lg transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept="image/*,video/*,audio/*"
        onChange={handleFileSelect}
      />
    </div>
  )
}