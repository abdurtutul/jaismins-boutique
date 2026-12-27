'use strict';
// ======================================================================
// Translations (English / বাংলা)
// ======================================================================
const T = {
  en: {
    nav_home: 'Home', nav_shop: 'Shop', track: 'Track order', search: 'Search products…', account: 'My account',
    login: 'Log in', register: 'Create account', logout: 'Log out', cart: 'Cart', all: 'All', allProducts: 'All products',
    shopNow: 'Shop now', viewAll: 'View all', heroTitle: 'Welcome to {shop}',
    shopByCategory: 'Shop by category', featured: 'Featured picks', newArrivals: 'New arrivals', productsCount: '{n} products',
    perkDelivery: 'Home delivery', perkCod: 'Cash on delivery', perkCodSub: 'Pay when you receive it',
    perkBkash: 'bKash payment', perkBkashSub: 'Quick and easy', perkTrack: 'Order tracking', perkTrackSub: 'Check your order status anytime',
    howTitle: 'How to order', how1: 'Choose your products', how1s: 'Browse and add to cart', how2: 'Order & pay', how2s: 'bKash or cash on delivery',
    how3: 'Get it at home', how3s: 'We deliver to your door',
    joinTitle: 'Create a free account', joinSub: 'Save your address for faster checkout and see all your orders in one place.',
    helpTitle: 'Need help ordering?', helpSub: 'Call or message us — we are happy to help.',
    sortBy: 'Sort', sort_default: 'Recommended', sort_new: 'Newest', sort_price_asc: 'Price: low to high', sort_price_desc: 'Price: high to low',
    sort_popular: 'Best selling', sort_rating: 'Top rated',
    showing: '{n} products', quickAdd: 'Add', related: 'You may also like', deliveryInfo: 'Delivery', payInfo: 'Payment',
    resultsFor: 'Results for', noProducts: 'No products found.', outOfStock: 'Out of stock', inStock: 'In stock', onlyLeft: 'Only {n} left',
    addToCart: 'Add to cart', buyNow: 'Buy now', added: 'Added to cart ✓', qty: 'Quantity', back: '← Back',
    yourCart: 'Your cart', cartEmpty: 'Your cart is empty.', continueShopping: 'Continue shopping', viewCart: 'View cart',
    subtotal: 'Subtotal', delivery: 'Delivery', total: 'Total', checkout: 'Checkout', remove: 'Remove',
    name: 'Full name', phone: 'Mobile number', address: 'Full address', addressHint: 'House, road, area, district',
    deliveryArea: 'Delivery area', note: 'Note (optional)', noteHint: 'Colour, delivery time…',
    payment: 'Payment method', cod: 'Cash on delivery', codDesc: 'Pay in cash when you receive the product',
    bkash: 'bKash', bkashDesc: 'Pay now with bKash', placeOrder: 'Place order', placing: 'Placing order…', orderSummary: 'Order summary',
    bkashStep1: 'Open your bKash app and tap <b>{type}</b>', sendMoney: 'Send Money', paymentType: 'Payment',
    bkashStep2: 'Enter this number:', bkashStep3: 'Amount: <b>{amt}</b>', bkashStep4: 'After paying, type the <b>Transaction ID (TrxID)</b> from the bKash SMS below',
    trxId: 'Transaction ID (TrxID)', trxHint: 'e.g. 9K4D7XQ2LM', senderNo: 'bKash number you paid from', copy: 'Copy', copied: 'Copied!',
    errName: 'Please enter your name', errPhone: 'Enter a valid mobile number (01XXXXXXXXX)', errAddress: 'Please enter your full address',
    errTrx: 'Enter the TrxID from your bKash SMS (8–12 letters/numbers)', errSender: 'Enter the bKash number you paid from', errPay: 'Choose a payment method',
    noPayment: 'Online ordering is not available right now. Please call us.',
    orderPlaced: 'Thank you! Your order is placed 🎉', yourOrderNo: 'Your order number', saveCode: 'Keep this number to track your order.',
    bkashVerify: 'We will check your bKash payment and confirm your order soon.', codConfirm: 'We will call you soon to confirm your order.',
    trackThis: 'Track this order', trackTitle: 'Track your order', orderNo: 'Order number', find: 'Find order',
    status_pending: 'Order received', status_confirmed: 'Confirmed', status_shipped: 'On the way', status_delivered: 'Delivered', status_cancelled: 'Cancelled', status_returned: 'Returned',
    pay_pending: 'Checking your bKash payment', pay_paid: 'Paid', pay_rejected: 'Payment not found — please contact us', pay_unpaid: 'Pay cash on delivery',
    placedOn: 'Placed on', items: 'Items', paymentLbl: 'Payment', contact: 'Contact us', callUs: 'Call us', error: 'Something went wrong. Please try again.',
    unavailableRemoved: 'Some items are no longer available and were removed from your cart.', maxStock: 'Only {n} available',
    langBtn: 'EN', langTitle: 'Switch to English', off: 'OFF',
    loginTitle: 'Welcome back', loginSub: 'Log in with your mobile number', password: 'Password', confirmPassword: 'Confirm password',
    noAccount: 'New here?', haveAccount: 'Already have an account?', registerTitle: 'Create your account', registerSub: 'It takes less than a minute',
    email: 'Email (optional)', errPassword: 'Password must be at least 6 characters', errMatch: 'Passwords do not match',
    forgot: 'Forgot your password? Call us and we will reset it for you.', hi: 'Hi, {name}', memberSince: 'Member since {d}',
    myOrders: 'My orders', profile: 'Profile', changePassword: 'Change password', currentPassword: 'Current password', newPassword: 'New password',
    save: 'Save', saved: 'Saved ✓', noOrders: 'You have no orders yet.', orderAgain: 'Order again', addedAgain: 'Items added to your cart',
    loginFaster: 'Have an account? <a href="#/login" data-next="#/checkout">Log in</a> for faster checkout', loggedInAs: 'Ordering as <b>{name}</b>',
    welcomeNew: 'Welcome, {name}! 🎉', loggedOut: 'You are logged out', rights: 'All rights reserved', help: 'Help', followUs: 'Follow us',
    viewMyOrders: 'View my orders', savedAddress: 'Saved delivery address', home: 'Home',
    wishlist: 'Wishlist', wishEmpty: 'Nothing saved yet. Tap ♡ on a product to save it for later.', wishAdded: 'Saved to your wishlist ♥', wishRemoved: 'Removed from wishlist',
    size: 'Size', chooseOption: 'Choose a size', errOption: 'Please choose a size first',
    reviews: 'Reviews', noReviews: 'No reviews yet.', writeReview: 'Write a review', yourRating: 'Your rating', reviewComment: 'What did you like? (optional)',
    submitReview: 'Submit review', reviewThanks: 'Thank you! Your review will appear after we check it.', reviewPending: 'Your review is waiting for approval.',
    reviewsCount: '{n} reviews', reviewOnly: 'Only customers who received this product can review it.', recentlyViewed: 'Recently viewed',
    testimonials: 'What our customers say', statProducts: 'Products', statCats: 'Categories', close: 'Close',
    share: 'Share', linkCopied: 'Link copied',
    coupon: 'Coupon code', apply: 'Apply', couponApplied: 'Coupon {code} applied 🎉', discount: 'Discount', haveCoupon: 'Have a coupon code?',
    freeDelivery: 'Free', freeLeft: 'Add {amt} more for <b>free delivery</b>', freeGot: '🎉 You get <b>free delivery</b>!', perkFree: 'Free delivery over {amt}',
    courier: 'Courier', trackingNo: 'Tracking number', onSale: 'On sale', chatWhatsApp: 'Chat on WhatsApp', history: 'Order updates',
  },
  bn: {
    nav_home: 'হোম', nav_shop: 'শপ', track: 'অর্ডার ট্র্যাক', search: 'পণ্য খুঁজুন…', account: 'আমার অ্যাকাউন্ট',
    login: 'লগইন', register: 'অ্যাকাউন্ট খুলুন', logout: 'লগআউট', cart: 'কার্ট', all: 'সব', allProducts: 'সব পণ্য',
    shopNow: 'কেনাকাটা করুন', viewAll: 'সব দেখুন', heroTitle: '{shop}-এ স্বাগতম',
    shopByCategory: 'ক্যাটাগরি অনুযায়ী কিনুন', featured: 'বাছাই করা পণ্য', newArrivals: 'নতুন এসেছে', productsCount: '{n}টি পণ্য',
    perkDelivery: 'হোম ডেলিভারি', perkCod: 'ক্যাশ অন ডেলিভারি', perkCodSub: 'পণ্য হাতে পেয়ে টাকা দিন',
    perkBkash: 'বিকাশ পেমেন্ট', perkBkashSub: 'দ্রুত ও সহজ', perkTrack: 'অর্ডার ট্র্যাকিং', perkTrackSub: 'যেকোনো সময় অর্ডারের অবস্থা দেখুন',
    howTitle: 'কীভাবে অর্ডার করবেন', how1: 'পছন্দের পণ্য বাছাই করুন', how1s: 'দেখুন ও কার্টে যোগ করুন', how2: 'অর্ডার ও পেমেন্ট', how2s: 'বিকাশ বা ক্যাশ অন ডেলিভারি',
    how3: 'ঘরে বসে বুঝে নিন', how3s: 'আমরা পৌঁছে দেব আপনার দরজায়',
    joinTitle: 'ফ্রি অ্যাকাউন্ট খুলুন', joinSub: 'ঠিকানা সেভ করে দ্রুত অর্ডার করুন এবং সব অর্ডার এক জায়গায় দেখুন।',
    helpTitle: 'অর্ডার করতে সাহায্য লাগবে?', helpSub: 'কল বা মেসেজ করুন — আমরা সাহায্য করব।',
    sortBy: 'সাজান', sort_default: 'প্রস্তাবিত', sort_new: 'নতুন', sort_price_asc: 'দাম: কম থেকে বেশি', sort_price_desc: 'দাম: বেশি থেকে কম',
    sort_popular: 'বেশি বিক্রিত', sort_rating: 'সেরা রেটিং',
    showing: '{n}টি পণ্য', quickAdd: 'যোগ', related: 'আরও দেখুন', deliveryInfo: 'ডেলিভারি', payInfo: 'পেমেন্ট',
    resultsFor: 'খোঁজার ফলাফল', noProducts: 'কোনো পণ্য পাওয়া যায়নি।', outOfStock: 'স্টক শেষ', inStock: 'স্টকে আছে', onlyLeft: 'মাত্র {n}টি বাকি',
    addToCart: 'কার্টে যোগ করুন', buyNow: 'এখনই কিনুন', added: 'কার্টে যোগ হয়েছে ✓', qty: 'পরিমাণ', back: '← ফিরে যান',
    yourCart: 'আপনার কার্ট', cartEmpty: 'আপনার কার্ট খালি।', continueShopping: 'কেনাকাটা চালিয়ে যান', viewCart: 'কার্ট দেখুন',
    subtotal: 'পণ্যের দাম', delivery: 'ডেলিভারি চার্জ', total: 'সর্বমোট', checkout: 'অর্ডার করুন', remove: 'বাদ দিন',
    name: 'পূর্ণ নাম', phone: 'মোবাইল নম্বর', address: 'সম্পূর্ণ ঠিকানা', addressHint: 'বাসা, রোড, এলাকা, জেলা',
    deliveryArea: 'ডেলিভারি এলাকা', note: 'নোট (ঐচ্ছিক)', noteHint: 'রং, ডেলিভারির সময়…',
    payment: 'পেমেন্ট পদ্ধতি', cod: 'ক্যাশ অন ডেলিভারি', codDesc: 'পণ্য হাতে পেয়ে টাকা দিন',
    bkash: 'বিকাশ', bkashDesc: 'এখনই বিকাশে পেমেন্ট করুন', placeOrder: 'অর্ডার কনফার্ম করুন', placing: 'অর্ডার হচ্ছে…', orderSummary: 'অর্ডারের বিবরণ',
    bkashStep1: 'বিকাশ অ্যাপ খুলে <b>{type}</b> চাপুন', sendMoney: 'সেন্ড মানি', paymentType: 'পেমেন্ট',
    bkashStep2: 'এই নম্বরটি দিন:', bkashStep3: 'টাকার পরিমাণ: <b>{amt}</b>', bkashStep4: 'পেমেন্টের পর বিকাশ SMS থেকে <b>ট্রানজেকশন আইডি (TrxID)</b> নিচে লিখুন',
    trxId: 'ট্রানজেকশন আইডি (TrxID)', trxHint: 'যেমন: 9K4D7XQ2LM', senderNo: 'যে বিকাশ নম্বর থেকে টাকা পাঠিয়েছেন', copy: 'কপি', copied: 'কপি হয়েছে!',
    errName: 'আপনার নাম লিখুন', errPhone: 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)', errAddress: 'সম্পূর্ণ ঠিকানা লিখুন',
    errTrx: 'বিকাশ SMS থেকে TrxID লিখুন (৮–১২ অক্ষর/সংখ্যা)', errSender: 'যে বিকাশ নম্বর থেকে পাঠিয়েছেন সেটি লিখুন', errPay: 'পেমেন্ট পদ্ধতি বেছে নিন',
    noPayment: 'এই মুহূর্তে অনলাইনে অর্ডার নেওয়া যাচ্ছে না। অনুগ্রহ করে ফোন করুন।',
    orderPlaced: 'ধন্যবাদ! আপনার অর্ডার হয়েছে 🎉', yourOrderNo: 'আপনার অর্ডার নম্বর', saveCode: 'অর্ডার ট্র্যাক করতে নম্বরটি সংরক্ষণ করুন।',
    bkashVerify: 'আমরা আপনার বিকাশ পেমেন্ট যাচাই করে শীঘ্রই অর্ডার কনফার্ম করব।', codConfirm: 'অর্ডার কনফার্ম করতে আমরা শীঘ্রই আপনাকে ফোন করব।',
    trackThis: 'অর্ডার ট্র্যাক করুন', trackTitle: 'আপনার অর্ডার ট্র্যাক করুন', orderNo: 'অর্ডার নম্বর', find: 'অর্ডার খুঁজুন',
    status_pending: 'অর্ডার পেয়েছি', status_confirmed: 'কনফার্মড', status_shipped: 'পথে আছে', status_delivered: 'ডেলিভারি হয়েছে', status_cancelled: 'বাতিল', status_returned: 'ফেরত এসেছে',
    pay_pending: 'বিকাশ পেমেন্ট যাচাই হচ্ছে', pay_paid: 'পেমেন্ট হয়েছে', pay_rejected: 'পেমেন্ট পাওয়া যায়নি — যোগাযোগ করুন', pay_unpaid: 'ডেলিভারির সময় ক্যাশ দিন',
    placedOn: 'অর্ডারের তারিখ', items: 'পণ্য', paymentLbl: 'পেমেন্ট', contact: 'যোগাযোগ', callUs: 'কল করুন', error: 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।',
    unavailableRemoved: 'কিছু পণ্য আর পাওয়া যাচ্ছে না, তাই কার্ট থেকে সরানো হয়েছে।', maxStock: 'মাত্র {n}টি আছে',
    langBtn: 'বাং', langTitle: 'বাংলায় দেখুন', off: 'ছাড়',
    loginTitle: 'আবার স্বাগতম', loginSub: 'মোবাইল নম্বর দিয়ে লগইন করুন', password: 'পাসওয়ার্ড', confirmPassword: 'আবার পাসওয়ার্ড',
    noAccount: 'নতুন?', haveAccount: 'আগে থেকেই অ্যাকাউন্ট আছে?', registerTitle: 'অ্যাকাউন্ট খুলুন', registerSub: 'এক মিনিটও লাগবে না',
    email: 'ইমেইল (ঐচ্ছিক)', errPassword: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে', errMatch: 'পাসওয়ার্ড মিলছে না',
    forgot: 'পাসওয়ার্ড ভুলে গেছেন? আমাদের কল করুন, আমরা রিসেট করে দেব।', hi: 'হ্যালো, {name}', memberSince: 'সদস্য: {d}',
    myOrders: 'আমার অর্ডার', profile: 'প্রোফাইল', changePassword: 'পাসওয়ার্ড পরিবর্তন', currentPassword: 'বর্তমান পাসওয়ার্ড', newPassword: 'নতুন পাসওয়ার্ড',
    save: 'সেভ করুন', saved: 'সেভ হয়েছে ✓', noOrders: 'এখনো কোনো অর্ডার নেই।', orderAgain: 'আবার অর্ডার করুন', addedAgain: 'পণ্যগুলো কার্টে যোগ হয়েছে',
    loginFaster: 'অ্যাকাউন্ট আছে? দ্রুত অর্ডারের জন্য <a href="#/login" data-next="#/checkout">লগইন করুন</a>', loggedInAs: '<b>{name}</b> হিসেবে অর্ডার করছেন',
    welcomeNew: 'স্বাগতম, {name}! 🎉', loggedOut: 'লগআউট হয়েছে', rights: 'সর্বস্বত্ব সংরক্ষিত', help: 'সাহায্য', followUs: 'আমাদের ফলো করুন',
    viewMyOrders: 'আমার অর্ডার দেখুন', savedAddress: 'সেভ করা ঠিকানা', home: 'হোম',
    wishlist: 'পছন্দের তালিকা', wishEmpty: 'এখনো কিছু সেভ করেননি। পরে কেনার জন্য পণ্যের ♡ চাপুন।', wishAdded: 'পছন্দের তালিকায় যোগ হয়েছে ♥', wishRemoved: 'তালিকা থেকে সরানো হয়েছে',
    size: 'সাইজ', chooseOption: 'সাইজ বাছাই করুন', errOption: 'আগে সাইজ বাছাই করুন',
    reviews: 'রিভিউ', noReviews: 'এখনো কোনো রিভিউ নেই।', writeReview: 'রিভিউ লিখুন', yourRating: 'আপনার রেটিং', reviewComment: 'কেমন লেগেছে? (ঐচ্ছিক)',
    submitReview: 'রিভিউ জমা দিন', reviewThanks: 'ধন্যবাদ! যাচাইয়ের পর রিভিউটি দেখা যাবে।', reviewPending: 'আপনার রিভিউ অনুমোদনের অপেক্ষায় আছে।',
    reviewsCount: '{n}টি রিভিউ', reviewOnly: 'যারা পণ্যটি হাতে পেয়েছেন শুধু তারাই রিভিউ দিতে পারবেন।', recentlyViewed: 'সম্প্রতি দেখেছেন',
    testimonials: 'ক্রেতারা যা বলছেন', statProducts: 'পণ্য', statCats: 'ক্যাটাগরি', close: 'বন্ধ করুন',
    share: 'শেয়ার', linkCopied: 'লিংক কপি হয়েছে',
    coupon: 'কুপন কোড', apply: 'প্রয়োগ', couponApplied: 'কুপন {code} প্রয়োগ হয়েছে 🎉', discount: 'ছাড়', haveCoupon: 'কুপন কোড আছে?',
    freeDelivery: 'ফ্রি', freeLeft: 'আর {amt} কিনলেই <b>ফ্রি ডেলিভারি</b>', freeGot: '🎉 আপনি <b>ফ্রি ডেলিভারি</b> পাচ্ছেন!', perkFree: '{amt}+ অর্ডারে ফ্রি ডেলিভারি',
    courier: 'কুরিয়ার', trackingNo: 'ট্র্যাকিং নম্বর', onSale: 'ছাড়ে আছে', chatWhatsApp: 'হোয়াটসঅ্যাপে কথা বলুন', history: 'অর্ডারের আপডেট',
  },
};
// The language button shows the OTHER language
T.en.langBtn = 'বাং'; T.en.langTitle = 'বাংলায় দেখুন';
T.bn.langBtn = 'EN'; T.bn.langTitle = 'Switch to English';

