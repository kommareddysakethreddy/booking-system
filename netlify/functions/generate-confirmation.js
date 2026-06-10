const FALLBACK_MESSAGE = 'Your booking is confirmed.'

exports.handler = async (event) => {
  const headers = { 'Content-Type': 'application/json' }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' }),
    }
  }

  let body
  try {
    body = JSON.parse(event.body || '{}')
  } catch {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'Invalid JSON body' }),
    }
  }

  const apiKey = process.env.ANTHROPIC_API_KEY

  if (!apiKey) {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: FALLBACK_MESSAGE }),
    }
  }

  const { startTime, endTime, email } = body
  const prompt = [
    'Write a short, professional booking confirmation message.',
    startTime && endTime
      ? `Appointment: ${startTime} to ${endTime}.`
      : 'Appointment time was not provided.',
    email ? `Customer email: ${email}.` : '',
    'Keep it to one or two sentences. Return only the message text.',
  ]
    .filter(Boolean)
    .join(' ')

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-20241022',
        max_tokens: 150,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!response.ok) {
      console.error('Claude API request failed with status:', response.status)
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ message: FALLBACK_MESSAGE }),
      }
    }

    const data = await response.json()
    const message = data.content?.[0]?.text?.trim() || FALLBACK_MESSAGE

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message }),
    }
  } catch (error) {
    console.error('Confirmation generation failed:', error)
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: FALLBACK_MESSAGE }),
    }
  }
}
