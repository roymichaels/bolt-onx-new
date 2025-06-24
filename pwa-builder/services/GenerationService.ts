import { PWAConfig } from '@/types/pwa';
import { PWATemplate } from './TemplateService';

function render(content: string, data: Record<string, string>): string {
  return content.replace(/{{\s*(\w+)\s*}}/g, (_, key) => data[key] || '');
}

export interface GeneratedPWA {
  html: string;
  css: string;
  js: string;
  manifest: Record<string, any>;
}

export class GenerationService {
  static generate(template: PWATemplate, config: PWAConfig): GeneratedPWA {
    const data: Record<string, string> = {
      name: config.name,
      shortName: config.shortName,
      description: config.description,
      themeColor: config.themeColor,
      backgroundColor: config.backgroundColor,
      icon: config.icon || '',
      screenshot: config.screenshot || '',
    };

    const html = render(template.html, data);
    const css = render(template.css, data);
    const js = template.js ? render(template.js, data) : '';

    const manifest: Record<string, any> = {
      name: config.name,
      short_name: config.shortName,
      description: config.description,
      display: 'standalone',
      theme_color: config.themeColor,
      background_color: config.backgroundColor,
    };

    if (config.icon) {
      manifest.icons = [
        { src: config.icon, sizes: '192x192', type: 'image/png' },
        { src: config.icon, sizes: '512x512', type: 'image/png' },
      ];
    }

    if (config.screenshot) {
      manifest.screenshots = [
        { src: config.screenshot, sizes: '540x720', type: 'image/png' },
      ];
    }

    return { html, css, js, manifest };
  }
}