// ======================================================================
// State & helpers
// ======================================================================
let lang = localStorage.getItem('lang') || 'bn';
let S = {};        // shop settings
let CATS = [];     // categories
let ME = null;     // logged-in customer (or null)
let shopSort = '';
const shopFilter = { sale: false, instock: false };
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
const t = (k, vars) => {
  let s = T[lang][k] ?? T.en[k] ?? k;
  if (vars) for (const [a, b] of Object.entries(vars)) s = s.replaceAll('{' + a + '}', b);
  return s;
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => Number(n).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-IN');
const money = (n) => '৳' + num(n);
const L = (obj, field) => (lang === 'bn' && obj[field + '_bn'] ? obj[field + '_bn'] : obj[field + '_en']) || '';
const catOf = (id) => CATS.find((c) => c.id === id) || {};
const digits = (s) => String(s || '').replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6)).replace(/[\s\-]/g, '').replace(/^\+?88/, '');
const validPhone = (s) => /^01[3-9]\d{8}$/.test(digits(s));
const fmtDate = (s, withTime) => {
  const d = new Date(String(s).replace(' ', 'T'));
  if (isNaN(d)) return s;
  const loc = lang === 'bn' ? 'bn-BD' : 'en-GB';
  return d.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: withTime ? undefined : 'numeric' }) + (withTime ? ', ' + d.toLocaleTimeString(loc, { hour: 'numeric', minute: '2-digit' }) : '');
};
const optionsOf = (p) => String(p.options || '').split(',').map((x) => x.trim()).filter(Boolean);
const ICON = {
  user: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>',
  grid: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  bag: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
  plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  heart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
  share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>',
  wa: '<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.5-.3z"/></svg>',
};
const starsHtml = (r) => { const n = Math.round(Number(r) || 0); return `<span class="stars" aria-label="${r} / 5">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`; };

async function api(url, opts = {}) {
  const r = await fetch(url, {
    method: opts.method || 'GET',
    headers: opts.body ? { 'Content-Type': 'application/json' } : {},
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || t('error')), { status: r.status });
  return data;
}
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}
const deliveryFor = (area, subtotal) => (S.free_delivery_min > 0 && subtotal >= S.free_delivery_min ? 0 : S['delivery_' + area] || 0);
function freeBar(sub) {
  if (!(S.free_delivery_min > 0)) return '';
  const pct = Math.min(100, Math.round((sub / S.free_delivery_min) * 100));
  return `<div class="free-bar ${pct >= 100 ? 'got' : ''}"><div>${pct >= 100 ? t('freeGot') : t('freeLeft', { amt: money(S.free_delivery_min - sub) })}</div>
    <div class="fb-track"><span style="width:${pct}%"></span></div></div>`;
}

// ======================================================================
// Wishlist + recently viewed (kept in the browser)
// ======================================================================
const store = (key) => ({
  get() { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } },
  set(v) { localStorage.setItem(key, JSON.stringify(v)); },
});
const wish = store('wish');
const recent = store('recent');
const inWish = (id) => wish.get().includes(id);
function toggleWish(id) {
  const w = wish.get();
  const on = !w.includes(id);
  wish.set(on ? [id, ...w].slice(0, 100) : w.filter((x) => x !== id));
  toast(on ? t('wishAdded') : t('wishRemoved'));
  $$(`[data-wish="${id}"]`).forEach((b) => b.classList.toggle('on', on));
  updateCount();
  return on;
}
function rememberViewed(id) { recent.set([id, ...recent.get().filter((x) => x !== id)].slice(0, 12)); }
async function productsByIds(ids) {
  if (!ids.length) return [];
  const list = await api('/api/products?ids=' + ids.join(','));
  return ids.map((id) => list.find((p) => p.id === id)).filter(Boolean);
}

