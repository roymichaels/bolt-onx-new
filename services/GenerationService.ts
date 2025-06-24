import * as FileSystem from 'expo-file-system';
import JSZip from 'jszip';
import { loggingService } from '@/services/logging';
import {
  TemplateService,
  type PWATemplate,
} from '@/app/screens/dashboard/pwa-builder/services/TemplateService';
import type { PWAConfig } from '@/types';

export class GenerationService {
  private static applyPlaceholders(content: string, config: PWAConfig): string {
    return content
      .replace(/{{name}}/g, config.name)
      .replace(/{{shortName}}/g, config.shortName)
      .replace(/{{description}}/g, config.description)
      .replace(/{{themeColor}}/g, config.themeColor)
      .replace(/{{backgroundColor}}/g, config.backgroundColor)
      .replace(/{{icon}}/g, config.icon || '')
      .replace(/{{screenshot}}/g, config.screenshot || '');
  }

  static async generate(
    template: PWATemplate,
    config: PWAConfig,
  ): Promise<string> {
    try {
      const zipPath = await TemplateService.downloadTemplate(template);
      const zipData = await FileSystem.readAsStringAsync(zipPath, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const zip = await JSZip.loadAsync(zipData, { base64: true });

      const manifest: Record<string, any> = {
        name: config.name,
        short_name: config.shortName,
        description: config.description,
        display: 'standalone',
        start_url: '.',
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
        manifest.screenshots = [{ src: config.screenshot, type: 'image/png' }];
      }
      zip.file('manifest.json', JSON.stringify(manifest, null, 2));

      const tasks: Promise<void>[] = [];
      zip.forEach((relative, file) => {
        if (!file.dir) {
          tasks.push(
            file.async('string').then((str) => {
              zip.file(
                relative,
                GenerationService.applyPlaceholders(str, config),
              );
            }),
          );
        }
      });
      await Promise.all(tasks);

      const output = await zip.generateAsync({ type: 'base64' });
      const outDir = FileSystem.cacheDirectory + 'pwa_build';
      await FileSystem.makeDirectoryAsync(outDir, { intermediates: true });
      const outPath = `${outDir}/${template.id}_${Date.now()}.zip`;
      await FileSystem.writeAsStringAsync(outPath, output, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return outPath;
    } catch (err) {
      loggingService.error('GenerationService: failed to generate PWA', err);
      throw err;
    }
  }

  static async getPreviewUrl(zipPath: string): Promise<string> {
    try {
      const previewDir = `${FileSystem.cacheDirectory}pwa_preview_${Date.now()}`;
      await FileSystem.makeDirectoryAsync(previewDir, { intermediates: true });
      const base64 = await FileSystem.readAsStringAsync(zipPath, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const zip = await JSZip.loadAsync(base64, { base64: true });
      const tasks: Promise<void>[] = [];
      zip.forEach((relative, file) => {
        if (!file.dir) {
          tasks.push(
            file.async('base64').then((content) =>
              FileSystem.writeAsStringAsync(
                `${previewDir}/${relative}`,
                content,
                {
                  encoding: FileSystem.EncodingType.Base64,
                },
              ),
            ),
          );
        }
      });
      await Promise.all(tasks);
      const htmlPath = `${previewDir}/index.html`;
      if (FileSystem.getContentUriAsync) {
        return await FileSystem.getContentUriAsync(htmlPath);
      }
      return htmlPath;
    } catch (err) {
      loggingService.error(
        'GenerationService: failed to create preview URL',
        err,
      );
      throw err;
    }
  }
}
