'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { useAuth } from '@/contexts/AuthContext'
import { ArrowLeft, MessageSquare, User, Calendar, Eye, Edit3, Trash2, Send, Loader2 } from 'lucide-react'

interface Reply {
  id: number
  content: string
  author_name: string
  author_last_name: string
  author_institution: string
  author_role: string
  created_at: string
  updated_at: string
}

interface Post {
  id: number
  title: string
  content: string
  author_name: string
  author_last_name: string
  author_institution: string
  author_role: string
  category_name: string
  category_color: string
  views: number
  reply_count: number
  created_at: string
  last_reply_at: string | null
}

export default function ForumPostPage() {
  const { user } = useAuth()
  const params = useParams()
  const router = useRouter()
  const postId = params.id as string

  const [post, setPost] = useState<Post | null>(null)
  const [replies, setReplies] = useState<Reply[]>([])
  const [loading, setLoading] = useState(true)
  const [replyContent, setReplyContent] = useState('')
  const [submittingReply, setSubmittingReply] = useState(false)
  const [editingPost, setEditingPost] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editContent, setEditContent] = useState('')
  const [submittingEdit, setSubmittingEdit] = useState(false)

  useEffect(() => {
    fetchPost()
  }, [postId])

  const fetchPost = async () => {
    try {
      setLoading(true)
      const response = await fetch(`http://localhost:5001/api/forum/posts/${postId}`)
      const data = await response.json()
      if (data.success) {
        setPost(data.post)
        setReplies(data.replies)
      } else {
        router.push('/forum')
      }
    } catch (error) {
      console.error('Failed to fetch post:', error)
      router.push('/forum')
    } finally {
      setLoading(false)
    }
  }

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !replyContent.trim()) return

    setSubmittingReply(true)
    try {
      const response = await fetch(`http://localhost:5001/api/forum/posts/${postId}/replies`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          content: replyContent.trim()
        })
      })

      const data = await response.json()
      if (data.success) {
        setReplies([...replies, data.reply])
        setReplyContent('')
        // Update post reply count
        if (post) {
          setPost({
            ...post,
            reply_count: post.reply_count + 1,
            last_reply_at: new Date().toISOString()
          })
        }
      }
    } catch (error) {
      console.error('Failed to submit reply:', error)
    } finally {
      setSubmittingReply(false)
    }
  }

  const handleEditPost = async () => {
    if (!user || !post) return

    setSubmittingEdit(true)
    try {
      const response = await fetch(`http://localhost:5001/api/forum/posts/${postId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title: editTitle,
          content: editContent
        })
      })

      const data = await response.json()
      if (data.success) {
        setPost(data.post)
        setEditingPost(false)
      }
    } catch (error) {
      console.error('Failed to update post:', error)
    } finally {
      setSubmittingEdit(false)
    }
  }

  const handleDeletePost = async () => {
    if (!user || !post) return

    if (!confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`http://localhost:5001/api/forum/posts/${postId}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      const data = await response.json()
      if (data.success) {
        router.push('/forum')
      }
    } catch (error) {
      console.error('Failed to delete post:', error)
    }
  }

  const startEditing = () => {
    if (!post) return
    setEditTitle(post.title)
    setEditContent(post.content)
    setEditingPost(true)
  }

  const cancelEditing = () => {
    setEditingPost(false)
    setEditTitle('')
    setEditContent('')
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getCategoryColor = (color: string) => {
    const colorMap: { [key: string]: string } = {
      blue: 'bg-blue-100 text-blue-800 border-blue-200',
      orange: 'bg-orange-100 text-orange-800 border-orange-200',
      green: 'bg-green-100 text-green-800 border-green-200',
      purple: 'bg-purple-100 text-purple-800 border-purple-200',
      indigo: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200'
    }
    return colorMap[color] || 'bg-gray-100 text-gray-800 border-gray-200'
  }

  const canEditPost = user && post && (user.email === post.author_name || user.role === 'admin')

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <MessageSquare className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Post not found</h2>
          <p className="text-gray-600 mb-4">The post you're looking for doesn't exist or has been deleted.</p>
          <Link href="/forum">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-semibold"
            >
              Back to Forum
            </motion.button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <Link href="/forum" className="flex items-center text-emerald-600 hover:text-emerald-700">
              <ArrowLeft className="w-5 h-5 mr-2" />
              Back to Forum
            </Link>
            
            {canEditPost && (
              <div className="flex space-x-2">
                {!editingPost && (
                  <>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={startEditing}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium flex items-center"
                    >
                      <Edit3 className="w-4 h-4 mr-2" />
                      Edit
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleDeletePost}
                      className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium flex items-center"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </motion.button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Post */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-lg p-8 mb-8"
        >
          {/* Post Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium mr-3 ${getCategoryColor(post.category_color)}`}>
                  {post.category_name}
                </span>
                <span className="text-gray-500 text-sm">
                  {formatDate(post.created_at)}
                </span>
              </div>
              
              <div className="flex items-center text-gray-500 text-sm">
                <Eye className="w-4 h-4 mr-1" />
                <span>{post.views} views</span>
              </div>
            </div>

            {editingPost ? (
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="text-2xl font-bold text-gray-900 w-full mb-4 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            ) : (
              <h1 className="text-3xl font-bold text-gray-900 mb-4">{post.title}</h1>
            )}
          </div>

          {/* Post Content */}
          {editingPost ? (
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={10}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent mb-4"
            />
          ) : (
            <div className="prose prose-lg max-w-none text-gray-700 leading-relaxed mb-6">
              {post.content.split('\n').map((paragraph, index) => (
                <p key={index} className="mb-4">{paragraph}</p>
              ))}
            </div>
          )}

          {/* Post Author */}
          <div className="flex items-center justify-between border-t pt-4">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center mr-3">
                <User className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <div className="font-semibold text-gray-900">
                  {post.author_name} {post.author_last_name}
                </div>
                <div className="text-sm text-gray-600">
                  {post.author_institution && `${post.author_institution} • `}
                  {post.author_role}
                </div>
              </div>
            </div>

            {editingPost && (
              <div className="flex space-x-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleEditPost}
                  disabled={submittingEdit}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium flex items-center disabled:opacity-50"
                >
                  {submittingEdit ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                  {submittingEdit ? 'Saving...' : 'Save'}
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={cancelEditing}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium"
                >
                  Cancel
                </motion.button>
              </div>
            )}
          </div>
        </motion.div>

        {/* Reply Form */}
        {user && !editingPost && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-lg p-6 mb-8"
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Leave a Reply</h3>
            <form onSubmit={handleReply}>
              <textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="Share your thoughts..."
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent mb-4"
                required
              />
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={submittingReply || !replyContent.trim()}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submittingReply ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Send className="w-5 h-5 mr-2" />}
                {submittingReply ? 'Posting...' : 'Post Reply'}
              </motion.button>
            </form>
          </motion.div>
        )}

        {/* Replies */}
        {replies.length > 0 && (
          <div className="space-y-6">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">
              {replies.length} {replies.length === 1 ? 'Reply' : 'Replies'}
            </h3>
            
            {replies.map((reply, index) => (
              <motion.div
                key={reply.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-xl shadow-md p-6"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center mr-3">
                      <User className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900">
                        {reply.author_name} {reply.author_last_name}
                      </div>
                      <div className="text-sm text-gray-600">
                        {reply.author_institution && `${reply.author_institution} • `}
                        {reply.author_role}
                      </div>
                    </div>
                  </div>
                  <div className="text-sm text-gray-500">
                    {formatDate(reply.created_at)}
                  </div>
                </div>

                <div className="prose prose max-w-none text-gray-700 leading-relaxed">
                  {reply.content.split('\n').map((paragraph, index) => (
                    <p key={index} className="mb-4">{paragraph}</p>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}