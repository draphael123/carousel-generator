import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Download, Sparkles, FileText, Wand2, ImagePlus, RotateCcw, Save } from 'lucide-react';
import { exportAsText, saveDraft, loadDraft } from './utilities';

// Design: Editorial/Magazine style with bold typography and sophisticated gradients
// Inspired by modern content tools but with a distinctive creative edge

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY;
const DRAFT_KEY = 'carousel-generator-draft';
const MAX_INPUT_CHARS = 50000;
const RATE_LIMIT_MS = 3000;

const SAMPLE_SLIDES = [
  { type: 'hook', title: 'Stop Scrolling', subtitle: 'The ultimate guide to creating scroll-stopping carousels that convert', visual_note: 'Bold gradient' },
  { type: 'content', number: 1, title: 'Hook Your Audience', body: 'The first slide needs to stop the scroll. Use pattern interrupts, bold claims, or curiosity gaps.', visual_note: 'Icon: magnet' },
  { type: 'content', number: 2, title: 'One Idea Per Slide', body: 'Keep it simple. Each slide should convey one clear point. Less text, more impact.', visual_note: 'Icon: target' },
  { type: 'content', number: 3, title: 'Strong Visual Hierarchy', body: 'Use size, weight, and spacing to guide the eye. Title first, then supporting text.', visual_note: 'Icon: layers' },
  { type: 'cta', title: 'Start Creating', body: 'Save this for later and try it with your own content. Your audience is waiting.', visual_note: 'Arrow pointing right' }
];

const INPUT_HINTS = {
  text: 'Paste your content as text—not links. For videos (YouTube, TikTok, etc.), copy the transcript first, then paste it here. Also works for articles, blog posts, and any long-form text.',
  file: 'Upload .txt or .md files. For videos: export or copy the transcript to a file first, then upload. Links to videos do not work.'
};

const PLATFORM_DIMS = {
  instagram: { width: 1080, height: 1080 },
  tiktok: { width: 1080, height: 1920 },
  youtube: { width: 1080, height: 1920 },
  linkedin: { width: 1200, height: 627 },
  pinterest: { width: 1000, height: 1500 }
};

const TONE_OPTIONS = [
  { value: 'professional', label: 'Professional' },
  { value: 'casual', label: 'Casual' },
  { value: 'educational', label: 'Educational' },
  { value: 'inspirational', label: 'Inspirational' },
  { value: 'bold', label: 'Bold & Punchy' }
];

const getApiHeaders = () => {
  const headers = {
    'Content-Type': 'application/json',
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true', // Required for browser CORS
  };
  if (API_KEY) {
    headers['x-api-key'] = API_KEY;
  }
  return headers;
};

