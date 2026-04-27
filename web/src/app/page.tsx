'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Upload, MessageSquare, Image, Video, Music, X, Send, Trash2, Download, Loader2, FileIcon, Settings, ChevronDown, ZoomIn, ZoomOut } from 'lucide-react'

const API_BASE = 'http://localhost:5000/api'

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

export default function Home() {
  const [files, setFiles] = useState<MediaFile[]>([])
  const [selectedFile, setSelectedFile] = useState<MediaFile | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "👋 Welcome to MediaEditor! Upload a file and tell me what you want to do. Try: \"resize to 800x600\" or \"convert to mp4\""
    }
  ])
  const [input, setInput] = useState('')
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [showFiles, setShowFiles] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [previewZoom, setPreviewZoom] = useState(1)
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
      addMessage('assistant', `❌ Upload failed. Is backend running on port 5000?`)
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

  const addMessage = (role: 'user' | 'assistant', content: string, processing = false, resultFile?: MediaFile) => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      role,
      content,
      processing,
      resultFile
    }])
  }

  const processCommand = async (command: string) => {
    if (!selectedFile) {
      addMessage('assistant', '⚠️ Please upload a file first!')
      return
    }

    setProcessing(true)
    addMessage('user', command)

    // Show thinking message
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

      // Remove thinking message
      setMessages(prev => prev.filter(m => m.id !== thinkingId))

      if (data.success) {
        addMessage('assistant', `✅ ${data.message}`)
        await loadFiles()
        // Set the processed file as selected
        const newFile = files.find(f => f.id === data.outputId) || {
          id: data.outputId,
          filename: `${data.outputId}.jpg`,
          originalName: `processed.${selectedFile.type === 'images' ? 'jpg' : selectedFile.type === 'videos' ? 'mp4' : 'mp3'}`,
          type: selectedFile.type,
          size: 0,
          path: data.outputPath,
          thumbnail: data.thumbnail
        }
        setSelectedFile(newFile)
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
    if (input.trim() && !processing) {
      processCommand(input.trim())
      setInput('')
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

  return (
    <div className="min-h-screen bg-[#08080A] text-[#F5F5F7] font-sans">
      {/* Noise overlay */}
      <div className="fixed inset-0 opacity-[0.03] pointer-events-none" style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`
      }} />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-[#111114]/90 backdrop-blur-xl border-b border-[#2A2A32] z-50 flex items-center px-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#F5A623] to-[#E8960F] flex items-center justify-center">
            <svg className="w-5 h-5 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <span className="text-lg font-semibold tracking-tight">MediaEditor</span>
        </div>

        <div className="ml-auto flex items-center gap-3">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 bg-[#F5A623] hover:bg-[#FFB940] text-black rounded-lg font-medium text-sm transition-colors"
          >
            <Upload className="w-4 h-4" />
            Upload
          </button>
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*,video/*,audio/*"
            onChange={handleFileSelect}
          />

          <button
            onClick={() => setShowFiles(!showFiles)}
            className="flex items-center gap-2 px-4 py-2 bg-[#1A1A1F] hover:bg-[#2A2A32] border border-[#2A2A32] rounded-lg text-sm transition-colors"
          >
            <FileIcon className="w-4 h-4" />
            Files ({files.length})
            <ChevronDown className={`w-4 h-4 transition-transform ${showFiles ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </header>

      {/* Files Panel */}
      <div className={`fixed top-16 left-0 bottom-16 w-72 bg-[#111114] border-r border-[#2A2A32] z-40 transform transition-transform ${showFiles ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-4 border-b border-[#2A2A32] flex items-center justify-between">
          <h2 className="font-medium">Files</h2>
          <button onClick={() => setShowFiles(false)} className="p-1 hover:bg-[#2A2A32] rounded">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto h-[calc(100%-57px)]">
          {files.length === 0 ? (
            <p className="p-4 text-[#5A5A64] text-sm">No files yet</p>
          ) : (
            <div className="p-2">
              {files.map(file => (
                <div
                  key={file.id}
                  onClick={() => setSelectedFile(file)}
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${selectedFile?.id === file.id ? 'bg-[#F5A623]/10 border border-[#F5A623]/30' : 'hover:bg-[#1A1A1F]'}`}
                >
                  <div className="w-10 h-10 rounded bg-[#1A1A1F] flex items-center justify-center text-[#8A8A94]">
                    {getFileIcon(file.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">{file.originalName}</p>
                    <p className="text-xs text-[#5A5A64]">{formatSize(file.size)}</p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteFile(file) }}
                    className="p-1.5 hover:bg-[#FF453A]/20 rounded text-[#8A8A94] hover:text-[#FF453A] transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="pt-16 h-screen flex">
        {/* Preview Area */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1 p-6 flex items-center justify-center overflow-hidden">
            {selectedFile ? (
              <div className="relative max-w-full max-h-full">
                {/* Zoom controls */}
                <div className="absolute -top-12 right-0 flex items-center gap-2 bg-[#1A1A1F] rounded-lg p-1 border border-[#2A2A32]">
                  <button onClick={() => setPreviewZoom(z => Math.max(0.5, z - 0.25))} className="p-1.5 hover:bg-[#2A2A32] rounded transition-colors">
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-[#8A8A94] w-12 text-center">{Math.round(previewZoom * 100)}%</span>
                  <button onClick={() => setPreviewZoom(z => Math.min(3, z + 0.25))} className="p-1.5 hover:bg-[#2A2A32] rounded transition-colors">
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>

                {/* Preview content */}
                <div style={{ transform: `scale(${previewZoom})`, transition: 'transform 0.2s' }} className="origin-center">
                  {selectedFile.type === 'images' ? (
                    <img
                      src={`${API_BASE}/serve/${selectedFile.id}`}
                      alt={selectedFile.originalName}
                      className="max-w-[600px] max-h-[500px] rounded-lg shadow-2xl"
                    />
                  ) : selectedFile.type === 'videos' ? (
                    <video
                      src={`${API_BASE}/serve/${selectedFile.id}`}
                      controls
                      className="max-w-[600px] max-h-[500px] rounded-lg shadow-2xl"
                    />
                  ) : (
                    <div className="bg-[#1A1A1F] rounded-lg p-8 shadow-2xl w-[400px]">
                      <div className="flex items-center justify-center w-20 h-20 rounded-full bg-[#F5A623]/20 mb-4 mx-auto">
                        <Music className="w-10 h-10 text-[#F5A623]" />
                      </div>
                      <audio
                        src={`${API_BASE}/serve/${selectedFile.id}`}
                        controls
                        className="w-full mt-4"
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Drop Zone */
              <div
                onDrop={handleDrop}
                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full max-w-lg aspect-video border-2 border-dashed rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all ${dragging ? 'border-[#F5A623] bg-[#F5A623]/5' : 'border-[#2A2A32] hover:border-[#3A3A42]'}`}
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-12 h-12 text-[#F5A623] animate-spin mb-4" />
                    <p className="text-[#8A8A94]">Uploading...</p>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 rounded-full bg-[#1A1A1F] flex items-center justify-center mb-4">
                      <Upload className="w-8 h-8 text-[#5A5A64]" />
                    </div>
                    <p className="text-lg font-medium mb-2">Drop your file here</p>
                    <p className="text-[#5A5A64] text-sm">or click to browse</p>
                    <p className="text-[#3A3A42] text-xs mt-4">Images, Videos, Audio</p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* File Info Bar */}
          {selectedFile && (
            <div className="h-14 px-6 border-t border-[#2A2A32] bg-[#111114] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-[#1A1A1F] flex items-center justify-center text-[#F5A623]">
                  {getFileIcon(selectedFile.type)}
                </div>
                <div>
                  <p className="text-sm font-medium">{selectedFile.originalName}</p>
                  <p className="text-xs text-[#5A5A64]">{formatSize(selectedFile.size)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`${API_BASE}/download/${selectedFile.id}`}
                  className="p-2 hover:bg-[#1A1A1F] rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setSelectedFile(null)}
                  className="p-2 hover:bg-[#1A1A1F] rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Chat Panel */}
        <div className="w-96 border-l border-[#2A2A32] flex flex-col bg-[#111114]">
          <div className="p-4 border-b border-[#2A2A32]">
            <h2 className="font-medium flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#F5A623]" />
              Chat
            </h2>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-[#F5A623] text-black rounded-br-md'
                      : msg.processing
                        ? 'bg-[#1A1A1F] border border-[#2A2A32]'
                        : 'bg-[#1A1A1F] border border-[#2A2A32] rounded-bl-md'
                  }`}
                >
                  {msg.processing ? (
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#F5A623]" />
                      <span className="text-[#8A8A94]">{msg.content}</span>
                    </div>
                  ) : (
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  )}
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSubmit} className="p-4 border-t border-[#2A2A32]">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Try: resize to 800x600"
                disabled={processing || !selectedFile}
                className="flex-1 bg-[#1A1A1F] border border-[#2A2A32] rounded-xl px-4 py-3 text-sm placeholder:text-[#5A5A64] focus:outline-none focus:border-[#F5A623] disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={processing || !input.trim() || !selectedFile}
                className="p-3 bg-[#F5A623] hover:bg-[#FFB940] disabled:bg-[#2A2A32] disabled:text-[#5A5A64] rounded-xl transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            {!selectedFile && (
              <p className="text-xs text-[#5A5A64] mt-2">Upload a file first to start editing</p>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}