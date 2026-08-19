import ollama from 'ollama'

function getTemperature(city: string): string {
  const temperatures: Record<string, string> = {
    'New York': '22°C',
    London: '15°C',
    Tokyo: '18°C',
  }
  return temperatures[city] ?? 'Unknown'
}

const tools = [
  {
    type: 'function',
    function: {
      name: 'get_temperature',
      description: 'Get the current temperature for a city',
      parameters: {
        type: 'object',
        required: ['city'],
        properties: {
          city: { type: 'string', description: 'The name of the city' },
        },
      },
    },
  },
]

type Message = {
  role: string
  content: string
  tool_name?: string
  tool_calls?: Array<{
    function: {
      name: string
      arguments: { city: string }
    }
  }>
}

const messages: Message[] = [{ role: 'user', content: "What is the temperature in New York?" }]
console.log('用户输入', JSON.stringify({
  model: 'llama3.2:3b',
  messages,
  tools,
}))
const response = await ollama.chat({
  model: 'llama3.2:3b',
  messages,
  tools,
})

console.log('大模型回复:', JSON.stringify(response.message))

messages.push({
  role: response.message.role,
  content: response.message.content ?? '',
  tool_calls: response.message.tool_calls as Message['tool_calls'],
})

if (response.message.tool_calls?.length) {
  // only recommended for models which only return a single tool call
  const call = response.message.tool_calls[0]
  const args = call.function.arguments
  const result = getTemperature(args.city)
  // add the tool result to the messages
  console.log(`工具调用: getTemperature: ${result}`)
  messages.push({ role: 'tool', tool_name: call.function.name, content: result })
  console.log('agent输入:', { role: 'tool', tool_name: call.function.name, content: result })
  // generate the final response
  const finalResponse = await ollama.chat({ model: 'llama3.2:3b', messages, tools })
  console.log('大模型回复:', finalResponse.message)
}