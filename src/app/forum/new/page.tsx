'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { useAuth } from '@/contexts/AuthContext'
import { ArrowLeft, MessageSquare, Send, Loader2, FileText } from 'lucide-react'

interface Category {
  id: number
  name: string
  description: string
  icon: string
  color: string
}

export default function NewPostPage() {
  const { user } = useAuth()
  const router = useRouter()
  
  const [categories, setCategories] = useState<Category[]>([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      router.push('/auth')
      return
    }
    fetchCategories()
  }, [user, router])

  const fetchCategories = async () => {
    try {
      const response = await fetch('http://localhost:5001/api/forum/categories')
      const data = await response.json()
      if (data.success) {
        setCategories(data.categories)
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!title.trim() || !content.trim() || !categoryId) {
      alert('Please fill in all fields')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('http://localhost:5001/api/forum/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          category_id: parseInt(categoryId)
        })
      })

      const data = await response.json()
      if (data.success) {
        router.push('/forum')
      } else {
        alert(data.message || 'Failed to create post')
      }
    } catch (error) {
      console.error('Failed to create post:', error)
      alert('Failed to create post. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const getCategoryColor = (color: string) => {
    const colorMap: { [key: string]: string } = {
      blue: 'border-blue-200 focus:ring-blue-500',
      orange: 'border-orange-200 focus:ring-orange-500',
      green: 'border-green-200 focus:ring-green-500',
      purple: 'border-purple-200 focus:ring-purple-500',
      indigo: 'border-indigo-200 focus:ring-indigo-500',
      emerald: 'border-emerald-200 focus:ring-emerald-500'
    }
    return colorMap[color] || 'border-gray-200 focus:ring-gray-500'
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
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
            
            <div className="flex items-center text-gray-600">
              <MessageSquare className="w-6 h-6 mr-2" />
              Create New Post
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-lg p-8"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div>
              <label htmlFor="title" className="block text-lg font-semibold text-gray-900 mb-3">
                <FileText className="w-5 h-5 inline mr-2" />
                Post Title
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter a descriptive title for your post..."
                className="w-full px-4 py-3 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                required
                maxLength={255}
              />
            </div>

            {/* Category */}
            <div>
              <label htmlFor="category" className="block text-lg font-semibold text-gray-900 mb-3">
                <MessageSquare className="w-5 h-5 inline mr-2" />
                Category
              </label>
              <select
                id="category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-4 py-3 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                required
              >
                <option value="">Select a category...</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.icon} {category.name}
                  </option>
                ))}
              </select>
              
              {/* Category Descriptions */}
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                {categories.map((category) => (
                  <div
                    key={category.id}
                    className={`p-3 rounded-lg border-2 transition-all cursor-pointer ${
                      categoryId === category.id.toString()
                        ? `${getCategoryColor(category.color)} bg-opacity-10`
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setCategoryId(category.id.toString())}
                  >
                    <div className="flex items-center mb-2">
                      <span className="text-lg mr-2">{category.icon}</span>
                      <span className="font-medium">{category.name}</span>
                    </div>
                    <p className="text-sm text-gray-600">{category.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Content */}
            <div>
              <label htmlFor="content" className="block text-lg font-semibold text-gray-900 mb-3">
                <FileText className="w-5 h-5 inline mr-2" />
                Post Content
              </label>
              <textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share your thoughts, questions, or insights..."
                rows={12}
                className="w-full px-4 py-3 text-lg border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-vertical"
                required
              />
              <p className="text-sm text-gray-500 mt-2">
                Tip: Be descriptive and provide context to help others understand your post better.
              </p>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={submitting || !title.trim() || !content.trim() || !categoryId}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-3 rounded-xl font-semibold flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Send className="w-5 h-5 mr-2" />}
                {submitting ? 'Creating Post...' : 'Create Post'}
              </motion.button>
            </div>
          </form>

          {/* Guidelines */}
          <div className="mt-8 p-6 bg-emerald-50 rounded-xl border border-emerald-200">
            <h3 className="text-lg font-semibold text-emerald-900 mb-3">Community Guidelines</h3>
            <ul className="space-y-2 text-emerald-800">
              <li className="flex items-start">
                <span className="text-emerald-600 mr-2">•</span>
                Be respectful and constructive in your discussions
              </li>
              <li className="flex items-start">
                <span className="text-emerald-600 mr-2">•</span>
                Stay on topic and choose the most appropriate category
              </li>
              <li className="flex items-start">
                <span className="text-emerald-600 mr-2">•</span>
                Provide valuable insights and ask thoughtful questions
              </li>
              <li className="flex items-start">
                <span className="text-emerald-600 mr-2">•</span>
                Share your knowledge and help others learn
              </li>
              <li className="flex items-start">
                <span className="text-emerald-600 mr-2">•</span>
                No spam or promotional content
              </li>
            </ul>
          </div>
        </motion.div>
      </div>
    </div>
  )
}