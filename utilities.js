// utilities.js
// Helper functions for carousel generator

/**
 * Parse DOCX file to text
 * Requires: npm install mammoth
 */
export const parseDocx = async (file) => {
  try {
    const mammoth = require('mammoth');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  } catch (error) {
    console.error('DOCX parsing error:', error);
    return null;
  }
};

/**
 * Parse PDF file to text
 * Requires: npm install pdf-parse
 */
export const parsePdf = async (file) => {
  try {
    const pdfParse = require('pdf-parse');
    const arrayBuffer = await file.arrayBuffer();
    const data = await pdfParse(Buffer.from(arrayBuffer));
    return data.text;
  } catch (error) {
    console.error('PDF parsing error:', error);
    return null;
  }
};

/**
 * Parse Markdown to plain text (remove formatting)
 */
export const parseMarkdown = (text) => {
  return text
    // Remove headers
    .replace(/#{1,6}\s+/g, '')
    // Remove bold/italic
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    // Remove links but keep text
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
    // Remove images
    .replace(/!\[([^\]]*)\]\([^\)]+\)/g, '')
    // Remove code blocks
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    // Remove horizontal rules
    .replace(/^(-{3,}|\*{3,}|_{3,})$/gm, '')
    // Clean up extra whitespace
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

/**
 * Scrape content from URL using Claude's web_fetch
 */
export const fetchUrlContent = async (url) => {
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        messages: [{
          role: 'user',
          content: `Extract all the main text content from this webpage, removing navigation, ads, and boilerplate. Return only the article/blog content: ${url}`
        }],
        tools: [{
          type: 'web_fetch_20250108',
          name: 'web_fetch'
        }]
      })
    });

    const data = await response.json();
    return data.content
      .filter(item => item.type === 'text')
      .map(item => item.text)
      .join('\n');
  } catch (error) {
    console.error('URL fetch error:', error);
    return null;
  }
};

/**
 * Validate and clean input text
 */
export const cleanInput = (text) => {
  return text
    // Remove excessive whitespace
    .replace(/\s+/g, ' ')
    // Remove special characters that break rendering
    .replace(/[^\w\s\.\,\!\?\-\:\;\(\)\'\"]/g, '')
    .trim();
};

/**
 * Estimate reading time (words per minute)
 */
export const estimateReadingTime = (text) => {
  const words = text.split(/\s+/).length;
  const wpm = 200; // Average reading speed
  return Math.ceil(words / wpm);
};

/**
 * Count slides needed based on content length
 */
export const estimateSlideCount = (text) => {
  const words = text.split(/\s+/).length;
  // Rough estimate: 50-80 words per content slide + hook + CTA
  const contentSlides = Math.ceil(words / 65);
  return Math.min(Math.max(contentSlides + 2, 6), 10);
};

/**
 * Generate filename from title
 */
export const generateFilename = (title, index, format = 'png') => {
  const slug = title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .substring(0, 50);
  
  return `${slug}-slide-${index + 1}.${format}`;
};

/**
 * Convert canvas to blob for ZIP export
 */
export const canvasToBlob = (canvas, quality = 0.95) => {
  return new Promise(resolve => {
    canvas.toBlob(blob => resolve(blob), 'image/png', quality);
  });
};

/**
 * Create ZIP file with all slides
 * Requires: npm install jszip
 */
export const createZipFromSlides = async (canvases, titles) => {
  try {
    const JSZip = require('jszip');
    const zip = new JSZip();
    const folder = zip.folder('carousel-slides');

    for (let i = 0; i < canvases.length; i++) {
      const blob = await canvasToBlob(canvases[i]);
      const filename = generateFilename(titles[i] || `slide-${i + 1}`, i);
      folder.file(filename, blob);
    }

    return await zip.generateAsync({ type: 'blob' });
  } catch (error) {
    console.error('ZIP creation error:', error);
    return null;
  }
};

/**
 * Download blob as file
 */
export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

/**
 * Copy text to clipboard
 */
export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error('Clipboard error:', error);
    return false;
  }
};

/**
 * Format slide content for copying (text version)
 */
