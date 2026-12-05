// Worklets' mock, as its "Testing with Jest" guide recommends.
jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
// Reanimated's Jest matchers, such as toHaveAnimatedStyle, as its "Testing with Jest" guide documents.
require('react-native-reanimated').setUpTests();
