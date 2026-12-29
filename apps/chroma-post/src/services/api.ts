import axios from 'axios'
import { Background } from '../types'
import { localBackgrounds } from './localBackgrounds'

const REMOVEBG_API_KEY = import.meta.env.VITE_REMOVEBG_API_KEY

/**
 * imageService utility.
 */
export const imageService = {
  async removeBackground(imageUrl: string): Promise<string> {
    // Optional: without a remove.bg key the photo is used as-is (no network call).
    if (!REMOVEBG_API_KEY) return imageUrl
    try {
      // Convert URL to Blob
      const response = await fetch(imageUrl)
      const blob = await response.blob()
      
      const formData = new FormData()
      formData.append('image_file', blob)
      formData.append('size', 'auto')

      const removeBgResponse = await axios.post('https://api.remove.bg/v1.0/removebg', formData, {
        headers: {
          'X-Api-Key': REMOVEBG_API_KEY,
        },
        responseType: 'blob'
      })

      return URL.createObjectURL(removeBgResponse.data)
    } catch (error) {
      console.error('Error removing background:', error)
      throw new Error('Failed to remove background')
    }
  },

  async combineWithBackground(foregroundUrl: string, backgroundUrl: string): Promise<string> {
    try {
      // Create a promise that resolves when both images are loaded
      const loadImage = (url: string): Promise<HTMLImageElement> => {
        return new Promise((resolve, reject) => {
          const img = new Image()
          img.crossOrigin = 'anonymous'  // Important for CORS
          img.onload = () => resolve(img)
          img.onerror = () => reject(new Error(`Failed to load image: ${url}`))
          img.src = url
        })
      }

      // Load both images
      const [foreground, background] = await Promise.all([
        loadImage(foregroundUrl),
        loadImage(backgroundUrl)
      ])

      // Create canvas with background dimensions
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Failed to get canvas context')

      // Set canvas size to background size
      canvas.width = background.width
      canvas.height = background.height

      // Draw background
      ctx.drawImage(background, 0, 0, canvas.width, canvas.height)

      // Calculate dimensions for foreground image to maintain aspect ratio
      const scale = Math.min(
        canvas.width / foreground.width,
        canvas.height / foreground.height
      ) * 0.8  // Scale down slightly to leave some padding

      const newWidth = foreground.width * scale
      const newHeight = foreground.height * scale

      // Center the foreground image
      const x = (canvas.width - newWidth) / 2
      const y = (canvas.height - newHeight) / 2

      // Draw foreground
      ctx.drawImage(foreground, x, y, newWidth, newHeight)

      // Convert to data URL
      return canvas.toDataURL('image/png')
    } catch (error) {
      console.error('Error combining images:', error)
      throw new Error('Failed to combine images')
    }
  }
}

/**
 * backgroundService utility.
 */
export const backgroundService = {
  /** Built-in gradient / pattern / SVG presets: no external API or key required. */
  async getRandomBackgrounds(query: string = 'background texture'): Promise<Background[]> {
    return localBackgrounds(query, 12)
  }
}

/**
 * captionService utility.
 */
export const captionService = {
  async generateCaptions(brandContext: string): Promise<string[]> {
    try {
      // Here you'll add the Gemini API integration
      // For now, returning mock data based on brand context
      // const prompt = `Generate 4 engaging social media captions for ${brandContext}. 
      //   Include emojis and make them attention-grabbing.`
      
      // Mock response for now
      return [
        `✨ ${brandContext} - Leading the way in innovation`,
        `🚀 Experience the difference with ${brandContext}`,
        `💫 ${brandContext} - Where quality meets excellence`,
        `🎯 Choose ${brandContext} for unmatched quality`
      ]
    } catch (error) {
      console.error('Error generating captions:', error)
      throw new Error('Failed to generate captions')
    }
  }
}

// ... rest of the previous api.ts code ... 