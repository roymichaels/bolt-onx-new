import { Platform } from 'react-native';

/**
 * Patch react-native-svg on web when hasTouchableProperty is missing.
 */
export function patchReactNativeSvg(): void {
  if (Platform.OS !== 'web') {
    return;
  }

  const ensure = (utils: any) => {
    if (utils && typeof utils.hasTouchableProperty !== 'function') {
      utils.hasTouchableProperty = (props: any) =>
        props.onPress ||
        props.onPressIn ||
        props.onPressOut ||
        props.onLongPress;
    }
  };

  try {
    // CommonJS build

    const cjs = require('react-native-svg/lib/commonjs/web/utils');
    ensure(cjs);
  } catch {
    try {
      // Module build

      const esm = require('react-native-svg/lib/module/web/utils');
      ensure(esm);
    } catch {
      // ignore if module not found
    }
  }
}
