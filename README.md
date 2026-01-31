# Carousel Generator
**Transform long-form content into engaging Instagram & TikTok carousels**

Built for organic content teams to efficiently repurpose blog posts, articles, and documents into scroll-stopping social media carousels with AI-powered content breakdown and professional visual generation.

---

## Features

### 🎯 Core Capabilities
- **AI-Powered Content Breakdown** - Claude analyzes your content and structures it into 6-10 optimized slides
- **Multi-Platform Support** - Generate carousels for Instagram (1080x1080) or TikTok (1080x1920)
- **Professional Visual Generation** - Canvas-based rendering with 5 distinctive style presets
- **Flexible Input Methods** - Paste text, scrape URLs, or upload documents
- **Real-time Preview** - Navigate through slides before exporting
- **Batch Export** - Download individual slides or entire carousel sets

### 🎨 Visual Styles
1. **Modern Minimal** - Clean, sophisticated, high contrast
2. **Bold Statement** - Eye-catching typography, dramatic presence
3. **Soft Editorial** - Warm, magazine-inspired, elegant
4. **Vibrant Pop** - High energy, colorful, attention-grabbing
5. **Wellness Calm** - Soothing, nature-inspired, accessible

---

## Architecture

### Tech Stack
```
Frontend:     React 18+
AI Engine:    Claude API (Sonnet 4)
Graphics:     HTML5 Canvas API
Styling:      Inline React styles (no dependencies)
Deployment:   Vercel-ready
```

### Key Components

**1. Content Analyzer (Claude API)**
- Parses long-form content into structured carousel data
- Optimizes for platform-specific constraints
- Generates visual direction suggestions
- Returns JSON with slides array

**2. Canvas Renderer**
- Dynamically renders slides based on style presets
- Handles text wrapping, typography hierarchy
- Applies gradients, accents, brand elements
- Exports high-resolution PNGs (1080x1080 or 1080x1920)

**3. Input Processor**
- Direct text input via textarea
- URL scraping using Claude's web_fetch tool
- File upload support (.txt, .md, .doc, .docx)

**4. Style System**
```javascript
stylePresets = {
  fonts: { title, body },
  colors: { bg, accent, text },
  layout: 'centered' | 'top-heavy' | 'magazine' | 'dynamic' | 'spacious'
}
```

---

## Setup Instructions

### Prerequisites
- Node.js 18+ and npm
- Claude API access (via claude.ai account)

### Installation

**1. Create a new React project**
```bash
npx create-react-app carousel-generator
cd carousel-generator
```

**2. Replace App.js with the carousel generator**
```bash
# Copy carousel-generator.jsx content into src/App.js
```

**3. Update package.json scripts**
```json
{
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build"
  }
}
```

**4. Start development server**
```bash
npm start
```

The app will open at `http://localhost:3000`

### Deployment to Vercel

**1. Install Vercel CLI**
```bash
npm i -g vercel
```

**2. Build and deploy**
```bash
npm run build
vercel --prod
```

**3. Configure (if needed)**
- Framework Preset: Create React App
- Build Command: `npm run build`
- Output Directory: `build`

---

## Usage Guide

### Basic Workflow

**1. Select Platform & Style**
- Choose Instagram or TikTok format
- Pick a visual style preset

**2. Input Content**
- **Paste Text**: Copy-paste blog content directly
- **From URL**: Enter article URL for automatic scraping
- **Upload File**: Drag-drop .txt, .md, or .docx files

**3. Generate Carousel**
- Click "Generate Carousel"
- AI analyzes content and creates 6-10 slides
- Preview appears with navigation controls

**4. Review & Customize**
- Navigate through slides using prev/next buttons
- Switch between style presets in real-time
- View slide metadata in sidebar

**5. Export**
- Download current slide as PNG
- Download all slides in sequence
- Upload to Instagram/TikTok

### Content Best Practices

**Input Content (Long-form)**
- Blog posts: 800-2000 words ideal
- Articles with clear structure work best
- Listicles convert especially well
- How-to guides are perfect

**Carousel Structure (AI-Generated)**
```
Slide 1: Hook (Attention-grabbing title + subtitle)
Slides 2-8: Content (Numbered points with body text)
Slide 9: CTA (Call-to-action + final message)
```

**Character Limits**
- Titles: 2-8 words (punchy and scannable)
- Body text: 20-40 words per slide
- Subtitles: 10-15 words

---

## Customization

### Adding New Style Presets

Edit the `stylePresets` object in the component:

```javascript
const stylePresets = {
  yourStyle: {
    name: 'Your Style Name',
    fonts: { 
      title: 'Font Family Name', 
      body: 'Font Family Name' 
    },
    colors: { 
      bg: '#HEX', 
      accent: '#HEX', 
      text: '#HEX' 
    },
    layout: 'centered' // or custom layout type
  }
};
```

**Google Fonts Integration**
Add to your HTML `<head>`:
```html
<link href="https://fonts.googleapis.com/css2?family=Your+Font&display=swap" rel="stylesheet">
```

### Modifying Canvas Rendering

The `renderSlideToCanvas()` function handles all visual generation:

**Change dimensions:**
```javascript
const width = 1080;
const height = platform === 'instagram' ? 1080 : 1350; // Custom size
```

**Adjust typography:**
```javascript
ctx.font = `bold 64px ${style.fonts.title}`; // Increase title size
```

**Add brand logo:**
```javascript
// After rendering text
const logo = new Image();
logo.src = 'your-logo.png';
logo.onload = () => {
  ctx.drawImage(logo, width - 200, height - 100, 150, 40);
};
```