const CarouselGenerator = () => {
  const [input, setInput] = useState('');
  const [inputType, setInputType] = useState('text'); // text, file
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [platform, setPlatform] = useState('instagram');
  const [loadingStep, setLoadingStep] = useState('');
  const [lastGenerateTime, setLastGenerateTime] = useState(0);
  const [tone, setTone] = useState('professional');
  const [brandName, setBrandName] = useState(import.meta.env.VITE_BRAND_NAME || 'FOUNTAIN');

  const platformNames = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', linkedin: 'LinkedIn', pinterest: 'Pinterest' };
  const [stylePreset, setStylePreset] = useState('modern');
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [error, setError] = useState(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  // Load draft on mount
  useEffect(() => {
    const draft = loadDraft(DRAFT_KEY);
    if (draft?.input && !draft?.slides?.length) {
      setInput(draft.input);
      setInputType(draft.inputType === 'file' ? 'file' : 'text');
    }
  }, []);

  // Save draft when we have input or slides
  useEffect(() => {
    if (input.trim() || slides.length > 0) {
      saveDraft(DRAFT_KEY, { input, inputType, slides, platform, stylePreset });
    }
  }, [input, inputType, slides, platform, stylePreset]);

  const loadDemo = () => {
    setSlides(SAMPLE_SLIDES);
    setCurrentSlideIndex(0);
    setError(null);
  };

  const stylePresets = {
    modern: {
      name: 'Modern Minimal',
      fonts: { title: 'DM Sans', body: 'Inter' },
      colors: { bg: '#0A0A0A', accent: '#FF6B35', text: '#FFFFFF' },
      layout: 'centered'
    },
    bold: {
      name: 'Bold Statement',
      fonts: { title: 'Bebas Neue', body: 'Roboto' },
      colors: { bg: '#1A1A2E', accent: '#FFD93D', text: '#FFFFFF' },
      layout: 'top-heavy'
    },
    soft: {
      name: 'Soft Editorial',
      fonts: { title: 'Playfair Display', body: 'Lora' },
      colors: { bg: '#F5E6D3', accent: '#C7956D', text: '#2C2C2C' },
      layout: 'magazine'
    },
    vibrant: {
      name: 'Vibrant Pop',
      fonts: { title: 'Poppins', body: 'Poppins' },
      colors: { bg: '#FF006E', accent: '#FFBE0B', text: '#FFFFFF' },
      layout: 'dynamic'
    },
    wellness: {
      name: 'Wellness Calm',
      fonts: { title: 'Montserrat', body: 'Open Sans' },
      colors: { bg: '#E8F5E9', accent: '#4CAF50', text: '#1B5E20' },
      layout: 'spacious'
    }
  };

  // Parse content into carousel slides using Claude API
  const generateCarousel = async () => {
    setError(null);
    if (input.length > MAX_INPUT_CHARS) {
      setError(`Input too long. Maximum ${MAX_INPUT_CHARS.toLocaleString()} characters.`);
      return;
    }
    const now = Date.now();
    if (now - lastGenerateTime < RATE_LIMIT_MS) {
      setError(`Please wait ${Math.ceil((RATE_LIMIT_MS - (now - lastGenerateTime)) / 1000)}s before generating again.`);
      return;
    }
    if (!API_KEY) {
      setError('API key not configured. Add VITE_ANTHROPIC_API_KEY to .env.local (get one at console.anthropic.com)');
      return;
    }
    setLoading(true);
    setLastGenerateTime(now);
    try {
      const contentToAnalyze = input;
      setLoadingStep('Generating carousel slides...');
      // Generate carousel breakdown
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: getApiHeaders(),
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: `You are a social media content strategist specializing in ${platform} carousels.

Break down this long-form content into an engaging ${platform} carousel of 6-10 slides.
Tone: ${tone}.

Content:
${contentToAnalyze}

Return ONLY valid JSON in this exact format (no markdown, no preamble):
{
  "slides": [
    {
      "type": "hook",
      "title": "Attention-grabbing title (2-6 words)",
      "subtitle": "Compelling subtitle (10-15 words)",
      "visual_note": "Suggested visual element or design direction"
    },
    {
      "type": "content",
      "number": 1,
      "title": "Main point title (3-8 words)",
      "body": "Supporting text (20-40 words)",
      "visual_note": "Icon or visual suggestion"
    },
    ...more content slides...
    {
      "type": "cta",
      "title": "Call to action title",
      "body": "Final message and action",
      "visual_note": "CTA visual direction"
    }
  ]
}

Make it punchy, scannable, and optimized for ${platform}. Each slide should stand alone but flow together.`
          }]
        })
      });

      let data;
      try {
        data = await response.json();
      } catch (e) {
        throw new Error(`API request failed. Check your API key and try again. (${response.status})`);
      }
      if (!response.ok) {
        throw new Error(data.error?.message || `API error: ${response.status}`);
      }
      const responseText = (data.content || [])
        .filter(item => item.type === 'text')
        .map(item => item.text)
        .join('');

      // Clean and parse JSON response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        setSlides(parsed.slides || []);
        setCurrentSlideIndex(0);
      } else {
        throw new Error('Failed to parse carousel structure');
      }
    } catch (error) {
      console.error('Generation error:', error);
      const message = error.message || 'Unknown error. Check the browser console (F12) for details.';
      setError(message);
    }
    setLoading(false);
    setLoadingStep('');
  };

  // Render slide to canvas
  const renderSlideToCanvas = (slide, index) => {
    const canvas = canvasRef.current;
    if (!canvas || !slide) return;

    const ctx = canvas.getContext('2d');
    const style = stylePresets[stylePreset];
    const dims = PLATFORM_DIMS[platform] || PLATFORM_DIMS.instagram;
    const width = dims.width;
    const height = dims.height;
    canvas.width = width;
    canvas.height = height;

    // Background
    ctx.fillStyle = style.colors.bg;
    ctx.fillRect(0, 0, width, height);

    // Accent gradient overlay
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, style.colors.accent + '20');
    gradient.addColorStop(1, style.colors.accent + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Load and draw fonts
    ctx.fillStyle = style.colors.text;
    ctx.textAlign = 'left';

    // Slide number indicator
    if (slide.type === 'content' && slide.number) {
      ctx.font = `bold 48px ${style.fonts.title}`;
      ctx.fillStyle = style.colors.accent;
      ctx.fillText(`${slide.number}`, 80, 120);
    }

    // Title
    ctx.font = `bold ${slide.type === 'hook' ? '72px' : '56px'} ${style.fonts.title}`;
    ctx.fillStyle = style.colors.text;
    const titleLines = wrapText(ctx, slide.title || '', width - 160);
    let yPos = slide.type === 'hook' ? height / 2 - 100 : 220;
    titleLines.forEach(line => {
      ctx.fillText(line, 80, yPos);
      yPos += slide.type === 'hook' ? 85 : 68;
    });

    // Subtitle or body
    if (slide.subtitle || slide.body) {
      ctx.font = `400 ${slide.type === 'hook' ? '32px' : '28px'} ${style.fonts.body}`;
      ctx.fillStyle = style.colors.text + 'CC';
      const bodyLines = wrapText(ctx, slide.subtitle || slide.body, width - 160);
      yPos += 40;
      bodyLines.forEach(line => {
        ctx.fillText(line, 80, yPos);
        yPos += slide.type === 'hook' ? 42 : 38;
      });
    }

    // Accent bar
    ctx.fillStyle = style.colors.accent;
    ctx.fillRect(80, height - 100, 120, 8);

    // Page indicator
    ctx.font = `600 24px ${style.fonts.body}`;
    ctx.fillStyle = style.colors.text + '80';
    ctx.fillText(`${index + 1} / ${slides.length}`, 80, height - 50);

    // Brand/logo area
    ctx.font = `700 28px ${style.fonts.title}`;
    ctx.fillStyle = style.colors.accent;
    ctx.fillText((brandName || 'BRAND').toUpperCase().slice(0, 20), width - 280, height - 50);
  };

  const wrapText = (ctx, text, maxWidth) => {
    if (!text) return [];
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    words.forEach(word => {
      const testLine = currentLine + word + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && currentLine !== '') {
        lines.push(currentLine.trim());
        currentLine = word + ' ';
      } else {
        currentLine = testLine;
      }
    });
    lines.push(currentLine.trim());
    return lines;
  };

  // Download current slide as PNG
  const downloadSlide = (index = currentSlideIndex) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement('a');
    link.download = `carousel-slide-${index + 1}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Download all slides
  const downloadAllSlides = async () => {
    for (let i = 0; i < slides.length; i++) {
      setCurrentSlideIndex(i);
      await new Promise(resolve => setTimeout(resolve, 150));
      downloadSlide(i);
    }
  };

  const updateSlide = (index, field, value) => {
    setSlides(prev => prev.map((s, i) => i === index ? { ...s, [field]: value } : s));
  };

  const handleRetry = () => {
    setError(null);
    generateCarousel();
  };

  const handleSaveDraftOnError = () => {
    saveDraft(DRAFT_KEY, { input, inputType, slides: [], platform, stylePreset });
    setError(null);
  };

  // Handle file upload
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target.result;
      setInput(text);
      setInputType('file');
    };
    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file && /\.(txt|md)$/i.test(file.name)) {
      const reader = new FileReader();
      reader.onload = (ev) => { setInput(ev.target.result); setInputType('file'); };
      reader.readAsText(file);
    }
  };

  const handleDragOver = (e) => e.preventDefault();

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (slides.length === 0) return;
      if (e.key === 'ArrowLeft') {
        setCurrentSlideIndex(i => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        setCurrentSlideIndex(i => Math.min(slides.length - 1, i + 1));
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [slides.length]);

  // Re-render canvas when slide or style changes
  useEffect(() => {
    if (slides.length > 0 && currentSlideIndex < slides.length) {
      document.fonts.ready.then(() => {
        renderSlideToCanvas(slides[currentSlideIndex], currentSlideIndex);
      });
    }
  }, [currentSlideIndex, slides, stylePreset, platform, brandName]);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f0f0f 0%, #1a1a2e 100%)',
      color: '#fff',
      fontFamily: "'Inter', sans-serif",
      position: 'relative'
    }}>
      {/* Loading overlay */}
      {loading && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          gap: '20px'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid rgba(255,107,53,0.3)',
            borderTopColor: '#FF6B35',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <p style={{ fontSize: '18px', fontWeight: 600 }}>{loadingStep || 'Generating carousel...'}</p>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.6)' }}>This usually takes 5–15 seconds</p>
        </div>
      )}
      {/* Header */}
      <header style={{
        padding: '40px 60px',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        background: 'rgba(0,0,0,0.3)',
        backdropFilter: 'blur(20px)'
      }}>
        <div style={{
          maxWidth: '1400px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h1 style={{
              fontSize: '42px',
              fontWeight: '800',
              margin: 0,
              background: 'linear-gradient(135deg, #fff 0%, #a8a8a8 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em'
            }}>
              Carousel Generator
            </h1>
            <p style={{
              margin: '8px 0 0 0',
              color: 'rgba(255,255,255,0.6)',
              fontSize: '16px'
            }}>
              Transform long-form content into engaging social carousels
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span style={{ 
              fontSize: '14px', 
              color: 'rgba(255,255,255,0.5)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              Powered by Claude
            </span>
            <Sparkles size={20} style={{ color: '#FFD93D' }} />
          </div>
        </div>
      </header>

      <main style={{
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '60px 60px 100px'
      }}>
        {/* Input Section */}
        {slides.length === 0 && (
          <div style={{
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '24px',
            padding: '48px',
            border: '1px solid rgba(255,255,255,0.1)',
            backdropFilter: 'blur(10px)'
          }}>
            {/* Platform, Style, Tone */}
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: '1fr 1fr 1fr', 
              gap: '24px',
              marginBottom: '32px'
            }}>
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '600',
                  marginBottom: '12px',
                  color: 'rgba(255,255,255,0.8)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  Platform
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {['instagram', 'tiktok', 'youtube', 'linkedin', 'pinterest'].map(p => (
                    <button
                      key={p}
                      onClick={() => setPlatform(p)}
                      style={{
                        flex: 1,
                        padding: '16px',
                        background: platform === p 
                          ? 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)'
                          : 'rgba(255,255,255,0.05)',
                        border: platform === p ? 'none' : '1px solid rgba(255,255,255,0.2)',
                        borderRadius: '12px',
                        color: '#fff',
                        fontSize: '15px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.3s ease',
                        transform: platform === p ? 'scale(1.02)' : 'scale(1)'
                      }}
                    >
                      {platformNames[p]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '600',
                  marginBottom: '12px',
                  color: 'rgba(255,255,255,0.8)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  Visual Style
                </label>
                <select
                  value={stylePreset}
                  onChange={(e) => setStylePreset(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '16px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '15px',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  {Object.entries(stylePresets).map(([key, preset]) => (
                    <option key={key} value={key} style={{ background: '#1a1a2e' }}>
                      {preset.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '600',
                  marginBottom: '12px',
                  color: 'rgba(255,255,255,0.8)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  Tone
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '16px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '15px',
                    cursor: 'pointer'
                  }}
                >
                  {TONE_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value} style={{ background: '#1a1a2e' }}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Input Type Tabs */}
            <div style={{
              display: 'flex',
              gap: '12px',
              marginBottom: '24px',
              borderBottom: '1px solid rgba(255,255,255,0.1)',
              paddingBottom: '16px'
            }}>
              {[
                { type: 'text', icon: FileText, label: 'Paste Text' },
                { type: 'file', icon: ImagePlus, label: 'Upload File' }
              ].map(({ type, icon: Icon, label }) => (
                <button
                  key={type}
                  onClick={() => {
                    setInputType(type);
                    if (type === 'file') fileInputRef.current?.click();
                  }}
                  style={{
                    padding: '12px 24px',
                    background: inputType === type 
                      ? 'rgba(255,255,255,0.15)' 
                      : 'transparent',
                    border: 'none',
                    borderRadius: '8px',
                    color: inputType === type ? '#fff' : 'rgba(255,255,255,0.6)',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <Icon size={16} />
                  {label}
                </button>
              ))}
            </div>

            {/* Input Area */}
            <div style={{
              marginBottom: '16px',
              padding: '12px 16px',
              background: 'rgba(255,107,53,0.1)',
              borderRadius: '12px',
              border: '1px solid rgba(255,107,53,0.25)',
              color: 'rgba(255,255,255,0.9)',
              fontSize: '14px'
            }}>
              <strong>Paste text only—no links.</strong> For videos (YouTube, TikTok, Reels), copy the transcript first, then paste it here.
            </div>
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              style={{ marginBottom: '8px' }}
            >
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={MAX_INPUT_CHARS}
                placeholder={
                  inputType === 'file'
                    ? 'Or drag & drop a .txt or .md file here...'
                    : 'Paste your content here. For videos: copy the transcript first (e.g. YouTube → ⋮ → Show transcript → Copy), then paste. Also works for articles and blog posts.'
                }
                style={{
                  width: '100%',
                  minHeight: '300px',
                  padding: '24px',
                  background: 'rgba(0,0,0,0.3)',
                  border: '2px dashed rgba(255,255,255,0.15)',
                  borderRadius: '16px',
                  color: '#fff',
                  fontSize: '16px',
                  lineHeight: '1.6',
                  fontFamily: "'Inter', sans-serif",
                  resize: 'vertical',
                  marginBottom: '8px'
                }}
              />
              <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', margin: '0 0 16px 0' }}>
                {INPUT_HINTS[inputType] || INPUT_HINTS.text} {input.length > 0 && `(${input.length.toLocaleString()}/${MAX_INPUT_CHARS.toLocaleString()} chars)`}
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.doc,.docx"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />

            {error && (
              <div style={{
                marginBottom: '16px',
                padding: '14px',
                background: 'rgba(239,68,68,0.2)',
                borderRadius: '12px',
                border: '1px solid rgba(239,68,68,0.4)',
                color: '#FCA5A5',
                fontSize: '14px'
              }}>
                <div style={{ marginBottom: '12px' }}>{error}</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {input.trim() && (
                    <>
                      <button onClick={handleRetry} style={{
                        background: 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)',
                        border: 'none',
                        color: '#fff',
                        padding: '6px 14px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <RotateCcw size={14} /> Retry
                      </button>
                      <button onClick={handleSaveDraftOnError} style={{
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.3)',
                        color: '#fff',
                        padding: '6px 14px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <Save size={14} /> Save Draft
                      </button>
                    </>
                  )}
                  <button onClick={() => setError(null)} style={{
                    background: 'transparent',
                    border: '1px solid rgba(255,255,255,0.3)',
                    color: '#fff',
                    padding: '6px 14px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '13px'
                  }}>
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {!API_KEY && (
              <div style={{
                marginBottom: '16px',
                padding: '14px',
                background: 'rgba(255,107,53,0.15)',
                borderRadius: '12px',
                border: '1px solid rgba(255,107,53,0.3)',
                color: '#FF6B35',
                fontSize: '14px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap'
              }}>
                <span>No API key? Try the demo to explore the app.</span>
                <button onClick={loadDemo} style={{
                  background: 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)',
                  border: 'none',
                  color: '#fff',
                  padding: '10px 20px',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '14px'
                }}>
                  Try Demo
                </button>
              </div>
            )}

            {/* Generate Button */}
            <button
              onClick={(e) => { e.preventDefault(); generateCarousel(); }}
              disabled={!input.trim() || loading}
              type="button"
              style={{
                width: '100%',
                padding: '20px',
                background: loading 
                  ? 'rgba(255,255,255,0.1)'
                  : 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)',
                border: 'none',
                borderRadius: '16px',
                color: '#fff',
                fontSize: '18px',
                fontWeight: '700',
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                transition: 'all 0.3s ease',
                opacity: !input.trim() || loading ? 0.5 : 1,
                transform: loading ? 'scale(0.98)' : 'scale(1)'
              }}
            >
              <Wand2 size={20} />
              {loading ? 'Generating Carousel...' : 'Generate Carousel'}
            </button>
          </div>
        )}

        {/* Preview Section */}
        {slides.length > 0 && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 400px',
            gap: '40px'
          }}>
            {/* Canvas Preview */}
            <div>
              <div style={{
                background: 'rgba(255,255,255,0.05)',
                borderRadius: '24px',
                padding: '32px',
                border: '1px solid rgba(255,255,255,0.1)'
              }}>
                <canvas
                  ref={canvasRef}
                  style={{
                    width: '100%',
                    height: 'auto',
                    borderRadius: '16px',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.5)'
                  }}
                />
              </div>

              <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', marginTop: '12px', textAlign: 'center' }}>
                Use ← → arrow keys to navigate
              </p>
              {/* Slide Navigation */}
              <div style={{
                marginTop: '12px',
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                justifyContent: 'center',
                flexWrap: 'wrap'
              }}>
                <button
                  onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
                  disabled={currentSlideIndex === 0}
                  style={{
                    padding: '12px 24px',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    color: '#fff',
                    cursor: currentSlideIndex === 0 ? 'not-allowed' : 'pointer',
                    opacity: currentSlideIndex === 0 ? 0.5 : 1
                  }}
                >
                  Previous
                </button>

                <div style={{
                  display: 'flex',
                  gap: '8px',
                  padding: '0 16px',
                  maxWidth: '100%',
                  overflowX: 'auto',
                  flexWrap: 'wrap',
                  justifyContent: 'center'
                }}>
                  {slides.map((slide, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentSlideIndex(idx)}
                      title={slide.title || `Slide ${idx + 1}`}
                      style={{
                        minWidth: '48px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        background: idx === currentSlideIndex 
                          ? 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)' 
                          : 'rgba(255,255,255,0.1)',
                        border: idx === currentSlideIndex ? 'none' : '1px solid rgba(255,255,255,0.2)',
                        color: '#fff',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        maxWidth: '120px'
                      }}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => setCurrentSlideIndex(Math.min(slides.length - 1, currentSlideIndex + 1))}
                  disabled={currentSlideIndex === slides.length - 1}
                  style={{
                    padding: '12px 24px',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    color: '#fff',
                    cursor: currentSlideIndex === slides.length - 1 ? 'not-allowed' : 'pointer',
                    opacity: currentSlideIndex === slides.length - 1 ? 0.5 : 1
                  }}
                >
                  Next
                </button>
              </div>
            </div>

            {/* Slide Content & Controls */}
            <div>
              {/* Current Slide Info - Editable */}
              <div style={{
                background: 'rgba(255,255,255,0.05)',
                borderRadius: '20px',
                padding: '24px',
                border: '1px solid rgba(255,255,255,0.1)',
                marginBottom: '24px'
              }}>
                <h3 style={{
                  fontSize: '20px',
                  fontWeight: '700',
                  marginBottom: '16px',
                  color: '#FFD93D'
                }}>
                  Slide {currentSlideIndex + 1} of {slides.length}
                  {slides[currentSlideIndex]?.type && (
                    <span style={{ fontSize: '12px', fontWeight: 500, color: 'rgba(255,255,255,0.5)', marginLeft: '8px' }}>
                      ({slides[currentSlideIndex].type})
                    </span>
                  )}
                </h3>
                <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.9)', lineHeight: '1.6' }}>
                  <div style={{ marginBottom: '12px' }}>
                    <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', marginBottom: '4px', fontSize: '12px' }}>Title</label>
                    <input
                      value={slides[currentSlideIndex]?.title || ''}
                      onChange={(e) => updateSlide(currentSlideIndex, 'title', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        background: 'rgba(0,0,0,0.3)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: '8px',
                        color: '#fff',
                        fontSize: '14px'
                      }}
                    />
                  </div>
                  {(slides[currentSlideIndex]?.subtitle !== undefined || slides[currentSlideIndex]?.body !== undefined) && (
                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', marginBottom: '4px', fontSize: '12px' }}>
                        {slides[currentSlideIndex]?.type === 'hook' ? 'Subtitle' : 'Body'}
                      </label>
                      <textarea
                        value={slides[currentSlideIndex]?.subtitle || slides[currentSlideIndex]?.body || ''}
                        onChange={(e) => {
                          const field = slides[currentSlideIndex]?.type === 'hook' ? 'subtitle' : 'body';
                          updateSlide(currentSlideIndex, field, e.target.value);
                        }}
                        rows={3}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid rgba(255,255,255,0.2)',
                          borderRadius: '8px',
                          color: '#fff',
                          fontSize: '14px',
                          resize: 'vertical'
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Brand Name */}
              <div style={{
                background: 'rgba(255,255,255,0.05)',
                borderRadius: '20px',
                padding: '20px',
                border: '1px solid rgba(255,255,255,0.1)',
                marginBottom: '24px'
              }}>
                <label style={{ display: 'block', fontSize: '12px', color: 'rgba(255,255,255,0.6)', marginBottom: '8px' }}>Brand name (on slides)</label>
                <input
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="FOUNTAIN"
                  maxLength={20}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '14px'
                  }}
                />
              </div>

              {/* Download Controls */}
              <div style={{
                background: 'rgba(255,255,255,0.05)',
                borderRadius: '20px',
                padding: '24px',
                border: '1px solid rgba(255,255,255,0.1)',
                marginBottom: '24px'
              }}>
                <h4 style={{
                  fontSize: '16px',
                  fontWeight: '600',
                  marginBottom: '16px',
                  color: 'rgba(255,255,255,0.9)'
                }}>
                  Export Options
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <button
                    onClick={() => exportAsText(slides)}
                    style={{
                      padding: '14px',
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    <FileText size={18} />
                    Export Slide Text (.txt)
                  </button>
                  <button
                    onClick={() => downloadSlide(currentSlideIndex)}
                    style={{
                      padding: '14px',
                      background: 'linear-gradient(135deg, #FF6B35 0%, #F7931E 100%)',
                      border: 'none',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    <Download size={18} />
                    Download Current Slide
                  </button>
                  <button
                    onClick={downloadAllSlides}
                    style={{
                      padding: '14px',
                      background: 'rgba(255,255,255,0.1)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '12px',
                      color: '#fff',
                      fontSize: '15px',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    <Download size={18} />
                    Download All Slides
                  </button>
                </div>
              </div>

              {/* Style Switcher */}
              <div style={{
                background: 'rgba(255,255,255,0.05)',
                borderRadius: '20px',
                padding: '24px',
                border: '1px solid rgba(255,255,255,0.1)'
              }}>
                <h4 style={{
                  fontSize: '16px',
                  fontWeight: '600',
                  marginBottom: '16px',
                  color: 'rgba(255,255,255,0.9)'
                }}>
                  Change Style
                </h4>
                <select
                  value={stylePreset}
                  onChange={(e) => setStylePreset(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '14px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '15px',
                    cursor: 'pointer'
                  }}
                >
                  {Object.entries(stylePresets).map(([key, preset]) => (
                    <option key={key} value={key} style={{ background: '#1a1a2e' }}>
                      {preset.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Start Over */}
              <button
                onClick={() => {
                  setSlides([]);
                  setInput('');
                  setCurrentSlideIndex(0);
                }}
                style={{
                  width: '100%',
                  marginTop: '24px',
                  padding: '14px',
                  background: 'transparent',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: '12px',
                  color: 'rgba(255,255,255,0.7)',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Start Over
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer style={{
        padding: '40px 60px',
        borderTop: '1px solid rgba(255,255,255,0.1)',
        textAlign: 'center',
        color: 'rgba(255,255,255,0.5)',
        fontSize: '14px'
      }}>
        <p style={{ margin: 0 }}>
          Built for organic content teams · Powered by Claude API
        </p>
      </footer>
    </div>
  );
};

export default CarouselGenerator;
