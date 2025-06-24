import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import type { PWAConfig } from '@/types';
import { GenerationService } from '@/services';
import type { PWATemplate } from '@/app/screens/dashboard/pwa-builder/_services/TemplateService';

interface PWAPreviewProps {
  config: PWAConfig;
  template: PWATemplate;
}

export default function PWAPreview({ config, template }: PWAPreviewProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const zipPath = await GenerationService.generate(template, config);
        const preview = await GenerationService.getPreviewUrl(zipPath);
        if (isMounted) {
          setUrl(preview);
        }
      } catch (err) {
        console.error('PWAPreview: failed to load preview', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    load();
    return () => {
      isMounted = false;
    };
  }, [config, template]);

  if (!url || loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <WebView source={{ uri: url }} style={styles.webview} />;
}

const styles = StyleSheet.create({
  webview: { flex: 1 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
