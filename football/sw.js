/* سينما الماتش · service worker
   وجوده بيخلي المتصفح يسمح بتثبيت الصفحة كتطبيق على الشاشة الرئيسية.
   مفيش تخزين مؤقت: كل حاجة بتيجي من الشبكة زي ما هي. */
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){ e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function(e){
  /* تمرير عادي للشبكة */
});
