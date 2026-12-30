// Only the guest app takes payments. The partner and admin apps are built without the payment library.
const takesPayments = (process.env.APP_VARIANT ?? 'guest') === 'guest';

module.exports = {
  dependencies: takesPayments ? {} : { 'react-native-razorpay': { platforms: { android: null, ios: null } } },
};
