# Translator

A real-time translation application built with Next.js, OpenAI, and Deepgram.

## Tech Stack

- **Next.js 14.1.0** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **OpenAI API** - Translation services
- **Deepgram SDK** - Speech-to-text processing
- **WebSockets** - Real-time communication
- **Custom Node.js server** - WebSocket support

## Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn
- OpenAI API key

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```bash
cp .env.example .env.local
```

Add your OpenAI API key:

```
OPENAI_API_KEY=your_api_key_here
```

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production

```bash
npm run build
npm start
```

## Available Scripts

- `npm run dev` - Start development server with custom WebSocket support
- `npm run build` - Build the application for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

## Project Structure

```
translator/
├── app/              # Next.js app directory
├── components/       # React components
├── hooks/           # Custom React hooks
├── lib/             # Utility functions and libraries
├── server.js        # Custom Node.js server with WebSocket support
└── ...config files
```

## License

Private
