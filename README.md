# SurveyRank - Next.js with Real Multiplayer

A fun and educational game where players race against time to sort real-world statistics! Now with real-time multiplayer support using WebSocket.

## Features

- **Single Player Mode**: Choose from 12 different categories and test your knowledge
- **Multiplayer Mode**: Create rooms, join friends, or quick match with random players
- **Real-time Gameplay**: See other players' progress live during multiplayer matches
- **Leaderboard**: Track your scores and compete with others
- **AI-Generated Questions**: Powered by OpenRouter API for endless variety

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS
- **Real-time**: Socket.IO for WebSocket communication
- **AI**: OpenRouter API (supports multiple AI models including Gemini, GPT, Claude, etc.)
- **Charts**: Recharts for data visualization

## Getting Started

### Prerequisites

- Node.js 18+ installed
- An OpenRouter API key ([Get one here](https://openrouter.ai/keys))

### Installation

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Create a `.env.local` file in the root directory:

```bash
cp .env.example .env.local
```

3. Add your OpenRouter API key to `.env.local`:

```
OPENROUTER_API_KEY=your_actual_api_key_here

# Optional: Choose a specific model (default is google/gemini-2.0-flash-exp:free)
OPENROUTER_MODEL=google/gemini-2.0-flash-exp:free
```

**Available Models**: OpenRouter supports many AI models. See the full list at [openrouter.ai/models](https://openrouter.ai/models). Some popular options:
- `google/gemini-2.0-flash-exp:free` - Free Gemini model (default)
- `anthropic/claude-3.5-sonnet` - Claude 3.5 Sonnet
- `openai/gpt-4-turbo` - GPT-4 Turbo
- `meta-llama/llama-3.1-70b-instruct` - Llama 3.1

### Running the Application

Development mode:

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

Production build:

```bash
npm run build
npm start
```

## How to Play

### Single Player
1. Enter your player name
2. Select a category (Movies, Sports, Geography, etc.)
3. Drag and drop items to sort them correctly
4. Submit before time runs out!

### Multiplayer
1. Click "Mode Multiplayer"
2. Choose to:
   - **Quick Match**: Get matched with random players
   - **Create Room**: Choose a category and share the room code
   - **Join Room**: Enter a friend's room code
3. Wait for the host to start the game
4. Race against other players to sort correctly!

## Deployment

This app uses a custom Node.js server for WebSocket support. Deploy to platforms that support Node.js servers:

- **Railway**: Recommended, easy deployment
- **Render**: Good free tier
- **DigitalOcean App Platform**: Scalable option
- **Heroku**: Classic choice

**Note**: Vercel is NOT compatible due to the custom server requirement.

## Project Structure

```
src/
├── app/
│   ├── api/question/     # Gemini API route
│   ├── layout.tsx        # Root layout
│   ├── page.tsx          # Home page
│   └── globals.css       # Global styles
├── components/
│   ├── GameClient.tsx    # Main game component
│   ├── Button.tsx        # Reusable button
│   ├── SortableItem.tsx  # Drag-and-drop item
│   └── ResultChart.tsx   # Results visualization
├── services/
│   ├── socketService.ts  # Socket.IO client
│   └── geminiService.ts  # API client
└── types/
    └── index.ts          # TypeScript types

server.js                 # Custom Next.js + Socket.IO server
```

## License

MIT

## Credits

Built with ❤️ using Next.js, Socket.IO, and OpenRouter API