export const formatSlideForCopy = (slide, index, total) => {
  const separator = '---';
  let output = `SLIDE ${index + 1}/${total}\n${separator}\n`;
  
  if (slide.title) output += `${slide.title}\n\n`;
  if (slide.subtitle) output += `${slide.subtitle}\n`;
  if (slide.body) output += `${slide.body}\n`;
  
  return output + `\n${separator}\n\n`;
};

/**
 * Export all slides as text document
 */
export const exportAsText = (slides) => {
  const content = slides
    .map((slide, idx) => formatSlideForCopy(slide, idx, slides.length))
    .join('');
  
  const blob = new Blob([content], { type: 'text/plain' });
  downloadBlob(blob, 'carousel-script.txt');
};

/**
 * Validate URL format
 */
export const isValidUrl = (string) => {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
};

/**
 * Get platform dimensions
 */
export const getPlatformDimensions = (platform) => {
  const dimensions = {
    instagram: { width: 1080, height: 1080, aspectRatio: '1:1' },
    tiktok: { width: 1080, height: 1920, aspectRatio: '9:16' },
    linkedin: { width: 1200, height: 627, aspectRatio: '1.91:1' },
    pinterest: { width: 1000, height: 1500, aspectRatio: '2:3' }
  };
  
  return dimensions[platform] || dimensions.instagram;
};

/**
 * Calculate optimal font size based on text length
 */
export const calculateFontSize = (text, baseSize, maxLength) => {
  const length = text.length;
  if (length <= maxLength) return baseSize;
  
  const ratio = maxLength / length;
  return Math.max(baseSize * ratio, baseSize * 0.7);
};

/**
 * Generate color variations from base color
 */
export const generateColorPalette = (baseColor) => {
  // Simple color manipulation (would use color library in production)
  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  };
  
  const rgbToHex = (r, g, b) => {
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  };
  
  const rgb = hexToRgb(baseColor);
  if (!rgb) return { primary: baseColor, light: baseColor, dark: baseColor };
  
  return {
    primary: baseColor,
    light: rgbToHex(
      Math.min(255, rgb.r + 40),
      Math.min(255, rgb.g + 40),
      Math.min(255, rgb.b + 40)
    ),
    dark: rgbToHex(
      Math.max(0, rgb.r - 40),
      Math.max(0, rgb.g - 40),
      Math.max(0, rgb.b - 40)
    )
  };
};

/**
 * Track analytics event (placeholder for integration)
 */
export const trackEvent = (category, action, label) => {
  // Google Analytics integration
  if (window.gtag) {
    window.gtag('event', action, {
      event_category: category,
      event_label: label
    });
  }
  
  // Console log for development
  console.log(`Analytics: ${category} - ${action} - ${label}`);
};

/**
 * Local storage helpers for saving drafts
 */
export const saveDraft = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify({
      data,
      timestamp: Date.now()
    }));
    return true;
  } catch (error) {
    console.error('Save draft error:', error);
    return false;
  }
};

export const loadDraft = (key, maxAge = 24 * 60 * 60 * 1000) => {
  try {
    const item = localStorage.getItem(key);
    if (!item) return null;
    
    const { data, timestamp } = JSON.parse(item);
    
    // Check if draft is too old
    if (Date.now() - timestamp > maxAge) {
      localStorage.removeItem(key);
      return null;
    }
    
    return data;
  } catch (error) {
    console.error('Load draft error:', error);
    return null;
  }
};

export const clearDraft = (key) => {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('Clear draft error:', error);
    return false;
  }
};

/**
 * Retry utility for API calls
 */
export const retryAsync = async (fn, maxRetries = 3, delay = 1000) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
    }
  }
};

export default {
  parseDocx,
  parsePdf,
  parseMarkdown,
  fetchUrlContent,
  cleanInput,
  estimateReadingTime,
  estimateSlideCount,
  generateFilename,
  canvasToBlob,
  createZipFromSlides,
  downloadBlob,
  copyToClipboard,
  formatSlideForCopy,
  exportAsText,
  isValidUrl,
  getPlatformDimensions,
  calculateFontSize,
  generateColorPalette,
  trackEvent,
  saveDraft,
  loadDraft,
  clearDraft,
  retryAsync
};
