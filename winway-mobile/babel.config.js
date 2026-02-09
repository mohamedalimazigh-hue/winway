module.exports = function (api) {
  api.cache(true);
  const useReanimated = process.env.USE_REANIMATED === '1';
  const alias = {
    '@app': './src/app',
    '@features': './src/features',
    '@services': './src/services',
    '@components': './src/components',
    '@games': './src/games',
    '@assets': './src/assets',
  };
  if (!useReanimated) {
    alias['react-native-reanimated'] = './src/shims/reanimated';
  }
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias,
          extensions: ['.ts', '.tsx', '.js', '.json'],
        },
      ],
      ...(useReanimated ? ['react-native-worklets/plugin', 'react-native-reanimated/plugin'] : []),
    ],
  };
};
