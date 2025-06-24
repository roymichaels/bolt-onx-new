import { TemplateService } from '../../pwa-builder/services/TemplateService';
import { GenerationService } from '../../pwa-builder/services/GenerationService';
import { __resetStore, gun } from '../test-utils/mockGun';
import { TenantService } from '../tenant/TenantService';

jest.mock('../gun', () => require('../test-utils/mockGun'));

beforeEach(() => {
  __resetStore();
  TenantService.setCurrentTenantId('demo');
});

describe('TemplateService', () => {
  it('retrieves templates from Gun', async () => {
    gun
      .get('tenant:demo:pwa:templates')
      .get('t1')
      .put({ name: 'Default', html: '<div>{{name}}</div>', css: '', js: '' });

    const templates = await TemplateService.getTemplates();
    expect(templates.length).toBe(1);
    expect(templates[0].id).toBe('t1');
  });
});

describe('GenerationService', () => {
  it('renders template with config', () => {
    const template = {
      id: 't1',
      name: 'Default',
      html: '<h1>{{name}}</h1>',
      css: 'body{color:{{themeColor}}}',
      js: 'console.log("{{shortName}}")',
    };
    const output = GenerationService.generate(template, {
      name: 'MyApp',
      shortName: 'MY',
      description: 'App',
      themeColor: '#fff',
      backgroundColor: '#000',
      icon: 'icon.png',
    });
    expect(output.html).toBe('<h1>MyApp</h1>');
    expect(output.css).toBe('body{color:#fff}');
    expect(output.js).toContain('MY');
    expect(output.manifest.name).toBe('MyApp');
  });
});
