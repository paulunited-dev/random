# StreamAudio - YouTube Live Audio Player

A lightweight, modern YouTube audio player for live streams built with Next.js 16, React 19, and TypeScript.

## Features

- **Audio-Only Mode**: Listen to YouTube live streams without video, saving bandwidth
- **Clean Interface**: Modern, dark-themed UI with smooth animations
- **Live Visualizer**: Audio visualization bars that animate while playing
- **Playlist Management**: Add, play, and delete multiple streams
- **Volume Control**: Easy-to-use volume slider with mute support
- **Real-time Status**: Shows playing, paused, buffering, and error states
- **Quick Add**: Pre-configured buttons for popular streams (Lofi Girl, Sky News)

## Tech Stack

- **Next.js 16** (App Router)
- **React 19**
- **TypeScript**
- **Tailwind CSS 4**
- **YouTube IFrame API**

## Getting Started

### Prerequisites

- Node.js 20+ recommended
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Run the development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Usage

1. **Add a Stream**: Paste a YouTube live stream URL into the input field
2. **Play/Pause**: Click the play button to start or pause the stream
3. **Volume Control**: Use the slider to adjust volume (0-100)
4. **Switch Streams**: Click on any stream in your playlist to switch to it
5. **Delete Streams**: Click the trash icon to remove a stream from your playlist

### Quick Add Buttons

- **Lofi Girl**: Instantly add the popular Lofi Hip Hop stream
- **Sky News**: Add Sky News live stream

## Architecture

### Component Structure

The application is built as a single-page client component with:

- **State Management**: React hooks (`useState`, `useEffect`, `useRef`)
- **YouTube Integration**: YouTube IFrame API loaded dynamically
- **TypeScript Types**: Full type safety with custom interfaces
- **Responsive Design**: Mobile-friendly layout with Tailwind CSS

### Key Files

- `app/page.tsx` - Main application component with all functionality
- `app/layout.tsx` - Root layout with metadata and font configuration
- `app/globals.css` - Global styles and Tailwind configuration

## Features in Detail

### Audio Visualizer

Animated bars that respond to the playing state, providing visual feedback without showing the video.

### Hidden Player

The YouTube video player is rendered off-screen (position: absolute with negative coordinates) to enable audio playback while keeping the interface clean.

### Error Handling

Graceful error messages for:
- Invalid YouTube URLs
- Restricted/unavailable videos
- Network issues

## Browser Support

Works in all modern browsers that support:
- ES6+ JavaScript
- YouTube IFrame API
- CSS Grid/Flexbox

## Performance

- **Optimized Build**: Static generation where possible
- **Minimal Bundle**: Only necessary dependencies
- **Fast Hydration**: React 19 performance improvements

## License

MIT

## Contributing

Feel free to submit issues and enhancement requests!
