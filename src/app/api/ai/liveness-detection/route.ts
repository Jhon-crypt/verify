import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { images, detectionType } = await request.json()

    if (!images || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json({ error: 'Images are required' }, { status: 400 })
    }

    let prompt = ''
    
    if (detectionType === 'liveness') {
      prompt = `Analyze these face images for liveness detection. Look for:
      1. Natural facial expressions and micro-movements
      2. Proper lighting and shadows that indicate a real person
      3. Eye reflections and natural skin texture
      4. Head position changes if multiple images provided
      5. Any signs of photo/video replay attacks
      
      Respond with JSON: {"isLive": boolean, "confidence": number, "reason": "explanation"}`
    } else if (detectionType === 'comparison') {
      prompt = `Compare these face images to determine if they show the same person. Look for:
      1. Facial structure and bone structure consistency
      2. Eye shape, nose shape, and mouth characteristics
      3. Facial proportions and measurements
      4. Unique identifying features like scars, moles, etc.
      
      Respond with JSON: {"isMatch": boolean, "confidence": number, "reason": "explanation"}`
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4-vision-preview",
      messages: [
        {
          role: "user",
          content: [
            { 
              type: "text", 
              text: prompt 
            },
            ...images.map((image: string) => ({
              type: "image_url",
              image_url: {
                url: image,
                detail: "high"
              }
            }))
          ],
        },
      ],
      max_tokens: 300,
    })

    const analysis = response.choices[0]?.message?.content
    
    if (!analysis) {
      throw new Error('No analysis returned from OpenAI')
    }

    // Parse the JSON response
    const result = JSON.parse(analysis)
    
    return NextResponse.json({
      success: true,
      analysis: result,
      usage: response.usage
    })

  } catch (error) {
    console.error('Liveness detection error:', error)
    return NextResponse.json({ 
      error: 'Failed to analyze images',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
} 