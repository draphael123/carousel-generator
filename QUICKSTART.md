# Quick Start Guide
**Get your carousel generator running in 5 minutes**

## Local Development

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Configure API Key
Copy the env example and add your Anthropic API key:
```bash
cp env.example .env.local
# Edit .env.local and add: VITE_ANTHROPIC_API_KEY=your_api_key_here
```

Get your API key at [console.anthropic.com](https://console.anthropic.com)

### Step 3: Run Locally
```bash
npm start
```

Visit `http://localhost:5173` 🎉

---

## Deploy to Vercel (5 minutes)

### Option A: Vercel CLI (Recommended)

```bash
# 1. Install Vercel CLI
npm i -g vercel

# 2. Build your app
npm run build

# 3. Deploy
vercel --prod

# Follow prompts:
# - Project name: carousel-generator
# - Framework: Vite
# - Build command: npm run build
# - Output directory: dist
```

Your app will be live at `https://carousel-generator.vercel.app`

**Note:** Add `VITE_ANTHROPIC_API_KEY` in Vercel project settings → Environment Variables for production.

### Option B: Vercel Dashboard

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Click "Import Project"
4. Select your GitHub repo
5. Configure:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
6. Add `VITE_ANTHROPIC_API_KEY` in Environment Variables
7. Click "Deploy"

---

## First Time Setup

### 1. Test with Sample Content
Paste this blog excerpt to test:

```
The Benefits of Morning Meditation

Starting your day with meditation can transform your entire routine. Here's why thousands of people are making it a daily habit.

Reduces Stress and Anxiety
Morning meditation activates your parasympathetic nervous system, lowering cortisol levels and setting a calm tone for the day ahead.

Improves Focus and Clarity
Just 10 minutes of mindfulness practice has been shown to increase attention span and decision-making abilities by up to 30%.

Boosts Emotional Intelligence
Regular meditation strengthens the prefrontal cortex, enhancing your ability to regulate emotions and respond thoughtfully rather than react impulsively.

Enhances Sleep Quality
Paradoxically, morning meditation improves nighttime sleep by reducing racing thoughts and establishing healthy circadian rhythms.

Start Small and Be Consistent
You don't need an hour of zen to see benefits. Start with 5 minutes and gradually increase as the habit forms.
```

### 2. Generate Your First Carousel
1. Select platform (Instagram)
2. Choose style (Modern Minimal)
3. Paste content above
4. Click "Generate Carousel"
5. Wait 3-5 seconds
6. Navigate through slides
7. Download and test on Instagram Stories

### 3. Customize for Your Brand

Edit `carousel-generator.jsx`:

**Change brand name and colors:**
```javascript
// Line ~600 - Update footer text
<p>Built for Your Brand · Powered by Claude API</p>

// Line ~45 - Add your brand to style presets
yourBrand: {
  name: 'Your Brand Style',
  fonts: { title: 'Your Font', body: 'Your Font' },
  colors: { bg: '#000000', accent: '#FF0000', text: '#FFFFFF' },
  layout: 'centered'
}
```

**Add your logo:**
```javascript
// In renderSlideToCanvas(), after text rendering:
const logo = new Image();
logo.src = '/path/to/your-logo.png';
logo.onload = () => {
  ctx.drawImage(logo, width - 200, height - 100, 150, 40);
};
```

---

## Troubleshooting

**Fonts not loading?**
```bash
# Check public/index.html has Google Fonts links
# Wait for fonts.ready before rendering
```

**Canvas rendering blank?**
```javascript
// Add delay for font loading
useEffect(() => {
  document.fonts.ready.then(() => {
    renderSlideToCanvas(slides[currentSlideIndex], currentSlideIndex);
  });
}, [currentSlideIndex, slides]);
```

**Claude API not working?**
- Verify you're logged into claude.ai
- Check browser console for errors
- Try refreshing the page

---

## Next Steps

✅ Generate your first carousel
✅ Download and post to Instagram
✅ Customize colors and fonts for your brand
✅ Add your logo to templates
✅ Train your team on the tool

**Advanced:**
- Set up batch processing for multiple posts
- Integrate with your CMS or blog
- Create custom style presets for different campaigns
- Add analytics tracking

---

## Support

**Need help?**
- Check the main README.md for detailed docs
- Review the troubleshooting section
- Contact: dev@fountain.com

**Feature requests?**
- Suggest new style presets
- Request platform support (LinkedIn, Pinterest)
- Propose integrations (Notion, Airtable)

---

**You're ready to create amazing carousels! 🚀**