// ======================================================================
// Cart (kept in the browser). A line is { id, qty, opt } — the same product in two sizes = two lines.
// ======================================================================
const keyOf = (x) => x.id + '|' + (x.opt || '');
const cart = {
  get() { try { return JSON.parse(localStorage.getItem('cart')) || []; } catch { return []; } },
  set(c) { localStorage.setItem('cart', JSON.stringify(c)); updateCount(); },
  add(id, qty, max, opt = '') {
    const c = this.get();
    const it = c.find((x) => x.id === id && (x.opt || '') === opt);
    const others = c.filter((x) => x.id === id && x !== it).reduce((a, x) => a + x.qty, 0);
    const cur = it ? it.qty : 0;
    const next = Math.max(0, Math.min(cur + qty, max - others, 99));
    if (next <= cur) return false;
    if (it) it.qty = next; else c.push({ id, qty: next, opt });
    this.set(c);
    return true;
  },
  update(key, qty) { this.set(this.get().map((x) => (keyOf(x) === key ? { ...x, qty } : x)).filter((x) => x.qty > 0)); },
  clear() { this.set([]); },
};
function updateCount() {
  const n = cart.get().reduce((a, b) => a + b.qty, 0);
  for (const el of $$('.js-count')) { el.textContent = num(n); el.hidden = n === 0; }
  const w = wish.get().length;
  for (const el of $$('.js-wcount')) { el.textContent = num(w); el.hidden = w === 0; }
}
async function loadCartProducts() {
  const c = cart.get();
  if (!c.length) return [];
  const products = await api('/api/products?ids=' + [...new Set(c.map((x) => x.id))].join(','));
  const lines = [];
  const used = new Map();
  let removed = false;
  for (const it of c) {
    const p = products.find((x) => x.id === it.id);
    const opts = p ? optionsOf(p) : [];
    const opt = it.opt || '';
    const avail = p ? p.stock - (used.get(p.id) || 0) : 0;
    if (!p || avail <= 0 || (opts.length ? !opts.includes(opt) : opt)) { removed = true; continue; }
    const qty = Math.min(it.qty, avail);
    if (qty < it.qty) removed = true;
    used.set(p.id, (used.get(p.id) || 0) + qty);
    lines.push({ ...p, qty, opt, key: keyOf({ id: p.id, opt }) });
  }
  for (const l of lines) l.max = l.stock - (used.get(l.id) - l.qty);
  if (removed) { cart.set(lines.map((l) => ({ id: l.id, qty: l.qty, opt: l.opt }))); toast(t('unavailableRemoved')); }
  return lines;
}
function addToCart(id, qty, stock, openAfter = true, opt = '') {
  if (!cart.add(id, qty, stock, opt)) { toast(t('maxStock', { n: num(stock) })); return false; }
  const btn = $('#cartBtn');
  btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump');
  if (openAfter) openDrawer(); else toast(t('added'));
  return true;
}
const lineName = (l) => esc(L(l, 'name')) + (l.opt || l.option ? ` <span class="opt-tag">${esc(l.opt || l.option)}</span>` : '');
function bindLines(container, after) {
  $$('[data-key]', container).forEach((row) => {
    const key = row.dataset.key;
    row.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (!act) return;
      const it = cart.get().find((x) => keyOf(x) === key);
      if (!it) return;
      const max = Number(row.dataset.max);
      if (act === 'rm') cart.update(key, 0);
      if (act === 'dec') cart.update(key, it.qty - 1);
      if (act === 'inc') cart.update(key, Math.min(it.qty + 1, max));
      after();
    });
  });
}

// ---------- slide-in cart ----------
const drawer = $('#cartDrawer');
async function renderDrawer() {
  const lines = await loadCartProducts().catch(() => []);
  const sub = lines.reduce((a, l) => a + l.price * l.qty, 0);
  drawer.innerHTML = `
    <div class="dr-head"><h2>${t('yourCart')} <span class="muted">(${num(lines.reduce((a, l) => a + l.qty, 0))})</span></h2><button class="icon-btn" data-close aria-label="Close">✕</button></div>
    ${lines.length ? `${freeBar(sub)}<div class="dr-body">${lines.map((l) => `
      <div class="dr-line" data-key="${esc(l.key)}" data-max="${l.max}">
        <a href="#/p/${l.id}" class="thumb">${img(l)}</a>
        <div class="dr-info"><a href="#/p/${l.id}" class="dr-name">${lineName(l)}</a><div class="price sm">${money(l.price)}</div>
          <div class="dr-row"><div class="stepper sm"><button data-act="dec" aria-label="-">−</button><span>${num(l.qty)}</span><button data-act="inc" aria-label="+" ${l.qty >= l.max ? 'disabled' : ''}>+</button></div>
          <button class="link muted" data-act="rm">${t('remove')}</button></div></div>
      </div>`).join('')}</div>
      <div class="dr-foot"><div class="sum-row total"><span>${t('subtotal')}</span><span>${money(sub)}</span></div>
        <a href="#/checkout" class="btn primary block lg">${t('checkout')} →</a>
        <button class="btn ghost block" data-close>${t('continueShopping')}</button></div>`
    : `<div class="dr-empty"><div class="big-ico">${ICON.bag}</div><p>${t('cartEmpty')}</p><a href="#/shop" class="btn primary">${t('shopNow')}</a></div>`}`;
  bindLines(drawer, () => { renderDrawer(); if (location.hash === '#/cart') cartPage(); });
}
function openDrawer() {
  renderDrawer();
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  $('#scrim').hidden = false;
  document.body.classList.add('lock');
}
function closeDrawer() {
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  $('#scrim').hidden = true;
  document.body.classList.remove('lock');
}
drawer.addEventListener('click', (e) => { if (e.target.closest('[data-close]') || e.target.closest('a[href]')) closeDrawer(); });
$('#scrim').addEventListener('click', closeDrawer);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
$('#cartBtn').addEventListener('click', openDrawer);

// ======================================================================
// Shared pieces
// ======================================================================
function img(p, file) {
  const f = file || p.image;
  return f
    ? `<img src="/uploads/${esc(f)}" alt="${esc(L(p, 'name'))}" loading="lazy">`
    : `<div class="ph" aria-hidden="true">${esc(catOf(p.category_id).icon || '🛍️')}</div>`;
}
const discount = (p) => (p.old_price > p.price ? Math.round((1 - p.price / p.old_price) * 100) : 0);
function priceHtml(p) {
  return `<span class="price">${money(p.price)}</span>${p.old_price > p.price ? ` <s class="old">${money(p.old_price)}</s>` : ''}`;
}
function card(p) {
  const d = discount(p);
  const out = p.stock <= 0;
  const hasOpts = optionsOf(p).length > 0;
  return `<a class="card ${out ? 'is-out' : ''}" href="#/p/${p.id}">
    <div class="card-img">${img(p)}
      ${d ? `<span class="badge">-${num(d)}%</span>` : ''}
      ${out ? `<span class="badge dark">${t('outOfStock')}</span>` : ''}
      <button class="wish-btn ${inWish(p.id) ? 'on' : ''}" data-wish="${p.id}" aria-label="${t('wishlist')}">${ICON.heart}</button>
      ${!out ? `<button class="quick-add" data-add="${p.id}" data-stock="${p.stock}" data-opts="${hasOpts ? 1 : 0}" aria-label="${t('addToCart')}">${ICON.plus}<span>${hasOpts ? t('size') : t('quickAdd')}</span></button>` : ''}
    </div>
    <div class="card-body">
      <div class="card-cat">${esc(L(catOf(p.category_id), 'name'))}</div>
      <div class="card-name">${esc(L(p, 'name'))}</div>
      ${p.review_count ? `<div class="card-rating">${starsHtml(p.rating)} <span class="muted">(${num(p.review_count)})</span></div>` : ''}
      <div class="card-price">${priceHtml(p)}</div>
    </div>
  </a>`;
}
const grid = (list) => `<div class="grid">${list.map(card).join('') || `<p class="empty">${t('noProducts')}</p>`}</div>`;
const secHead = (title, link) => `<div class="sec-head"><h2>${title}</h2>${link ? `<a href="${link}" class="see-all">${t('viewAll')} →</a>` : ''}</div>`;
function summaryHtml(lines, delivery, disc = 0, code = '') {
  const sub = lines.reduce((a, l) => a + l.price * l.qty, 0);
  return `<div class="sum-lines">${lines.map((l) => `<div class="sum-line"><span>${lineName(l)} × ${num(l.qty)}</span><span>${money(l.price * l.qty)}</span></div>`).join('')}</div>
    <div class="sum-row"><span>${t('subtotal')}</span><span>${money(sub)}</span></div>
    ${disc ? `<div class="sum-row disc"><span>${t('discount')}${code ? ` <span class="opt-tag">${esc(code)}</span>` : ''}</span><span>−${money(disc)}</span></div>` : ''}
    ${delivery !== null ? `<div class="sum-row"><span>${t('delivery')}</span><span>${delivery ? money(delivery) : `<b class="green">${t('freeDelivery')}</b>`}</span></div>
    <div class="sum-row total"><span>${t('total')}</span><span>${money(sub - disc + delivery)}</span></div>` : ''}`;
}
const statusPill = (o) => `<span class="pill ${o.status === 'delivered' ? 'green' : ['cancelled', 'returned'].includes(o.status) ? 'red' : 'accent'}">${t('status_' + o.status)}</span>`;
const payPill = (o) => `<span class="pill ${o.payment_status === 'paid' ? 'green' : o.payment_status === 'rejected' ? 'red' : 'amber'}">${t('pay_' + o.payment_status)}</span>`;

// quick add + wishlist from any product card
app.addEventListener('click', (e) => {
  const w = e.target.closest('[data-wish]');
  if (w) {
    e.preventDefault(); e.stopPropagation();
    toggleWish(Number(w.dataset.wish));
    if (location.hash === '#/wishlist') wishlistPage();
    return;
  }
  const b = e.target.closest('[data-add]');
  if (!b) return;
  e.preventDefault();
  e.stopPropagation();
  if (b.dataset.opts === '1') { location.hash = '#/p/' + b.dataset.add; toast(t('chooseOption')); return; }
  addToCart(Number(b.dataset.add), 1, Number(b.dataset.stock));
});
// remember where to go after logging in
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-next]');
  if (a) sessionStorage.setItem('next', a.dataset.next);
});

