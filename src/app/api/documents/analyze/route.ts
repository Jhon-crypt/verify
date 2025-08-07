import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export async function POST(request: NextRequest) {
  try {
    const { imageData, documentType } = await request.json();

    if (!imageData) {
      return NextResponse.json(
        { error: 'Image data is required' },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Google Gemini API key not configured' },
        { status: 500 }
      );
    }

    // Initialize Gemini
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Create the prompt based on document type
    let prompt = '';
    if (documentType === 'nin') {
      prompt = `Analyze this Nigerian National Identity Number (NIN) document image and extract the following information in JSON format:
      
      {
        "nin_number": "11-digit NIN number",
        "full_name": "Complete name as shown",
        "date_of_birth": "Date in YYYY-MM-DD format",
        "gender": "Male/Female",
        "state_of_origin": "State of origin",
        "place_of_birth": "Place of birth if visible",
        "confidence": "Overall confidence score from 0 to 1"
      }
      
      Important guidelines:
      - Extract ONLY the text that is clearly visible and readable
      - If any field is not clearly visible, set it to null
      - Format dates as YYYY-MM-DD
      - Use "Male" or "Female" for gender (not M/F)
      - Provide a confidence score based on image quality and text clarity
      - Return valid JSON only, no additional text`;
    } else if (documentType === 'passport') {
      prompt = `Analyze this International Passport document image and extract the following information in JSON format:
      
      {
        "passport_number": "Passport number as shown",
        "full_name": "Complete name as shown on passport",
        "date_of_birth": "Date of birth in YYYY-MM-DD format",
        "gender": "Male/Female/M/F as shown",
        "nationality": "Nationality as shown",
        "place_of_birth": "Place of birth if visible",
        "issue_date": "Issue date in YYYY-MM-DD format if visible",
        "expiry_date": "Expiry date in YYYY-MM-DD format if visible",
        "confidence": "Overall confidence score from 0 to 1"
      }
      
      Important guidelines:
      - Extract ONLY the text that is clearly visible and readable from the passport data page
      - If any field is not clearly visible, set it to null
      - Format all dates as YYYY-MM-DD
      - For gender, extract exactly as shown (Male/Female/M/F) then normalize to "male" or "female"
      - Look for the passport number in the top right corner or machine readable zone
      - Extract the full name from the surname and given names fields
      - Provide a confidence score based on image quality and text clarity
      - Return valid JSON only, no additional text`;
    } else {
      prompt = `Analyze this document image and extract any visible text information in JSON format.`;
    }

    // Convert base64 image data to the format Gemini expects
    const base64Data = imageData.replace(/^data:image\/[a-z]+;base64,/, '');

    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: "image/jpeg"
      }
    };

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const extractedText = response.text();
    
    if (!extractedText) {
      return NextResponse.json(
        { error: 'Failed to extract information from image' },
        { status: 500 }
      );
    }

    // Try to parse the JSON response
    let extractedData;
    try {
      // Clean the response (remove any markdown formatting)
      const cleanedText = extractedText.replace(/```json\n?|\n?```/g, '').trim();
      extractedData = JSON.parse(cleanedText);
    } catch {
      console.error('Failed to parse Gemini response:', extractedText);
      return NextResponse.json(
        { 
          error: 'Failed to parse extracted information',
          raw_response: extractedText
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      extracted_data: extractedData,
      raw_response: extractedText
    });

  } catch (error) {
    console.error('Document analysis error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to analyze document',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
} 