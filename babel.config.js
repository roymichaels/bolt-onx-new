module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Enable Expo Router support
      'expo-router/babel',
      // Enable import attributes syntax support
      '@babel/plugin-syntax-import-attributes',
      [
        require.resolve('babel-plugin-module-resolver'),
        {
          root: ['./'],
          alias: {
            '@': './'
          }
        }
      ]
    ]
  };
};