// ======================================================================
// Pages
// ======================================================================
// ---------- ads ----------
function adHtml(a, cls) {
  const title = L(a, 'title'), text = L(a, 'text'), button = L(a, 'button');
  const ext = /^https?:/.test(a.link);
  const tag = a.link ? 'a' : 'div';
  const attrs = a.link ? `href="${esc(a.link)}" ${ext ? 'target="_blank" rel="noopener sponsored"' : ''}` : '';
  return `<${tag} class="ad ${cls} ${a.image ? 'has-img' : ''} ${title || text ? 'has-text' : ''}" data-ad="${a.id}" ${attrs} style="${a.bg_color ? `--ad-bg:${esc(a.bg_color)}` : ''}">
    ${a.image ? `<img src="/uploads/${esc(a.image)}" alt="${esc(title)}" loading="lazy">` : ''}
    ${title || text || (button && a.link) ? `<div class="ad-copy">${title ? `<h3>${esc(title)}</h3>` : ''}${text ? `<p>${esc(text)}</p>` : ''}${button && a.link ? `<span class="btn light sm">${esc(button)} →</span>` : ''}</div>` : ''}
  </${tag}>`;
}
const beacon = (url, data) => {
  const body = new Blob([JSON.stringify(data || {})], { type: 'application/json' });
  if (!(navigator.sendBeacon && navigator.sendBeacon(url, body))) fetch(url, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-ad]');
  if (a) beacon(`/api/ads/${a.dataset.ad}/click`);
});
let pageTimers = [];
const clearPageTimers = () => { pageTimers.forEach((x) => { clearInterval(x); clearTimeout(x); }); pageTimers = []; $('.ad-pop')?.remove(); };
function startSlider(root) {
  const track = $('.ad-slider', root);
  const n = track.children.length;
  if (n < 2) return;
  const idx = () => Math.round(track.scrollLeft / track.clientWidth);
  const go = (i) => track.scrollTo({ left: ((i + n) % n) * track.clientWidth, behavior: 'smooth' });
  const dots = $$('.sl-dots button', root);
  const mark = () => dots.forEach((d, i) => d.classList.toggle('on', i === idx()));
  track.addEventListener('scroll', () => { clearTimeout(track._t); track._t = setTimeout(mark, 60); }, { passive: true });
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  $('.sl-btn.prev', root).addEventListener('click', () => go(idx() - 1));
  $('.sl-btn.next', root).addEventListener('click', () => go(idx() + 1));
  let paused = false;
  root.addEventListener('mouseenter', () => (paused = true));
  root.addEventListener('mouseleave', () => (paused = false));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) pageTimers.push(setInterval(() => { if (!paused && !document.hidden) go(idx() + 1); }, 5500));
  mark();
}
function showPopup(ad) {
  if (sessionStorage.getItem('adPop' + ad.id)) return;
  pageTimers.push(setTimeout(() => {
    if (location.hash && location.hash !== '#/') return;
    sessionStorage.setItem('adPop' + ad.id, '1');
    const el = document.createElement('div');
    el.className = 'ad-pop';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="ad-pop-box">${adHtml(ad, 'pop')}<button class="ad-pop-x" aria-label="${t('close')}">✕</button></div>`;
    document.body.appendChild(el);
    beacon('/api/ads/seen', { ids: [ad.id] });
    const close = () => { el.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('.ad-pop-x') || e.target.closest('[data-ad]')) close(); });
    $('.ad-pop-x', el).focus();
  }, 2500));
}

// fade sections in as they scroll into view
function initReveal() {
  const els = $$('.reveal:not(.in)');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach((e) => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach((e) => io.observe(e));
}

async function home() {
  const recentIds = recent.get().slice(0, 4);
  const [featured, latest, sale, viewed, ads, top] = await Promise.all([
    api('/api/products?featured=1&limit=8'), api('/api/products?sort=new&limit=8'),
    api('/api/products?sale=1&instock=1&limit=4'), productsByIds(recentIds).catch(() => []),
    api('/api/ads').catch(() => []), api('/api/reviews/top').catch(() => []),
  ]);
  const shop = L(S, 'shop_name');
  const title = L(S, 'hero_title') || t('heroTitle', { shop });
  const sub = L(S, 'hero_subtitle') || L(S, 'tagline');
  const withImg = [...featured, ...latest].filter((p) => p.image).filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i);
  const totalProducts = CATS.reduce((a, c) => a + c.product_count, 0);
  const slides = ads.filter((a) => a.placement === 'slider');
  const banners = ads.filter((a) => a.placement === 'banner');
  const popup = ads.find((a) => a.placement === 'popup');

  // background: uploaded video > YouTube video > photo > animated colours
  const ytId = /^[\w-]{11}$/.test(S.hero_youtube || '') ? S.hero_youtube : '';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ytPoster = S.hero_image
    ? `<img class="hero-media" src="/uploads/${esc(S.hero_image)}" alt="">`
    : `<img class="hero-media" src="https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${ytId}/hqdefault.jpg'" alt="">`;
  const ytParams = `autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&rel=0&playsinline=1&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0`;
  const media = S.hero_video
    ? `<video class="hero-media" id="heroVideo" muted loop playsinline preload="metadata" ${S.hero_image ? `poster="/uploads/${esc(S.hero_image)}"` : ''}><source src="/uploads/${esc(S.hero_video)}" type="${S.hero_video.endsWith('.webm') ? 'video/webm' : 'video/mp4'}"></video>`
    : ytId ? `<div class="hero-media hero-yt">${ytPoster}${calm ? '' : `<iframe id="heroYt" src="https://www.youtube-nocookie.com/embed/${ytId}?${ytParams}" title="" tabindex="-1" aria-hidden="true" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe>`}</div>`
    : S.hero_image ? `<img class="hero-media kenburns" src="/uploads/${esc(S.hero_image)}" alt="">` : '';
  // up to 3 floating cards: products with photos first, then categories
  const floats = [...withImg.slice(0, 3).map((p) => ({ p })), ...CATS.map((c) => ({ c }))].slice(0, 3).map(({ p, c }, i) => (p
    ? `<a href="#/p/${p.id}" class="float-card f${i}"><img src="/uploads/${esc(p.image)}" alt=""><div><b>${esc(L(p, 'name'))}</b><span>${money(p.price)}${p.old_price > p.price ? ` <s>${money(p.old_price)}</s>` : ''}</span></div></a>`
    : `<a href="#/c/${esc(c.slug)}" class="float-card emoji f${i}"><span>${esc(c.icon)}</span><div><b>${esc(L(c, 'name'))}</b><span>${t('productsCount', { n: num(c.product_count) })}</span></div></a>`)).join('');
  const perks = [
    ['🚚', S.free_delivery_min > 0 ? t('perkFree', { amt: money(S.free_delivery_min) }) : t('perkDelivery'), `${esc(L(S, 'area_inside'))} ${money(S.delivery_inside)} · ${esc(L(S, 'area_outside'))} ${money(S.delivery_outside)}`],
    S.cod_enabled && ['💵', t('perkCod'), t('perkCodSub')],
    S.bkash_enabled && ['📱', t('perkBkash'), t('perkBkashSub')],
    ['📦', t('perkTrack'), t('perkTrackSub')],
  ].filter(Boolean);

  app.innerHTML = `
    <section class="hero2 ${media ? 'has-media' : ''}">
      <div class="hero-bg" aria-hidden="true">
        <div class="aurora"><i></i><i></i><i></i><i></i></div>
        ${media}
        <div class="hero-shade"></div><div class="hero-dots"></div>
      </div>
      <div class="wrap hero2-inner">
        <div class="hero-copy rise">
          ${CATS.length ? `<span class="glass-chip">${CATS.map((c) => esc(c.icon) + ' ' + esc(L(c, 'name'))).join('  ·  ')}</span>` : ''}
          <h1>${esc(title)}</h1>
          ${sub ? `<p class="lead">${esc(sub)}</p>` : ''}
          <div class="hero-ctas">
            <a class="btn light lg" href="#/shop">${t('shopNow')} →</a>
            <a class="btn glass lg" href="#/track">${t('track')}</a>
          </div>
          <div class="hero-stats">
            <div><b>${num(totalProducts)}+</b><span>${t('statProducts')}</span></div>
            <div><b>${num(CATS.length)}</b><span>${t('statCats')}</span></div>
            ${S.cod_enabled ? `<div><b>💵</b><span>${t('perkCod')}</span></div>` : S.bkash_enabled ? `<div><b>📱</b><span>${t('perkBkash')}</span></div>` : ''}
          </div>
        </div>
        <div class="hero-float">${floats}</div>
      </div>
    </section>

    <section class="wrap perks">${perks.map(([i, a, b]) => `<div class="perk"><span class="perk-ico">${i}</span><div><b>${a}</b><small>${b}</small></div></div>`).join('')}</section>

    ${slides.length ? `<section class="wrap sec ad-slider-wrap reveal" id="adSliderWrap">
      <div class="ad-slider">${slides.map((a) => adHtml(a, 'slide')).join('')}</div>
      ${slides.length > 1 ? `<button class="sl-btn prev" aria-label="Previous">‹</button><button class="sl-btn next" aria-label="Next">›</button>
        <div class="sl-dots">${slides.map((_, i) => `<button aria-label="${i + 1}"></button>`).join('')}</div>` : ''}
    </section>` : ''}

    ${CATS.length ? `<section class="wrap sec reveal">${secHead(t('shopByCategory'), '#/shop')}
      <div class="cat-grid">${CATS.map((c) => `<a href="#/c/${esc(c.slug)}" class="cat-tile ${c.cover ? 'has-img' : ''}">
        ${c.cover ? `<img src="/uploads/${esc(c.cover)}" alt="" loading="lazy">` : `<span class="cat-emoji">${esc(c.icon)}</span>`}
        <div class="cat-label"><b>${esc(L(c, 'name'))}</b><small>${t('productsCount', { n: num(c.product_count) })}</small></div></a>`).join('')}
      </div></section>` : ''}

    ${featured.length ? `<section class="wrap sec reveal">${secHead('⭐ ' + t('featured'), '#/shop')}${grid(featured)}</section>` : ''}
    ${banners.length ? `<section class="wrap sec reveal"><div class="ad-banners n${Math.min(banners.length, 4)}">${banners.map((a) => adHtml(a, 'banner')).join('')}</div></section>` : ''}
    ${sale.length ? `<section class="wrap sec reveal">${secHead('🔥 ' + t('onSale'), '#/sale')}${grid(sale)}</section>` : ''}
    <section class="wrap sec reveal">${secHead('🆕 ' + t('newArrivals'), '#/shop/new')}${grid(latest)}</section>

    ${top.length ? `<section class="wrap sec reveal">${secHead('💬 ' + t('testimonials'))}
      <div class="testi-grid">${top.map((r) => `<figure class="panel testi">
        ${starsHtml(r.rating)}<blockquote>“${esc(r.comment)}”</blockquote>
        <figcaption><span class="avatar xs">${esc((r.name.trim()[0] || '?').toUpperCase())}</span>
          <div><b>${esc(r.name)}</b> <span class="verified">✓</span><a href="#/p/${r.product_id}" class="muted sm">${esc(L(r, 'name'))}</a></div></figcaption>
      </figure>`).join('')}</div></section>` : ''}

    ${viewed.length ? `<section class="wrap sec reveal">${secHead('👀 ' + t('recentlyViewed'))}${grid(viewed)}</section>` : ''}

    <section class="how reveal"><div class="wrap"><h2>${t('howTitle')}</h2>
      <div class="steps">${[['🛍️', 'how1'], ['💳', 'how2'], ['🏠', 'how3']].map(([i, k], n) => `<div class="step"><span class="step-n">${num(n + 1)}</span><span class="step-ico">${i}</span><b>${t(k)}</b><small>${t(k + 's')}</small></div>`).join('')}</div>
    </div></section>

    ${!ME ? `<section class="wrap sec reveal"><div class="join">
      <div><h2>${t('joinTitle')}</h2><p>${t('joinSub')}</p></div>
      <div class="join-btns"><a href="#/register" class="btn light lg">${t('register')}</a><a href="#/login" class="btn ghost-light lg">${t('login')}</a></div>
    </div></section>` : ''}

    ${S.contact_phone || S.whatsapp_number || socialList().length ? `<section class="wrap sec reveal"><div class="help-band">
      <div><h3>${t('helpTitle')}</h3><p class="muted">${t('helpSub')}</p>${socialLinks('on-light')}</div>
      <div class="join-btns">${S.contact_phone ? `<a class="btn primary" href="tel:${esc(S.contact_phone)}">📞 ${esc(S.contact_phone)}</a>` : ''}
      ${S.whatsapp_number ? `<a class="btn outline" href="${waHref()}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div>
    </div></section>` : ''}`;

  // background video: play only if the visitor hasn't asked for less motion
  const v = $('#heroVideo');
  if (v) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      v.addEventListener('playing', () => v.classList.add('on'), { once: true });
      v.play().catch(() => {});
    }
  }
  // YouTube: show it once it has had a moment to start (hides YouTube's title flash)
  const yt = $('#heroYt');
  if (yt) yt.addEventListener('load', () => pageTimers.push(setTimeout(() => yt.classList.add('on'), 1800)), { once: true });
  if (slides.length) startSlider($('#adSliderWrap'));
  const seen = [...slides, ...banners].map((a) => a.id);
  if (seen.length) beacon('/api/ads/seen', { ids: seen });
  if (popup) showPopup(popup);
}


async function shopPage(cat, q, sortFromUrl, saleOnly) {
  if (sortFromUrl) shopSort = sortFromUrl;
  if (saleOnly) shopFilter.sale = true;
  const c = cat ? CATS.find((x) => x.slug === cat) : null;
  const title = q ? `${t('resultsFor')} “${esc(q)}”` : c ? `${esc(c.icon)} ${esc(L(c, 'name'))}` : t('allProducts');
  app.innerHTML = `<div class="wrap page">
    <nav class="crumbs"><a href="#/">${t('home')}</a> / <span>${c ? esc(L(c, 'name')) : t('nav_shop')}</span></nav>
    <div class="shop-head"><h1>${title}</h1>
      <label class="sort">${t('sortBy')}: <select id="sortSel">${['', 'popular', 'new', 'rating', 'price_asc', 'price_desc'].map((s) => `<option value="${s}" ${shopSort === s ? 'selected' : ''}>${t('sort_' + (s || 'default'))}</option>`).join('')}</select></label>
    </div>
    <div class="chips">
      <a href="#/shop" class="chip ${!cat && !q ? 'on' : ''}">${t('all')}</a>
      ${CATS.map((x) => `<a href="#/c/${esc(x.slug)}" class="chip ${cat === x.slug ? 'on' : ''}">${esc(x.icon)} ${esc(L(x, 'name'))}</a>`).join('')}
    </div>
    <div class="filters">
      <label class="toggle"><input type="checkbox" id="fSale" ${shopFilter.sale ? 'checked' : ''}> 🔥 ${t('onSale')}</label>
      <label class="toggle"><input type="checkbox" id="fStock" ${shopFilter.instock ? 'checked' : ''}> ✓ ${t('inStock')}</label>
      <span class="muted count-line" id="countLine"></span>
    </div>
    <div id="results"></div></div>`;
  const load = async () => {
    const params = new URLSearchParams();
    if (cat) params.set('category', cat);
    if (q) params.set('q', q);
    if (shopSort) params.set('sort', shopSort);
    if (shopFilter.sale) params.set('sale', '1');
    if (shopFilter.instock) params.set('instock', '1');
    const list = await api('/api/products?' + params);
    $('#countLine').textContent = t('showing', { n: num(list.length) });
    $('#results').innerHTML = grid(list);
  };
  $('#sortSel').addEventListener('change', (e) => { shopSort = e.target.value; load(); });
  $('#fSale').addEventListener('change', (e) => { shopFilter.sale = e.target.checked; load(); });
  $('#fStock').addEventListener('change', (e) => { shopFilter.instock = e.target.checked; load(); });
  await load();
}

async function productPage(id) {
  const p = await api('/api/products/' + id);
  rememberViewed(p.id);
  const c = catOf(p.category_id);
  const [related, viewed] = await Promise.all([
    p.category_id ? api(`/api/products?category_id=${p.category_id}&exclude=${p.id}&limit=4`).catch(() => []) : [],
    productsByIds(recent.get().filter((x) => x !== p.id).slice(0, 4)).catch(() => []),
  ]);
  const d = discount(p);
  const opts = optionsOf(p);
  const photos = [p.image, ...(p.images || [])].filter(Boolean);
  document.title = L(p, 'name') + ' — ' + L(S, 'shop_name');
  app.innerHTML = `<div class="wrap page">
    <nav class="crumbs"><a href="#/">${t('home')}</a> / ${c.slug ? `<a href="#/c/${esc(c.slug)}">${esc(L(c, 'name'))}</a> / ` : ''}<span>${esc(L(p, 'name'))}</span></nav>
    <div class="product">
      <div class="gallery-col">
        <div class="product-img" id="mainImg">${img(p, photos[0])}${d ? `<span class="badge lg">-${num(d)}% ${t('off')}</span>` : ''}</div>
        ${photos.length > 1 ? `<div class="thumbs">${photos.map((f, i) => `<button class="thumb-btn ${i === 0 ? 'on' : ''}" data-photo="${esc(f)}"><img src="/uploads/${esc(f)}" alt=""></button>`).join('')}</div>` : ''}
      </div>
      <div class="product-info">
        ${c.slug ? `<a href="#/c/${esc(c.slug)}" class="card-cat">${esc(c.icon)} ${esc(L(c, 'name'))}</a>` : ''}
        <h1>${esc(L(p, 'name'))}</h1>
        ${p.review_count ? `<a href="#reviews" class="rating-line" id="toReviews">${starsHtml(p.rating)} <b>${num(p.rating)}</b> <span class="muted">· ${t('reviewsCount', { n: num(p.review_count) })}</span></a>` : ''}
        <div class="product-price">${priceHtml(p)}</div>
        <p class="stock ${p.stock <= 0 ? 'no' : p.stock <= 5 ? 'low' : ''}">● ${p.stock <= 0 ? t('outOfStock') : p.stock <= 5 ? t('onlyLeft', { n: num(p.stock) }) : t('inStock')}</p>
        ${opts.length && p.stock > 0 ? `<div class="opt-pick"><b>${t('size')}:</b> <span id="optSel" class="muted">${t('chooseOption')}</span>
          <div class="opt-chips">${opts.map((o) => `<button type="button" class="opt-chip" data-opt="${esc(o)}">${esc(o)}</button>`).join('')}</div></div>` : ''}
        ${p.stock > 0 ? `
        <div class="buy-row">
          <div class="stepper"><button type="button" data-d="-1" aria-label="-">−</button><input id="qty" value="1" inputmode="numeric" aria-label="${t('qty')}"><button type="button" data-d="1" aria-label="+">+</button></div>
          <button class="btn outline lg grow" id="addBtn">${ICON.bag} ${t('addToCart')}</button>
        </div>
        <button class="btn primary lg block" id="buyBtn">${t('buyNow')} →</button>` : ''}
        <div class="p-actions">
          <button class="btn ghost sm wish-inline ${inWish(p.id) ? 'on' : ''}" data-wish="${p.id}">${ICON.heart} ${t('wishlist')}</button>
          <button class="btn ghost sm" id="shareBtn">${ICON.share} ${t('share')}</button>
        </div>
        ${L(p, 'desc') ? `<p class="desc">${esc(L(p, 'desc')).replace(/\n/g, '<br>')}</p>` : ''}
        <div class="info-box">
          <div><span>🚚</span><div><b>${t('deliveryInfo')}</b><small>${esc(L(S, 'area_inside'))}: ${money(S.delivery_inside)} · ${esc(L(S, 'area_outside'))}: ${money(S.delivery_outside)}${S.free_delivery_min > 0 ? ` · ${t('perkFree', { amt: money(S.free_delivery_min) })}` : ''}</small></div></div>
          <div><span>💳</span><div><b>${t('payInfo')}</b><small>${[S.bkash_enabled && t('bkash'), S.cod_enabled && t('cod')].filter(Boolean).join(' · ')}</small></div></div>
        </div>
      </div>
    </div>

    <section class="sec reviews" id="reviewsSec">
      <div class="sec-head"><h2>⭐ ${t('reviews')} ${p.review_count ? `<span class="muted">(${num(p.review_count)})</span>` : ''}</h2></div>
      <div class="rv-grid">
        <div class="panel rv-summary">
          ${p.review_count ? `<div class="rv-big">${num(p.rating)}</div>${starsHtml(p.rating)}<p class="muted">${t('reviewsCount', { n: num(p.review_count) })}</p>` : `<p class="muted">${t('noReviews')}</p>`}
          <div id="rvFormBox">${reviewFormHtml(p)}</div>
        </div>
        <div class="rv-list">${p.reviews.map((r) => `<div class="panel rv-item">
          <div class="rv-top">${starsHtml(r.rating)}<span class="muted sm">${esc(fmtDate(r.created_at))}</span></div>
          ${r.comment ? `<p>${esc(r.comment)}</p>` : ''}<b class="sm">${esc(r.name)}</b> <span class="verified">✓</span></div>`).join('')}</div>
      </div>
    </section>

    ${related.length ? `<section class="sec">${secHead(t('related'), c.slug ? '#/c/' + c.slug : '')}${grid(related)}</section>` : ''}
    ${viewed.length ? `<section class="sec">${secHead('👀 ' + t('recentlyViewed'))}${grid(viewed)}</section>` : ''}
  </div>`;

  // gallery
  $$('.thumb-btn', app).forEach((b) => b.addEventListener('click', () => {
    $$('.thumb-btn', app).forEach((x) => x.classList.toggle('on', x === b));
    $('#mainImg img').src = '/uploads/' + b.dataset.photo;
  }));
  $('#toReviews')?.addEventListener('click', (e) => { e.preventDefault(); $('#reviewsSec').scrollIntoView({ behavior: 'smooth' }); });
  $('#shareBtn').addEventListener('click', async () => {
    const url = location.href;
    if (navigator.share) { navigator.share({ title: L(p, 'name'), url }).catch(() => {}); return; }
    navigator.clipboard.writeText(url).then(() => toast(t('linkCopied')));
  });
  bindReviewForm(p);

  if (p.stock <= 0) return;
  let opt = '';
  $$('.opt-chip', app).forEach((b) => b.addEventListener('click', () => {
    opt = b.dataset.opt;
    $$('.opt-chip', app).forEach((x) => x.classList.toggle('on', x === b));
    $('#optSel').textContent = opt;
    $('#optSel').className = '';
    $('.opt-pick').classList.remove('need');
  }));
  const needOpt = () => {
    if (!opts.length || opt) return false;
    toast(t('errOption'));
    $('.opt-pick').classList.add('need');
    $('.opt-pick').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  };
  const qtyEl = $('#qty');
  const getQty = () => Math.max(1, Math.min(parseInt(digits(qtyEl.value), 10) || 1, p.stock));
  $$('.stepper button', app).forEach((b) => b.addEventListener('click', () => { qtyEl.value = Math.max(1, Math.min(getQty() + Number(b.dataset.d), p.stock)); }));
  $('#addBtn').addEventListener('click', () => { if (!needOpt()) addToCart(p.id, getQty(), p.stock, true, opt); });
  $('#buyBtn').addEventListener('click', () => {
    if (needOpt()) return;
    const inCart = cart.get().some((x) => x.id === p.id && (x.opt || '') === opt);
    if (!inCart) cart.add(p.id, getQty(), p.stock, opt);
    location.hash = '#/checkout';
  });
}
function reviewFormHtml(p) {
  if (p.my_review && !p.my_review.approved && !p.can_review) return `<p class="note-box sm">${t('reviewPending')}</p>`;
  if (!p.can_review) return `<p class="muted sm">${t('reviewOnly')}</p>`;
  const mine = p.my_review || {};
  return `<form id="rvForm" class="rv-form">
    <b>${t('writeReview')}</b>
    ${mine.rating && !mine.approved ? `<p class="note-box sm">${t('reviewPending')}</p>` : ''}
    <div class="star-pick" role="radiogroup" aria-label="${t('yourRating')}">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="rating" id="st${n}" value="${n}" ${mine.rating === n ? 'checked' : ''}><label for="st${n}" title="${n}">★</label>`).join('')}</div>
    <textarea name="comment" rows="3" maxlength="1000" placeholder="${t('reviewComment')}">${esc(mine.comment || '')}</textarea>
    <p class="err" id="rvErr"></p>
    <button class="btn primary sm">${t('submitReview')}</button></form>`;
}
function bindReviewForm(p) {
  $('#rvForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const rating = Number((f.querySelector('[name=rating]:checked') || {}).value);
    if (!rating) { $('#rvErr').textContent = t('yourRating') + ' ★'; return; }
    try {
      await api(`/api/products/${p.id}/reviews`, { method: 'POST', body: { rating, comment: f.comment.value } });
      $('#rvFormBox').innerHTML = `<p class="note-box sm">${t('reviewThanks')}</p>`;
    } catch (ex) { $('#rvErr').textContent = ex.message; }
  });
}

async function wishlistPage() {
  const list = await productsByIds(wish.get());
  // forget products that were deleted
  if (list.length !== wish.get().length) { wish.set(list.map((p) => p.id)); updateCount(); }
  app.innerHTML = `<div class="wrap page"><h1 class="title">♡ ${t('wishlist')}</h1>
    ${list.length ? grid(list) : `<div class="empty-box"><div class="big-ico">${ICON.heart}</div><p>${t('wishEmpty')}</p><a href="#/shop" class="btn primary">${t('shopNow')}</a></div>`}</div>`;
}

async function cartPage() {
  const lines = await loadCartProducts();
  if (!lines.length) {
    app.innerHTML = `<div class="wrap page"><h1 class="title">${t('yourCart')}</h1><div class="empty-box"><div class="big-ico">${ICON.bag}</div><p>${t('cartEmpty')}</p><a href="#/shop" class="btn primary">${t('shopNow')}</a></div></div>`;
    return;
  }
  const sub = lines.reduce((a, l) => a + l.price * l.qty, 0);
  app.innerHTML = `<div class="wrap page"><h1 class="title">${t('yourCart')}</h1>
    <div class="two-col">
      <div class="panel">${lines.map((l) => `
        <div class="cart-line" data-key="${esc(l.key)}" data-max="${l.max}">
          <a href="#/p/${l.id}" class="thumb">${img(l)}</a>
          <div class="cl-info"><a href="#/p/${l.id}" class="cl-name">${lineName(l)}</a><div class="muted">${money(l.price)}</div>
            <button class="link muted" data-act="rm">${t('remove')}</button></div>
          <div class="stepper sm"><button data-act="dec" aria-label="-">−</button><span>${num(l.qty)}</span><button data-act="inc" aria-label="+" ${l.qty >= l.max ? 'disabled' : ''}>+</button></div>
          <div class="cl-total">${money(l.price * l.qty)}</div>
        </div>`).join('')}
      </div>
      <aside class="panel summary"><h2>${t('orderSummary')}</h2>${freeBar(sub)}${summaryHtml(lines, null)}
        <a href="#/checkout" class="btn primary block lg">${t('checkout')} →</a>
        <a href="#/shop" class="btn ghost block">${t('continueShopping')}</a></aside>
    </div></div>`;
  bindLines(app, cartPage);
}

async function checkoutPage() {
  const lines = await loadCartProducts();
  if (!lines.length) { location.hash = '#/cart'; return; }
  if (!S.bkash_enabled && !S.cod_enabled) {
    app.innerHTML = `<div class="wrap page"><div class="empty-box"><p>${t('noPayment')}</p>${S.contact_phone ? `<a class="btn primary" href="tel:${esc(S.contact_phone)}">${t('callUs')} ${esc(S.contact_phone)}</a>` : ''}</div></div>`;
    return;
  }
  const saved = ME ? { name: ME.name, phone: ME.phone, address: ME.address, area: ME.area } : JSON.parse(localStorage.getItem('customer') || '{}');
  const methods = [S.bkash_enabled && 'bkash', S.cod_enabled && 'cod'].filter(Boolean);
  app.innerHTML = `<div class="wrap page"><nav class="crumbs"><a href="#/cart">${t('cart')}</a> / <span>${t('checkout')}</span></nav>
    <h1 class="title">${t('checkout')}</h1>
    <div class="login-hint">${ME ? `👤 ${t('loggedInAs', { name: esc(ME.name) })}` : `👤 ${t('loginFaster')}`}</div>
    <form id="co" class="two-col" novalidate>
      <div class="panel">
        <div class="g2">
          <label>${t('name')} *<input name="name" autocomplete="name" value="${esc(saved.name)}" maxlength="100"></label>
          <label>${t('phone')} *<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" value="${esc(saved.phone)}"></label>
        </div>
        <label>${t('address')} *<textarea name="address" rows="2" placeholder="${t('addressHint')}" maxlength="500">${esc(saved.address)}</textarea></label>
        <fieldset><legend>${t('deliveryArea')}</legend>
          <div class="opts">
            ${['inside', 'outside'].map((a) => `<label class="opt"><input type="radio" name="area" value="${a}" ${(saved.area || 'inside') === a ? 'checked' : ''}>
              <span><b>${esc(L(S, 'area_' + a))}</b><small>${money(S['delivery_' + a])}</small></span></label>`).join('')}
          </div>
        </fieldset>
        <label>${t('note')}<input name="note" placeholder="${t('noteHint')}" maxlength="500"></label>
        <fieldset><legend>${t('payment')}</legend>
          <div class="opts">
            ${methods.map((m, i) => `<label class="opt ${m}"><input type="radio" name="payment_method" value="${m}" ${i === 0 ? 'checked' : ''}>
              <span><b>${m === 'bkash' ? '<i class="bk-logo">b</i> ' : '💵 '}${t(m)}</b><small>${t(m + 'Desc')}</small></span></label>`).join('')}
          </div>
        </fieldset>
        <div id="bkashBox" class="bkash-box" hidden></div>
        <p id="formErr" class="err" role="alert"></p>
      </div>
      <aside class="panel summary"><h2>${t('orderSummary')}</h2>
        <div id="freeBox"></div>
        ${S.has_coupons ? `<div class="coupon-box" id="couponBox"></div>` : ''}
        <div id="sum"></div>
        <button class="btn primary block lg" id="placeBtn">${t('placeOrder')}</button>
        <p class="muted sm center">🔒 ${[S.bkash_enabled && t('bkash'), S.cod_enabled && t('cod')].filter(Boolean).join(' · ')}</p></aside>
    </form></div>`;

  const form = $('#co');
  const val = (n) => (form.elements[n] && form.elements[n].value) || '';
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const delivery = () => deliveryFor((form.querySelector('[name=area]:checked') || {}).value || 'inside', subtotal);
  let coupon = null; // { code, discount }
  const keep = { trx: '', sender: '' };
  const totalNow = () => subtotal - (coupon ? coupon.discount : 0) + delivery();

  const renderCoupon = () => {
    const box = $('#couponBox');
    if (!box) return;
    box.innerHTML = coupon
      ? `<div class="coupon-on">🏷️ <b>${esc(coupon.code)}</b> −${money(coupon.discount)} <button type="button" class="link muted" id="cpRemove">${t('remove')}</button></div>`
      : `<details ${sessionStorage.getItem('coupon') ? 'open' : ''}><summary>${t('haveCoupon')}</summary>
          <div class="coupon-row"><input id="cpIn" class="upper" maxlength="30" placeholder="${t('coupon')}" value="${esc(sessionStorage.getItem('coupon') || '')}"><button type="button" class="btn sm" id="cpBtn">${t('apply')}</button></div>
          <p class="err sm" id="cpErr"></p></details>`;
    $('#cpRemove')?.addEventListener('click', () => { coupon = null; sessionStorage.removeItem('coupon'); refresh(); });
    const apply = async () => {
      const code = $('#cpIn').value.trim();
      if (!code) return;
      try {
        coupon = await api('/api/coupons/check', { method: 'POST', body: { code, subtotal } });
        sessionStorage.setItem('coupon', coupon.code);
        toast(t('couponApplied', { code: coupon.code }));
        refresh();
      } catch (ex) { $('#cpErr').textContent = ex.message; }
    };
    $('#cpBtn')?.addEventListener('click', apply);
    $('#cpIn')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); } });
  };
  const refresh = () => {
    $('#freeBox').innerHTML = freeBar(subtotal);
    renderCoupon();
    $('#sum').innerHTML = summaryHtml(lines, delivery(), coupon ? coupon.discount : 0, coupon ? coupon.code : '');
    const box = $('#bkashBox');
    const isBkash = (form.querySelector('[name=payment_method]:checked') || {}).value === 'bkash';
    if (form.elements.bkash_trx) { keep.trx = form.elements.bkash_trx.value; keep.sender = form.elements.bkash_sender.value; }
    box.hidden = !isBkash;
    if (!isBkash) { box.innerHTML = ''; return; }
    box.innerHTML = `<ol>
        <li>${t('bkashStep1', { type: S.bkash_type === 'payment' ? t('paymentType') : t('sendMoney') })}</li>
        <li>${t('bkashStep2')} <span class="bk-num">${esc(S.bkash_number)}</span> <button type="button" class="link" id="copyNum">${t('copy')}</button></li>
        <li>${t('bkashStep3', { amt: money(totalNow()) })}</li>
        <li>${t('bkashStep4')}</li></ol>
      <div class="g2"><label>${t('trxId')} *<input name="bkash_trx" placeholder="${t('trxHint')}" autocomplete="off" maxlength="12" class="upper" value="${esc(keep.trx)}"></label>
      <label>${t('senderNo')} *<input name="bkash_sender" type="tel" inputmode="tel" placeholder="01XXXXXXXXX" value="${esc(keep.sender || saved.phone || '')}"></label></div>`;
    $('#copyNum').addEventListener('click', () => navigator.clipboard.writeText(S.bkash_number).then(() => toast(t('copied'))));
  };
  form.addEventListener('change', (e) => { if (e.target.name === 'area' || e.target.name === 'payment_method') refresh(); });
  refresh();
  // re-apply a coupon typed earlier in this visit
  if (S.has_coupons && sessionStorage.getItem('coupon')) $('#cpBtn')?.click();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#formErr');
    const method = (form.querySelector('[name=payment_method]:checked') || {}).value;
    const checks = [
      [!val('name').trim(), 'errName', 'name'],
      [!validPhone(val('phone')), 'errPhone', 'phone'],
      [val('address').trim().length < 5, 'errAddress', 'address'],
      [!method, 'errPay'],
      [method === 'bkash' && !/^[A-Z0-9]{8,12}$/i.test(val('bkash_trx').trim()), 'errTrx', 'bkash_trx'],
      [method === 'bkash' && !validPhone(val('bkash_sender')), 'errSender', 'bkash_sender'],
    ];
    const fail = checks.find((c) => c[0]);
    if (fail) { err.textContent = t(fail[1]); if (fail[2]) form.elements[fail[2]].focus(); return; }
    err.textContent = '';
    const btn = $('#placeBtn');
    btn.disabled = true; btn.textContent = t('placing');
    const body = {
      name: val('name'), phone: val('phone'), address: val('address'), note: val('note'),
      area: form.querySelector('[name=area]:checked').value, payment_method: method,
      bkash_trx: val('bkash_trx'), bkash_sender: val('bkash_sender'), coupon: coupon ? coupon.code : '',
      items: lines.map((l) => ({ id: l.id, qty: l.qty, option: l.opt })),
    };
    try {
      const r = await api('/api/orders', { method: 'POST', body });
      localStorage.setItem('customer', JSON.stringify({ name: body.name, phone: body.phone, address: body.address, area: body.area }));
      localStorage.setItem('lastOrder', JSON.stringify({ code: r.code, phone: body.phone, method }));
      sessionStorage.removeItem('coupon');
      if (ME) { ME.address = body.address; ME.area = body.area; }
      cart.clear();
      location.hash = '#/done/' + r.code;
    } catch (ex) {
      err.textContent = ex.message;
      btn.disabled = false; btn.textContent = t('placeOrder');
    }
  });
}

function donePage(code) {
  const last = JSON.parse(localStorage.getItem('lastOrder') || '{}');
  app.innerHTML = `<div class="wrap page"><div class="done panel">
    <div class="done-icon">✓</div>
    <h1>${t('orderPlaced')}</h1>
    <p class="muted">${t('yourOrderNo')}</p>
    <div class="code">${esc(code)}</div>
    <p>${t('saveCode')}</p>
    <p class="note-box">${last.method === 'bkash' ? t('bkashVerify') : t('codConfirm')}</p>
    <div class="actions center"><a class="btn primary" href="#/track/${esc(code)}">${t('trackThis')}</a>
      ${ME ? `<a class="btn outline" href="#/account">${t('viewMyOrders')}</a>` : ''}
      <a class="btn ghost" href="#/shop">${t('continueShopping')}</a></div>
  </div></div>`;
}

function timeline(o) {
  if (['cancelled', 'returned'].includes(o.status)) return `<p>${statusPill(o)}</p>`;
  const steps = ['pending', 'confirmed', 'shipped', 'delivered'];
  const idx = steps.indexOf(o.status);
  const when = (s) => { const h = (o.history || []).filter((x) => x.status === s).pop(); return h ? `<small>${esc(fmtDate(h.created_at, true))}</small>` : ''; };
  return `<ol class="timeline">${steps.map((s, i) => `<li class="${i < idx ? 'is-done' : i === idx ? 'is-done is-now' : ''}"${i === idx ? ' aria-current="step"' : ''}>${t('status_' + s)}${i <= idx ? when(s) : ''}</li>`).join('')}</ol>`;
}
const courierHtml = (o) => (o.courier || o.tracking_code ? `<div class="courier-box">🚚 <span><b>${t('courier')}:</b> ${esc(o.courier || '—')}</span>
  ${o.tracking_code ? `<span><b>${t('trackingNo')}:</b> <span class="mono">${esc(o.tracking_code)}</span> <button type="button" class="link sm" data-copytxt="${esc(o.tracking_code)}">${t('copy')}</button></span>` : ''}</div>` : '');
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-copytxt]');
  if (b) navigator.clipboard.writeText(b.dataset.copytxt).then(() => toast(t('copied')));
});

function trackPage(prefill) {
  const last = JSON.parse(localStorage.getItem('lastOrder') || '{}');
  app.innerHTML = `<div class="wrap page narrow-page"><h1 class="title">📦 ${t('trackTitle')}</h1>
    <form id="tf" class="panel track-form">
      <label>${t('orderNo')}<input name="code" placeholder="ORD-XXXXXX" value="${esc(prefill || last.code || '')}" required></label>
      <label>${t('phone')}<input name="phone" type="tel" placeholder="01XXXXXXXXX" value="${esc(last.phone || (ME && ME.phone) || '')}" required></label>
      <button class="btn primary">${t('find')}</button>
    </form>
    <p id="tErr" class="err" role="alert"></p><div id="tRes"></div></div>`;
  const form = $('#tf');
  const run = async () => {
    $('#tErr').textContent = '';
    $('#tRes').innerHTML = '';
    try {
      const o = await api(`/api/orders/track?code=${encodeURIComponent(form.code.value)}&phone=${encodeURIComponent(form.phone.value)}`);
      $('#tRes').innerHTML = `<div class="panel">
        <div class="track-head"><div><div class="muted">${t('orderNo')}</div><b>${esc(o.code)}</b></div><div><div class="muted">${t('placedOn')}</div>${esc(fmtDate(o.created_at))}</div></div>
        ${timeline(o)}
        ${courierHtml(o)}
        <p><b>${t('paymentLbl')}:</b> ${o.payment_method === 'bkash' ? t('bkash') : t('cod')} — ${payPill(o)}</p>
        <h3>${t('items')}</h3>${summaryHtml(o.items, o.delivery_charge, o.discount, o.coupon_code)}
      </div>`;
    } catch (ex) { $('#tErr').textContent = ex.message; }
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  if (form.code.value && form.phone.value) run();
}

// ---------- customer accounts ----------
function afterLogin(customer, msg) {
  ME = customer;
  renderChrome();
  toast(msg);
  const next = sessionStorage.getItem('next');
  sessionStorage.removeItem('next');
  location.hash = next || '#/account';
}

function loginPage() {
  if (ME) { location.hash = '#/account'; return; }
  app.innerHTML = `<div class="wrap page"><div class="auth-card panel">
    <div class="auth-ico">${ICON.user}</div>
    <h1>${t('loginTitle')}</h1><p class="muted">${t('loginSub')}</p>
    <form id="lf" novalidate>
      <label>${t('phone')}<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" required></label>
      <label>${t('password')}<input name="password" type="password" autocomplete="current-password" required></label>
      <p class="err" id="lErr" role="alert"></p>
      <button class="btn primary block lg">${t('login')}</button>
    </form>
    <p class="center">${t('noAccount')} <a href="#/register" class="link">${t('register')}</a></p>
    <p class="muted sm center">${t('forgot')}${S.contact_phone ? ` <a href="tel:${esc(S.contact_phone)}" class="link">${esc(S.contact_phone)}</a>` : ''}</p>
  </div></div>`;
  $('#lf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    if (!validPhone(f.phone.value)) { $('#lErr').textContent = t('errPhone'); return; }
    try {
      const r = await api('/api/account/login', { method: 'POST', body: { phone: f.phone.value, password: f.password.value } });
      afterLogin(r.customer, t('hi', { name: r.customer.name }));
    } catch (ex) { $('#lErr').textContent = ex.message; }
  });
}

function registerPage() {
  if (ME) { location.hash = '#/account'; return; }
  const saved = JSON.parse(localStorage.getItem('customer') || '{}');
  app.innerHTML = `<div class="wrap page"><div class="auth-card panel">
    <div class="auth-ico">${ICON.user}</div>
    <h1>${t('registerTitle')}</h1><p class="muted">${t('registerSub')}</p>
    <form id="rf" novalidate>
      <label>${t('name')}<input name="name" autocomplete="name" maxlength="100" value="${esc(saved.name)}" required></label>
      <label>${t('phone')}<input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" value="${esc(saved.phone)}" required></label>
      <label>${t('email')}<input name="email" type="email" autocomplete="email" maxlength="120"></label>
      <div class="g2"><label>${t('password')}<input name="password" type="password" autocomplete="new-password" required></label>
      <label>${t('confirmPassword')}<input name="confirm" type="password" autocomplete="new-password" required></label></div>
      <p class="err" id="rErr" role="alert"></p>
      <button class="btn primary block lg">${t('register')}</button>
    </form>
    <p class="center">${t('haveAccount')} <a href="#/login" class="link">${t('login')}</a></p>
  </div></div>`;
  $('#rf').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const err = $('#rErr');
    if (!f.name.value.trim()) return (err.textContent = t('errName'));
    if (!validPhone(f.phone.value)) return (err.textContent = t('errPhone'));
    if (f.password.value.length < 6) return (err.textContent = t('errPassword'));
    if (f.password.value !== f.confirm.value) return (err.textContent = t('errMatch'));
    try {
      const r = await api('/api/account/register', { method: 'POST', body: { name: f.name.value, phone: f.phone.value, email: f.email.value, password: f.password.value } });
      afterLogin(r.customer, t('welcomeNew', { name: r.customer.name }));
    } catch (ex) { err.textContent = ex.message; }
  });
}

let accountTab = 'orders';
async function accountPage(tab) {
  if (!ME) { sessionStorage.setItem('next', '#/account'); location.hash = '#/login'; return; }
  if (tab) accountTab = tab;
  app.innerHTML = `<div class="wrap page"><div class="account">
    <aside class="panel acc-side">
      <div class="avatar">${esc(ME.name.trim()[0] || '?').toUpperCase()}</div>
      <h2>${esc(t('hi', { name: ME.name }))}</h2>
      <p class="muted">${esc(ME.phone)}</p>
      <p class="muted sm">${t('memberSince', { d: esc(fmtDate(ME.created_at)) })}</p>
      <nav class="acc-nav">
        ${['orders', 'profile', 'password'].map((k) => `<a href="#/account/${k}" class="${accountTab === k ? 'on' : ''}">${{ orders: '📦 ' + t('myOrders'), profile: '👤 ' + t('profile'), password: '🔒 ' + t('changePassword') }[k]}</a>`).join('')}
        <a href="#/wishlist">♡ ${t('wishlist')}</a>
      </nav>
      <button class="btn outline block" id="logoutBtn">${t('logout')}</button>
    </aside>
    <section id="accBody"></section>
  </div></div>`;
  $('#logoutBtn').addEventListener('click', async () => {
    await api('/api/account/logout', { method: 'POST' }).catch(() => {});
    ME = null;
    renderChrome();
    toast(t('loggedOut'));
    location.hash = '#/';
  });
  const body = $('#accBody');
  try {
    if (accountTab === 'orders') {
      const orders = await api('/api/account/orders');
      body.innerHTML = `<h1 class="title">${t('myOrders')}</h1>` + (orders.length ? orders.map((o) => `
        <div class="panel order-card">
          <div class="oc-head"><div><b>${esc(o.code)}</b><div class="muted sm">${esc(fmtDate(o.created_at))}</div></div><div class="oc-pills">${statusPill(o)} ${payPill(o)}</div></div>
          ${timeline(o)}
          ${courierHtml(o)}
          <div class="oc-items">${o.items.map((i) => `<span>${lineName(i)} × ${num(i.qty)}</span>`).join('')}</div>
          <div class="oc-foot"><b>${t('total')}: ${money(o.total)}</b><div class="actions-inline">
            <a href="#/track/${esc(o.code)}" class="btn sm outline">${t('trackThis')}</a>
            ${o.status === 'delivered' ? o.items.filter((i) => i.id).slice(0, 1).map((i) => `<a href="#/p/${i.id}" class="btn sm outline">⭐ ${t('writeReview')}</a>`).join('') : ''}
            <button class="btn sm primary" data-again="${esc(JSON.stringify(o.items.filter((i) => i.id).map((i) => ({ id: i.id, qty: i.qty, opt: i.option || '' }))))}">${t('orderAgain')}</button></div></div>
        </div>`).join('') : `<div class="empty-box"><div class="big-ico">${ICON.bag}</div><p>${t('noOrders')}</p><a href="#/shop" class="btn primary">${t('shopNow')}</a></div>`);
      $$('[data-again]', body).forEach((b) => b.addEventListener('click', async () => {
        const items = JSON.parse(b.dataset.again);
        const prods = items.length ? await api('/api/products?ids=' + [...new Set(items.map((i) => i.id))].join(',')) : [];
        let n = 0;
        for (const it of items) {
          const p = prods.find((x) => x.id === it.id);
          if (p && p.stock > 0 && (!optionsOf(p).length || optionsOf(p).includes(it.opt))) { if (cart.add(p.id, it.qty, p.stock, it.opt)) n++; }
        }
        if (n) openDrawer(); else toast(t('unavailableRemoved'));
      }));
    } else if (accountTab === 'profile') {
      body.innerHTML = `<h1 class="title">${t('profile')}</h1>
        <form id="pf" class="panel" novalidate>
          <div class="g2"><label>${t('name')}<input name="name" value="${esc(ME.name)}" maxlength="100"></label>
          <label>${t('phone')}<input value="${esc(ME.phone)}" disabled></label></div>
          <label>${t('email')}<input name="email" type="email" value="${esc(ME.email)}" maxlength="120"></label>
          <label>${t('savedAddress')}<textarea name="address" rows="2" placeholder="${t('addressHint')}" maxlength="500">${esc(ME.address)}</textarea></label>
          <fieldset><legend>${t('deliveryArea')}</legend><div class="opts">
            ${['inside', 'outside'].map((a) => `<label class="opt"><input type="radio" name="area" value="${a}" ${ME.area === a ? 'checked' : ''}><span><b>${esc(L(S, 'area_' + a))}</b><small>${money(S['delivery_' + a])}</small></span></label>`).join('')}
          </div></fieldset>
          <p class="err" id="pErr"></p><button class="btn primary">${t('save')}</button>
        </form>`;
      $('#pf').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        try {
          const r = await api('/api/account/profile', { method: 'PUT', body: { name: f.name.value, email: f.email.value, address: f.address.value, area: (f.querySelector('[name=area]:checked') || {}).value } });
          ME = r.customer; renderChrome(); toast(t('saved')); accountPage();
        } catch (ex) { $('#pErr').textContent = ex.message; }
      });
    } else {
      body.innerHTML = `<h1 class="title">${t('changePassword')}</h1>
        <form id="pwf" class="panel narrow-form" novalidate>
          <label>${t('currentPassword')}<input name="current" type="password" autocomplete="current-password"></label>
          <label>${t('newPassword')}<input name="password" type="password" autocomplete="new-password"></label>
          <label>${t('confirmPassword')}<input name="confirm" type="password" autocomplete="new-password"></label>
          <p class="err" id="pwErr"></p><button class="btn primary">${t('save')}</button>
        </form>`;
      $('#pwf').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        if (f.password.value.length < 6) return ($('#pwErr').textContent = t('errPassword'));
        if (f.password.value !== f.confirm.value) return ($('#pwErr').textContent = t('errMatch'));
        try { await api('/api/account/password', { method: 'POST', body: { current: f.current.value, password: f.password.value } }); f.reset(); $('#pwErr').textContent = ''; toast(t('saved')); } catch (ex) { $('#pwErr').textContent = ex.message; }
      });
    }
  } catch (ex) {
    if (ex.status === 401) { ME = null; renderChrome(); location.hash = '#/login'; return; }
    body.innerHTML = `<p class="err">${esc(ex.message)}</p>`;
  }
}

// ======================================================================
// Layout (header, footer, brand) & routing
// ======================================================================
// Social media icons: shown only for the links the admin filled in (Settings -> Social media)
const SOCIALS = [
  { key: 'facebook_url', name: 'Facebook', color: '#1877f2',
    svg: '<path fill="currentColor" d="M13.5 21v-7.5H16l.5-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21h3z"/>' },
  { key: 'instagram_url', name: 'Instagram', color: '#e1306c',
    svg: '<rect x="3.5" y="3.5" width="17" height="17" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/>' },
  { key: 'youtube_url', name: 'YouTube', color: '#ff0000',
    svg: '<path fill="currentColor" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z"/>' },
  { key: 'tiktok_url', name: 'TikTok', color: '#010101',
    svg: '<path fill="currentColor" d="M16.6 3h-3.2v12.2a2.7 2.7 0 1 1-2.7-2.7c.3 0 .5 0 .8.1V9.3a6 6 0 1 0 5.1 5.9V9.1A7.7 7.7 0 0 0 21 10.5V7.3a4.4 4.4 0 0 1-4.4-4.3z"/>' },
  { key: 'pinterest_url', name: 'Pinterest', color: '#e60023',
    svg: '<path fill="currentColor" d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.8-2.5.9 0 1.3.7 1.3 1.5 0 .9-.6 2.2-.9 3.4-.2 1 .5 1.9 1.6 1.9 1.9 0 3.3-2 3.3-4.9 0-2.6-1.9-4.4-4.5-4.4-3.1 0-4.9 2.3-4.9 4.7 0 .9.4 1.9.8 2.5.1.1.1.2.1.3l-.3 1.2c0 .2-.2.3-.4.2-1.4-.7-2.2-2.7-2.2-4.3 0-3.5 2.5-6.7 7.3-6.7 3.8 0 6.8 2.7 6.8 6.4 0 3.8-2.4 6.9-5.8 6.9-1.1 0-2.2-.6-2.6-1.3l-.7 2.7c-.3 1-1 2.2-1.4 3A10 10 0 1 0 12 2z"/>' },
  { key: 'threads_url', name: 'Threads', color: '#000000',
    svg: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M16.6 8.4C15.9 6.3 14.2 5 12 5c-3.6 0-6 2.9-6 7s2.4 7 6 7c2.9 0 5-1.6 5.4-4.1.4-2.6-1.5-4.4-4.6-4.4-2.1 0-3.4 1.1-3.4 2.4 0 1.4 1.2 2.2 2.6 2.2 2.4 0 3.4-1.8 3.4-4.4V12"/>' },
  { key: 'x_url', name: 'X', color: '#000000',
    svg: '<path fill="currentColor" d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/>' },
];
const socialList = () => SOCIALS.filter((s) => /^https:\/\//.test(S[s.key] || ''));
function socialLinks(extraClass = '') {
  const list = socialList();
  if (!list.length) return '';
  return `<div class="socials ${extraClass}">${list.map((s) => `<a href="${esc(S[s.key])}" target="_blank" rel="noopener me" title="${s.name}" aria-label="${s.name}" style="--sc:${s.color}"><svg viewBox="0 0 24 24" aria-hidden="true">${s.svg}</svg></a>`).join('')}</div>`;
}

const waHref = () => `https://wa.me/88${esc(S.whatsapp_number)}?text=${encodeURIComponent((lang === 'bn' ? 'হ্যালো ' : 'Hello ') + (L(S, 'shop_name') || ''))}`;
function renderChrome() {
  const shop = L(S, 'shop_name') || 'Shop';
  document.documentElement.lang = lang;
  document.title = shop;
  const color = applyBrand(S.brand_color);
  document.querySelector('meta[name=theme-color]').content = color;
  setFavicon(S.logo, shop.trim()[0], color);

  const ann = L(S, 'announcement');
  $('#announce').hidden = !ann;
  $('#announce').textContent = ann;

  $('#brand').innerHTML = S.logo
    ? `<span class="logo-wrap"><img src="/uploads/${esc(S.logo)}" alt="" class="logo-img"></span><span class="brand-name">${esc(shop)}</span>`
    : `<span class="logo">${esc(shop.trim()[0])}</span><span class="brand-name">${esc(shop)}</span>`;
  $('#nav').innerHTML = `<a href="#/" data-r="">${t('nav_home')}</a><a href="#/shop" data-r="shop">${t('nav_shop')}</a>
    ${CATS.slice(0, 3).map((c) => `<a href="#/c/${esc(c.slug)}" data-r="c/${esc(c.slug)}">${esc(L(c, 'name'))}</a>`).join('')}
    <a href="#/track" data-r="track">${t('track')}</a>`;
  $('#searchInput').placeholder = t('search');
  $('#langBtn').textContent = t('langBtn');
  $('#langBtn').title = t('langTitle');
  $('#wishBtn').innerHTML = `${ICON.heart}<span class="count js-wcount" hidden>0</span>`;
  $('#wishBtn').title = t('wishlist');
  $('#accountBtn').innerHTML = ME ? `<span class="avatar sm">${esc(ME.name.trim()[0] || '?').toUpperCase()}</span>` : ICON.user;
  $('#accountBtn').title = ME ? t('account') : t('login');
  $('#cartCount').classList.add('js-count');

  const wa = $('#waFloat');
  wa.hidden = !S.whatsapp_number;
  if (S.whatsapp_number) { wa.href = waHref(); wa.innerHTML = ICON.wa; wa.title = t('chatWhatsApp'); wa.setAttribute('aria-label', t('chatWhatsApp')); }

  $('#bottomNav').innerHTML = `
    <a href="#/" data-r="">${ICON.home}<span>${t('nav_home')}</span></a>
    <a href="#/shop" data-r="shop">${ICON.grid}<span>${t('nav_shop')}</span></a>
    <a href="#/wishlist" data-r="wishlist">${ICON.heart}<span>${t('wishlist')}</span><b class="count js-wcount" hidden></b></a>
    <button type="button" id="bnCart">${ICON.bag}<span>${t('cart')}</span><b class="count js-count" hidden></b></button>
    <a href="#/account" data-r="account">${ME ? `<span class="avatar xs">${esc(ME.name.trim()[0] || '?').toUpperCase()}</span>` : ICON.user}<span>${ME ? t('account') : t('login')}</span></a>`;
  $('#bnCart').addEventListener('click', openDrawer);

  $('#footer').innerHTML = `
    <div class="foot-brand"><a href="#/" class="brand">${$('#brand').innerHTML}</a><p class="muted">${esc(L(S, 'tagline'))}</p>
      ${socialList().length ? `<p class="foot-follow">${t('followUs')}</p>${socialLinks()}` : ''}</div>
    <div><h4>${t('nav_shop')}</h4><a href="#/shop">${t('allProducts')}</a><a href="#/sale">🔥 ${t('onSale')}</a>${CATS.map((c) => `<a href="#/c/${esc(c.slug)}">${esc(L(c, 'name'))}</a>`).join('')}</div>
    <div><h4>${t('help')}</h4><a href="#/track">${t('track')}</a><a href="#/account">${t('account')}</a><a href="#/wishlist">${t('wishlist')}</a><a href="#/cart">${t('cart')}</a></div>
    <div><h4>${t('contact')}</h4>${S.contact_phone ? `<a href="tel:${esc(S.contact_phone)}">📞 ${esc(S.contact_phone)}</a>` : ''}
      ${S.whatsapp_number ? `<a href="${waHref()}" target="_blank" rel="noopener">💬 WhatsApp</a>` : ''}
      ${S.contact_address ? `<p class="muted">📍 ${esc(S.contact_address)}</p>` : ''}
      <p class="pay-badges">${S.bkash_enabled ? '<span class="pb bk">bKash</span>' : ''}${S.cod_enabled ? `<span class="pb">💵 ${t('cod')}</span>` : ''}</p></div>`;
  $('#footBottom').innerHTML = `<span>© ${new Date().getFullYear()} ${esc(shop)}. ${t('rights')}.</span>`;
  updateCount();
  markNav();
}
function markNav() {
  const h = location.hash.replace(/^#\/?/, '');
  $$('[data-r]').forEach((a) => {
    const r = a.dataset.r;
    a.classList.toggle('on', r === '' ? h === '' : h === r || h.startsWith(r + '/'));
  });
}

async function route() {
  const parts = (location.hash.replace(/^#\/?/, '')).split('/').filter(Boolean).map(decodeURIComponent);
  window.scrollTo(0, 0);
  closeDrawer();
  clearPageTimers();
  markNav();
  document.title = L(S, 'shop_name') || 'Shop';
  if (parts[0] !== 'search') $('#searchInput').value = '';
  try {
    await renderPage(parts);
  } catch (e) {
    app.innerHTML = `<div class="wrap page"><div class="empty-box"><p>${esc(e.message)}</p><a href="#/" class="btn primary">${t('continueShopping')}</a></div></div>`;
  }
  initReveal();
}
async function renderPage(parts) {
  switch (parts[0]) {
      case undefined: return await home();
      case 'shop': return await shopPage(null, null, parts[1]);
      case 'sale': return await shopPage(null, null, null, true);
      case 'c': return await shopPage(parts[1] || '');
      case 'search': return await shopPage(null, parts[1] || '');
      case 'p': return await productPage(Number(parts[1]));
      case 'wishlist': return await wishlistPage();
      case 'cart': return await cartPage();
      case 'checkout': return await checkoutPage();
      case 'done': return donePage(parts[1]);
      case 'track': return trackPage(parts[1]);
      case 'login': return loginPage();
      case 'register': return registerPage();
      case 'account': return await accountPage(parts[1]);
      default: return await home();
  }
}

$('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('#searchInput').value.trim();
  location.hash = q ? '#/search/' + encodeURIComponent(q) : '#/shop';
});
$('#langBtn').addEventListener('click', () => {
  lang = lang === 'bn' ? 'en' : 'bn';
  localStorage.setItem('lang', lang);
  renderChrome();
  route();
});
window.addEventListener('hashchange', route);
// shadow on header when scrolling
window.addEventListener('scroll', () => $('#top').classList.toggle('scrolled', window.scrollY > 8), { passive: true });

(async function start() {
  try {
    let me;
    [S, CATS, me] = await Promise.all([api('/api/settings'), api('/api/categories'), api('/api/account/me').catch(() => ({}))]);
    ME = me.customer || null;
  } catch {
    app.innerHTML = '<div class="wrap page"><div class="empty-box"><p>Shop is offline. Please try again later. / দোকানটি এখন বন্ধ আছে।</p></div></div>';
    return;
  }
  renderChrome();
  route();
})();