### Claude API Customization

Modify the prompt in `generateCarousel()` to change AI behavior:

```javascript
content: `You are a ${brand} content strategist...

Break down this content into ${slideCount} slides.
Tone: ${tone}
Audience: ${audience}

[Rest of prompt...]`
```

---

## Advanced Features

### URL Scraping with web_fetch

The tool uses Claude's web_fetch capability to extract content from URLs:

```javascript
tools: [{
  type: 'web_fetch_20250108',
  name: 'web_fetch'
}]
```

This enables:
- Direct blog post scraping
- Article content extraction
- Automatic text cleaning

### Document Upload Support

Currently supports:
- `.txt` - Plain text files
- `.md` - Markdown files
- `.doc/.docx` - Word documents (text extraction)

**To add PDF support**, integrate a library like `pdf-parse`:
```bash
npm install pdf-parse
```

### Batch Export Enhancement

For production ZIP export, add JSZip:

```bash
npm install jszip
```

```javascript
import JSZip from 'jszip';

const downloadAllSlidesAsZip = async () => {
  const zip = new JSZip();
  
  for (let i = 0; i < slides.length; i++) {
    setCurrentSlideIndex(i);
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const canvas = canvasRef.current;
    const blob = await new Promise(resolve => 
      canvas.toBlob(resolve, 'image/png')
    );
    zip.file(`slide-${i + 1}.png`, blob);
  }
  
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(zipBlob);
  link.download = 'carousel-slides.zip';
  link.click();
};
```

---

## API Integration

### Claude API Configuration

The tool calls Claude's `/v1/messages` endpoint:

**Request Structure:**
```javascript
{
  model: 'claude-sonnet-4-20250514',
  max_tokens: 1000,
  messages: [{
    role: 'user',
    content: 'Your prompt...'
  }],
  tools: [/* web_fetch if needed */]
}
```

**Response Parsing:**
```javascript
const responseText = data.content
  .filter(item => item.type === 'text')
  .map(item => item.text)
  .join('');

const jsonMatch = responseText.match(/\{[\s\S]*\}/);
const parsed = JSON.parse(jsonMatch[0]);
```

### Expected JSON Structure

```json
{
  "slides": [
    {
      "type": "hook",
      "title": "Stop Scrolling",
      "subtitle": "The ultimate guide to carousel content",
      "visual_note": "Bold gradient background"
    },
    {
      "type": "content",
      "number": 1,
      "title": "Hook Your Audience",
      "body": "The first slide needs to stop the scroll. Use pattern interrupts, bold claims, or curiosity gaps.",
      "visual_note": "Icon: magnet"
    },
    {
      "type": "cta",
      "title": "Start Creating",
      "body": "Save this for later and try it yourself",
      "visual_note": "Arrow pointing right"
    }
  ]
}
```

---

## Troubleshooting

### Common Issues

**Canvas not rendering**
- Check browser console for errors
- Ensure canvas ref is properly initialized
- Verify font loading (Google Fonts must load first)

**Claude API errors**
- Verify API access in claude.ai account
- Check rate limits (requests may be throttled)
- Ensure proper JSON parsing of response

**URL scraping fails**
- Some sites block scraping
- Firewall/CORS issues may prevent access
- Try copying content manually instead

**Downloaded images are blank**
- Wait for fonts to load before rendering
- Add font loading event listeners
- Increase setTimeout delay in batch export

### Font Loading Fix

```javascript
useEffect(() => {
  document.fonts.ready.then(() => {
    if (slides.length > 0) {
      renderSlideToCanvas(slides[currentSlideIndex], currentSlideIndex);
    }
  });
}, [slides, currentSlideIndex, stylePreset]);
```

---

## Roadmap

### Planned Features
- [ ] Video carousel export (MP4 for TikTok)
- [ ] Custom font upload
- [ ] Brand asset library (logos, colors, fonts)
- [ ] Template library (pre-designed layouts)
- [ ] Multi-language support
- [ ] Integration with Canva API
- [ ] Scheduled posting via Instagram/TikTok APIs
- [ ] Analytics tracking for carousel performance
- [ ] Collaborative editing (multi-user)
- [ ] Version history and rollback

### Integration Ideas
- **Fountain CMS**: Sync with blog posts automatically
- **Google Drive**: Auto-import docs from Drive folders
- **Notion**: Parse Notion pages directly
- **Slack**: Share carousels to team channels
- **Airtable**: Store carousel metadata and analytics

---

## Performance Optimization

### Current Performance
- Content analysis: ~3-5 seconds
- Canvas rendering: <100ms per slide
- Export: ~500ms per PNG

### Optimization Tips
1. **Lazy load fonts** - Only load fonts when needed
2. **Canvas pooling** - Reuse canvas instances
3. **Worker threads** - Offload rendering to Web Workers
4. **Caching** - Cache generated slides for re-export
5. **Compression** - Optimize PNG output size

---

## Contributing

This is a standalone tool for Fountain's organic content team. For feature requests or bug reports, contact the development team.

### Development Guidelines
- Keep dependencies minimal
- Maintain inline styling for portability
- Document all AI prompt changes
- Test across browsers (Chrome, Safari, Firefox)

---

## License

Internal tool for Fountain. All rights reserved.

---

## Support

For technical questions or feature requests:
- Email: dev@fountain.com
- Slack: #content-tools channel

**Built with ❤️ for the Fountain content team**
