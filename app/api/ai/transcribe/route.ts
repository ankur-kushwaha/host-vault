import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'OPENAI_API_KEY is not configured on the server.' },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const audio = formData.get('audio');
    if (!(audio instanceof Blob)) {
      return NextResponse.json(
        { error: 'Audio file is required.' },
        { status: 400 }
      );
    }

    const openAiForm = new FormData();
    openAiForm.append('file', audio, 'voice-command.webm');
    openAiForm.append('model', 'whisper-1');

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: openAiForm,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI Whisper error:', response.status, errorText);
      return NextResponse.json(
        { error: 'Failed to transcribe audio.' },
        { status: 502 }
      );
    }

    const data = (await response.json()) as { text?: string };
    return NextResponse.json({ text: (data.text || '').trim() });
  } catch (error) {
    console.error('POST /api/ai/transcribe failed:', error);
    return NextResponse.json(
      { error: 'Failed to process audio transcription.' },
      { status: 500 }
    );
  }
}
