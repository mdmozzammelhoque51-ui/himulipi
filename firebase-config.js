/* হিমুলিপি Firebase কনফিগ — parent আসল config বসাবে।
   Firebase Console > Project settings > Your apps > Web app থেকে
   apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId
   নিয়ে নিচের null-এর জায়গায় object বসালেই সাইট Firestore থেকে
   কবিতা/সেটিংস পড়বে আর admin.html-এ Google লগইন চালু হবে।
   config না থাকলে সাইট poems.js-এর ডিফল্ট দিয়েই চলবে। */
window.HIMULIPI_FIREBASE_CONFIG = null;
window.HIMULIPI_ADMIN_EMAIL = "mdmozzammelhoque51@gmail.com";
