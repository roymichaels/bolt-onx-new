import React, { useEffect, useState } from 'react';
import { SafeAreaView, ScrollView } from 'react-native';
import PWAConfigForm from '@/components/pwa-builder/core/organisms/PWAConfigForm';
import { usePWABuilder } from '@/hooks/pwa-builder';
import {
  TemplateService,
  type PWATemplate,
} from '@/services/pwa-builder/TemplateService';
import PWAPreview from '@/components/organisms/PWAPreview/PWAPreview';

export function PWABuilderScreen() {
  const { config } = usePWABuilder();
  const [template, setTemplate] = useState<PWATemplate | null>(null);

  useEffect(() => {
    TemplateService.getTemplates().then((templates) => {
      if (templates.length) setTemplate(templates[0]);
    });
  }, []);

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <PWAConfigForm />
        {template && <PWAPreview template={template} config={config} />}
      </ScrollView>
    </SafeAreaView>
  );
}

export default PWABuilderScreen;
export { default as PWAManagementScreen } from './PWAManagementScreen';
