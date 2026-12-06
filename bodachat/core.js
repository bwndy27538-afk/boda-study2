/* ==========================================================
   Boda Chat — core: i18n, icons, router, store, presence,
   matching queue, sound, helpers. Free public broker only.
   ========================================================== */
(function () {
  'use strict';
  var CFG = window.BD_CONFIG || { mqtt: { ns: 'bodachat/v1' } };
  var NS = CFG.mqtt.ns || 'bodachat/v1';
  var app = document.getElementById('app');
  var TOKEN = BD.deviceToken();

  /* ---------------- store ---------------- */
  var S = BD.loadProfile() || {};
  S.lang = S.lang || 'ar';
  S.theme = S.theme || 'gold';
  S.tags = S.tags || [];
  S.gems = S.gems == null ? 500 : S.gems;
  S.vip = S.vip || 0;
  S.xp = S.xp || 0;
  S.giftsSent = S.giftsSent || 0;
  S.giftsGot = S.giftsGot || 0;
  S.followers = S.followers || 0;
  S.following = S.following || 0;
  S.blocked = S.blocked || [];
  S.visitors = S.visitors || [];
  S.rooms = S.rooms || [];
  function save() { try { BD.saveProfile(S); } catch (e) {} }
  function xp(n) { S.xp = (S.xp || 0) + n; save(); }
  function level() { return Math.max(1, Math.floor(Math.sqrt((S.xp || 0) / 60)) + 1); }
  function levelProgress() {
    var l = level(), base = Math.pow(l - 1, 2) * 60, next = Math.pow(l, 2) * 60;
    return Math.min(100, Math.round(((S.xp - base) / Math.max(1, next - base)) * 100));
  }

  /* ---------------- i18n ---------------- */
  var AR = {
    home: 'الرئيسية', rooms: 'الغرف', moments: 'اللحظات', profile: 'حسابي', soul: 'لعبة الروح',
    ok: 'تمام', cancel: 'إلغاء', save: 'حفظ', close: 'إغلاق', send: 'إرسال', copy: 'نسخ',
    copied: 'اتنسخ', search: 'بحث', all: 'الكل', you: 'إنت', guest: 'ضيف', retry: 'جرب تاني',
    yes: 'أيوه', no: 'لأ', loading: 'لحظة…', tagline: 'صوت • روح • حكاية',
    setupTitle: 'اعمل حسابك في ثانية', setupSub: 'اسمك وصورتك وبس. مفيش إيميل ومفيش تسجيل.',
    photo: 'صورتك', name: 'اسمك', namePh: 'اكتب اسمك…', age: 'السن', gender: 'أنت',
    male: 'ولد', female: 'بنت', bio: 'نبذة عنك', bioPh: 'كلمتين عنك… بتحب إيه؟',
    tags: 'اهتماماتك', start: 'يلا نبدأ', needName: 'اكتب اسم من حرفين على الأقل',
    needAge: 'اكتب سنك', setupNote: 'مفيش حساب على سيرفر: بروفايلك على الجهاز ده ومربوط بمفتاحك.',
    hello: 'أهلاً', welcome: 'أهلاً بيك في Boda Chat', matchTitle: 'قابل روح جديدة',
    matchSub: 'دوس ونوصلك بحد دلوقتي — جهاز تاني حقيقي، مش محاكاة.',
    match: 'ابدأ المطابقة', voiceMatch: 'مطابقة صوتية', joinByCode: 'دخول بكود',
    onlineNow: 'متصلين دلوقتي', nobody: 'مفيش حد غيرك دلوقتي — ابعت اللينك لصاحبك وادخلوا سوا',
    looking: 'بندور على حد…', lookingSub: 'لو مفيش حد في الطابور، هنسيبك تكلم صاحبك بالكود.',
    nomatch: 'مفيش حد في الطابور دلوقتي — ابعت كود غرفة لصاحبك.',
    soulTitle: 'لعبة الروح', soulSub: '٣ دقايق كلام مجهول. لو الكلام مشي، تبقوا أصدقاء.',
    soulStart: 'ابدأ ٣ دقايق', keep: 'نكمل', next: 'اللي بعده', friends: 'بقينا أصدقاء',
    friendsDone: 'اتضفت لاصدقائك', timeUp: 'خلص الوقت', soulNobody: 'مفيش حد في الطابور — ابعت الكود لصاحبك وابدأوا سوا.',
    roomsSub: 'ادخل بكود أو اختار غرفة', code: 'كود الغرفة', enter: 'دخول', myRooms: 'غرفك',
    room: 'غرفة', host: 'المضيف', leave: 'خروج', share: 'لينك الغرفة', quiet: 'الغرفة هادية',
    quietSub: 'ابعت الكود لصاحبك — أول ما يدخل هتلاقوه هنا.', roomSettings: 'إعدادات الغرفة',
    roomName: 'اسم الغرفة', topic: 'الموضوع', bg: 'خلفية الغرفة', whoPost: 'مين يقدر يبعت',
    everyone: 'الكل', hostOnly: 'المضيف بس', saved: 'اتحفظ', sayHi: 'قل مرحباً…',
    seats: 'الكراسي', micOn: 'المايك شغال', micOff: 'المايك مقفول', tapSeat: 'دوس على كرسي فاضي عشان تاخده',
    gifts: 'الهدايا', gems: 'جواهر', notEnough: 'الجواهر مش كفاية', sentGift: 'اتبعتت',
    giftCatalog: 'كتالوج الهدايا', sendTo: 'ابعت لـ',
    vip: 'العضوية', vipSub: 'علامة ذهبية، هدايا أكبر، ودخول أولوية.', vipTiers: 'الباقات',
    buy: 'شحن', balance: 'رصيدك', perks: 'المميزات', demoPay: 'الشحن هنا تجريبي على الجهاز — مفيش دفع حقيقي.',
    level: 'المستوى', leaderboard: 'المتصدرين', wealth: 'الأغنى', charm: 'الأشهر', rank: 'الترتيب',
    followers: 'متابعين', following: 'يتابع', giftsReceived: 'هدايا وصلته', visitors: 'الزوار',
    block: 'حظر', unblock: 'إلغاء الحظر', report: 'بلّغ', reportQ: 'تبليغ عن ',
    reportBody: 'هيبعت آخر الرسايل بينك وبينه للمراجعة. متأكد؟', sentReview: 'اتبعت للمراجعة',
    blockedList: 'المحظورين', blockedEmpty: 'مفيش حد محظور', editProfile: 'تعديل البروفايل',
    settings: 'الإعدادات', key: 'مفتاح جهازك', copyKey: 'نسخ المفتاح',
    keyNote: 'المفتاح ده هو حسابك: كل حاجة عملتها متخزنة عليه. على جهاز تاني الصقه وترجعلك.',
    language: 'اللغة', theme: 'لون التطبيق', privacy: 'الخصوصية', install: 'ثبّت التطبيق',
    installNote: 'بيتثبت زي أي تطبيق من المتصفح، وبيشتغل بدون نت بعد أول فتحة.',
    about: 'عن التطبيق', aboutBody: 'تصميم أصلي بالكامل. الرسايل بتتشفّر على جهازك قبل ما تطلع للوسيط. البنية كلها على وسيط عام مجاني، فمش مخصصة لكلام حساس — التحكم في الوصول محتاج سيرفر حقيقي.',
    newPost: 'اكتب حاجة للناس…', post: 'نشر', like: 'إعجاب', comment: 'تعليق',
    noPosts: 'مفيش لحظات لسه', noPostsSub: 'أول بوست هنا بيظهر لكل اللي فاتح التطبيق.',
    dm: 'الرسايل', dmSub: 'كلام فردي بينك وبين حد', startChat: 'ابدأ كلام مع حد بمفتاحه',
    peerKey: 'مفتاح الطرف التاني', open: 'افتح المحادثة', people: 'الناس اللي قابلتهم',
    noPeople: 'لسه مفيش حد — ادخل غرفة وأي حد يبعت رسالة هيتضاف هنا.',
    writeMsg: 'اكتب رسالة…', dmEmpty: 'ابدأ الكلام', dmEmptySub: 'أول رسالة بتوصل له لو التطبيق فاتح عنده.',
    notif: 'التنبيهات', notifEmpty: 'مفيش تنبيهات', searchTitle: 'بحث',
    searchPh: 'اسم أو مفتاح جهاز…', searchEmpty: 'مفيش نتايج',
    visitorsEmpty: 'مفيش زوار لسه', blocked: 'محظور', blockedYou: 'مفتاحك مقفول',
    blockedBody: 'اتقفل بعد مراجعة بلاغ على السلوك.', support: 'لو ده غلط، ابعت مفتاحك للدعم:',
    keyBad: 'المفتاح مش صح', yourKey: 'ده مفتاحك إنت', noBio: 'مفيش نبذة',
    photoSaved: 'الصورة اتحفظت', removed: 'اتشال', needTwo: 'حرفين على الأقل',
    reportSent: 'اتبعت', follow: 'متابعة', unfollow: 'إلغاء المتابعة', gift: 'هدية',
    online: 'متصل', offline: 'مقفول', joined: 'دخل', left: 'خرج', roomFull: 'الغرفة مليانة',
    seatTaken: 'الكرسي مشغول', holdSeat: 'خد الكرسي', micReq: 'المايك محتاج إذن', installNow: 'ثبّته',
    iosInstall: 'سفاري: مشاركة ← إضافة للشاشة الرئيسية', browserInstall: 'من قائمة المتصفح اختار "تثبيت التطبيق"',
    cleared: 'اتمسح', newBadge: 'جديد', sendGift: 'ابعت', pickPhoto: 'اختار صورة',
    myLevel: 'مستواك', nextLevel: 'للمستوى اللي بعده', joinedRoom: 'دخل الغرفة'
  };
  var EN = {
    home: 'Home', rooms: 'Rooms', moments: 'Moments', profile: 'Profile', soul: 'Soul game',
    ok: 'OK', cancel: 'Cancel', save: 'Save', close: 'Close', send: 'Send', copy: 'Copy',
    copied: 'Copied', search: 'Search', all: 'All', you: 'You', guest: 'Guest', retry: 'Retry',
    yes: 'Yes', no: 'No', loading: 'One moment…', tagline: 'VOICE • SOUL • STORY',
    setupTitle: 'Set up in a second', setupSub: 'Your name and photo. No email, no signup.',
    photo: 'Your photo', name: 'Your name', namePh: 'Type your name…', age: 'Age', gender: 'You are',
    male: 'Male', female: 'Female', bio: 'About you', bioPh: 'Two lines about you…',
    tags: 'Interests', start: "Let's start", needName: 'At least two characters',
    needAge: 'Enter your age', setupNote: 'No server account: your profile lives on this device, tied to your key.',
    hello: 'Hello', welcome: 'Welcome to Boda Chat', matchTitle: 'Meet a new soul',
    matchSub: 'Tap and we connect you now — a real other device, not a simulation.',
    match: 'Start matching', voiceMatch: 'Voice match', joinByCode: 'Join by code',
    onlineNow: 'Online now', nobody: 'Nobody else right now — send the link to a friend and join together',
    looking: 'Looking for someone…', lookingSub: 'If nobody is queuing, you can still meet a friend with a room code.',
    nomatch: 'Nobody in the queue — send a room code to a friend.',
    soulTitle: 'Soul game', soulSub: 'Three anonymous minutes. If it flows, you stay friends.',
    soulStart: 'Start 3 minutes', keep: 'Keep going', next: 'Next one', friends: 'Be friends',
    friendsDone: 'Added to your friends', timeUp: 'Time is up', soulNobody: 'Nobody in the queue — send the code and start together.',
    roomsSub: 'Join by code or pick a room', code: 'Room code', enter: 'Enter', myRooms: 'Your rooms',
    room: 'Room', host: 'Host', leave: 'Leave', share: 'Room link', quiet: 'The room is quiet',
    quietSub: 'Send the code to a friend — they show up here the moment they join.', roomSettings: 'Room settings',
    roomName: 'Room name', topic: 'Topic', bg: 'Room background', whoPost: 'Who can post',
    everyone: 'Everyone', hostOnly: 'Host only', saved: 'Saved', sayHi: 'Say hello…',
    seats: 'Seats', micOn: 'Mic on', micOff: 'Mic off', tapSeat: 'Tap an empty seat to take it',
    gifts: 'Gifts', gems: 'gems', notEnough: 'Not enough gems', sentGift: 'Sent',
    giftCatalog: 'Gift catalogue', sendTo: 'Send to',
    vip: 'VIP', vipSub: 'Golden badge, bigger gifts, priority entry.', vipTiers: 'Tiers',
    buy: 'Top up', balance: 'Balance', perks: 'Perks', demoPay: 'Top-ups here are demo only — no real payment.',
    level: 'Level', leaderboard: 'Leaderboards', wealth: 'Wealth', charm: 'Charm', rank: 'Rank',
    followers: 'followers', following: 'following', giftsReceived: 'Gifts received', visitors: 'Visitors',
    block: 'Block', unblock: 'Unblock', report: 'Report', reportQ: 'Report ',
    reportBody: 'The last messages between you two go to review. Sure?', sentReview: 'Sent for review',
    blockedList: 'Blocked list', blockedEmpty: 'Nobody blocked', editProfile: 'Edit profile',
    settings: 'Settings', key: 'Your device key', copyKey: 'Copy key',
    keyNote: 'This key is your account: everything you did lives on it. Paste it on another device to get it back.',
    language: 'Language', theme: 'App colour', privacy: 'Privacy', install: 'Install app',
    installNote: 'Installs like an app from the browser, and works offline after the first visit.',
    about: 'About', aboutBody: 'Fully original design. Messages are encrypted on your device before they reach the broker. It still runs on a free public broker, so it is not for sensitive conversations — access control needs a real backend.',
    newPost: 'Write something…', post: 'Post', like: 'Like', comment: 'Comment',
    noPosts: 'No moments yet', noPostsSub: 'The first post shows up for everyone with the app open.',
    dm: 'Messages', dmSub: 'One-to-one, just you two', startChat: 'Start a chat with a key',
    peerKey: 'Their device key', open: 'Open chat', people: 'People you met',
    noPeople: 'Nobody yet — join a room and anyone who posts is added here.',
    writeMsg: 'Write a message…', dmEmpty: 'Say hello', dmEmptySub: 'Your first message lands as soon as they have the app open.',
    notif: 'Notifications', notifEmpty: 'No notifications', searchTitle: 'Search',
    searchPh: 'Name or device key…', searchEmpty: 'No results',
    visitorsEmpty: 'No visitors yet', blocked: 'Blocked', blockedYou: 'Your key is blocked',
    blockedBody: 'Blocked after a behaviour report was reviewed.', support: 'If this is wrong, send your key to support:',
    keyBad: 'That key is not valid', yourKey: 'That is your own key', noBio: 'No bio',
    photoSaved: 'Photo saved', removed: 'Removed', needTwo: 'Two characters minimum',
    reportSent: 'Sent', follow: 'Follow', unfollow: 'Unfollow', gift: 'Gift',
    online: 'Online', offline: 'Offline', joined: 'joined', left: 'left', roomFull: 'Room is full',
    seatTaken: 'Seat taken', holdSeat: 'Take seat', micReq: 'Mic needs permission', installNow: 'Install',
    iosInstall: 'Safari: Share → Add to Home Screen', browserInstall: 'Browser menu → Install app',
    cleared: 'Cleared', newBadge: 'new', sendGift: 'Send', pickPhoto: 'Pick a photo',
    myLevel: 'Your level', nextLevel: 'to the next level', joinedRoom: 'joined the room'
  };
  function t(k) { var d = S.lang === 'en' ? EN : AR; return d[k] != null ? d[k] : (AR[k] != null ? AR[k] : k); }

  /* ---------------- icons ---------------- */
  var P = {
    home:'<path d="M4 11.2 12 4.5l8 6.7V20a1 1 0 0 1-1 1h-4.6v-5.2H9.6V21H5a1 1 0 0 1-1-1z"/>',
    mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"/>',
    micOff:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7M4 3l16 18"/>',
    spark:'<path d="M12 3l2 5.6L19.6 10 14 12l-2 5.6L10 12 4.4 10 10 8.6z"/>',
    user:'<circle cx="12" cy="8.3" r="3.6"/><path d="M4.8 20.2a7.2 7.2 0 0 1 14.4 0"/>',
    users:'<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.6a5.5 5.5 0 0 1 11 0"/><path d="M16 5.6a3.2 3.2 0 0 1 0 6.2M17.5 14.4a5 5 0 0 1 3 4.6"/>',
    heart:'<path d="M12 20s-7.2-4.6-7.2-9.3A4 4 0 0 1 12 8.1a4 4 0 0 1 7.2 2.6C19.2 15.4 12 20 12 20z"/>',
    comment:'<path d="M4 5.5h16v10H9.6L5.6 19v-3.5H4z"/>',
    gift:'<rect x="4" y="9.5" width="16" height="10.5" rx="1.8"/><path d="M4 13.6h16M12 9.5V20M12 9.5C10 9.5 7.6 8.8 7.6 6.6A2.1 2.1 0 0 1 12 6a2.1 2.1 0 0 1 4.4.6c0 2.2-2.4 2.9-4.4 2.9z"/>',
    crown:'<path d="M3.5 8.5 7 13l5-7 5 7 3.5-4.5V19h-17z"/>',
    gem:'<path d="M8 3h8l4 6-8 12L4 9z"/><path d="M4 9h16M12 3v18"/>',
    phone:'<path d="M6.5 3.5h3l1.6 4-2 1.4a12 12 0 0 0 6 6l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"/>',
    camera:'<rect x="3.5" y="7" width="17" height="12.5" rx="2.4"/><circle cx="12" cy="13.2" r="3.4"/><path d="M8.5 7l1.4-2.4h4.2L15.5 7"/>',
    flag:'<path d="M6 21V4h11l-2 4 2 4H6"/>',
    back:'<path d="M14.5 5 8 12l6.5 7"/>',
    fwd:'<path d="M9.5 5 16 12l-6.5 7"/>',
    gear:'<circle cx="12" cy="12" r="3.1"/><path d="M12 3.5v2.2M12 18.3v2.2M4.8 12H7M17 12h2.2M6.9 6.9 8.5 8.5M15.5 15.5l1.6 1.6M17.1 6.9 15.5 8.5M8.5 15.5 6.9 17.1"/>',
    send:'<path d="M4 11.8 20 4l-6.2 16-2.4-6.4z"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    check:'<path d="M5 12.5 10 17.5 19 7"/>',
    close:'<path d="M6 6l12 12M18 6 6 18"/>',
    copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/>',
    globe:'<circle cx="12" cy="12" r="8.2"/><path d="M4 12h16M12 4c2.4 2.4 2.4 13.6 0 16M12 4c-2.4 2.4-2.4 13.6 0 16"/>',
    palette:'<circle cx="12" cy="12" r="8.2"/><circle cx="9.2" cy="10" r="1.1"/><circle cx="14.8" cy="10" r="1.1"/><circle cx="9.8" cy="14.8" r="1.1"/>',
    door:'<path d="M14 4H7a1 1 0 0 0-1 1v15h8"/><path d="M16.5 12H11M14 9l3 3-3 3"/>',
    moon:'<path d="M15.6 3.6a8.6 8.6 0 1 0 4.8 13.2A9.6 9.6 0 0 1 15.6 3.6z"/>',
    lock:'<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    bolt:'<path d="M13 3 6 13h4l-1 8 7-10h-4z"/>',
    star:'<path d="M12 4l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4L4.2 9.7l5.4-.8z"/>',
    bell:'<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2H5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    search:'<circle cx="11" cy="11" r="6.4"/><path d="M16 16l4 4"/>',
    eye:'<path d="M2.8 12S6 6.4 12 6.4 21.2 12 21.2 12 18 17.6 12 17.6 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/>',
    trophy:'<path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M8 5H5.5a2.5 2.5 0 0 0 2.5 4M16 5h2.5a2.5 2.5 0 0 1-2.5 4M12 12v4M9 20h6M10 16h4l.6 4H9.4z"/>',
    seat:'<rect x="6" y="3.5" width="12" height="12" rx="3"/><path d="M6 15.5V21M18 15.5V21M9 8h6"/>',
    image:'<rect x="3.5" y="5" width="17" height="14" rx="2.4"/><circle cx="9" cy="10.4" r="1.6"/><path d="M4.5 17l4.6-4.4 3.2 3 2.6-2.2 4.6 4"/>',
    rocket:'<path d="M12 3c3.4 1.6 5 4.6 5 8 0 2-.7 3.7-1.8 5H8.8C7.7 14.7 7 13 7 11c0-3.4 1.6-6.4 5-8z"/><circle cx="12" cy="10" r="1.6"/><path d="M9 16l-2 5 3.4-2M15 16l2 5-3.4-2"/>',
    rose:'<path d="M12 4.4a3 3 0 0 1 3 3 3 3 0 0 1-1.3 2.4c1.5.4 2.5 1.6 2.5 2.9a3.2 3.2 0 0 1-6.4 0c0-1.3 1-2.5 2.5-2.9A3 3 0 0 1 9 7.4a3 3 0 0 1 3-3z"/><path d="M12 13v7M12 16.4c-2.1 0-3.3-1-3.9-2.1M12 18c1.8 0 2.9-.8 3.5-1.8"/>',
    diamond:'<path d="M12 3.5 19 9l-7 11.5L5 9z"/><path d="M5 9h14"/>',
    coffee:'<path d="M5 8h11v6a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z"/><path d="M16 9h1.8a2.6 2.6 0 0 1 0 5.2H16M4 21h13"/>',
    music:'<circle cx="7" cy="17" r="2.6"/><circle cx="17" cy="15" r="2.6"/><path d="M9.6 17V7l10-2v10"/>'
  };
  function ic(n, s, cls) {
    var d = P[n] || P.spark;
    return '<svg class="bi ' + (cls || '') + '" viewBox="0 0 24 24" width="' + (s || 22) + '" height="' + (s || 22) +
      '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  }
  function logo(s) {
    s = s || 96;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 120 120" fill="none" class="mark">' +
      '<defs><linearGradient id="bdlg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6dd"/>' +
      '<stop offset=".45" stop-color="#f2c96b"/><stop offset="1" stop-color="#c98f2e"/></linearGradient></defs>' +
      '<circle cx="60" cy="60" r="53" stroke="url(#bdlg)" stroke-width="1.4" opacity=".5"/>' +
      '<path d="M60 26c4 12 10 18 22 22-12 4-18 10-22 22-4-12-10-18-22-22 12-4 18-10 22-22z" fill="url(#bdlg)"/>' +
      '<path d="M82 73c2.2 6.4 5.4 9.6 11.8 11.8-6.4 2.2-9.6 5.4-11.8 11.8-2.2-6.4-5.4-9.6-11.8-11.8 6.4-2.2 9.6-5.4 11.8-11.8z" fill="url(#bdlg)" opacity=".8"/></svg>';
  }

  /* ---------------- helpers ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = (h * 16777619) >>> 0; } return h.toString(36); }
  var COLS = [['#f6d79a','#d9a441'],['#ff8fb0','#a92c62'],['#a98bff','#4a2a9e'],['#6ee6d6','#1a7d74'],['#ffb488','#c2532a'],['#8fc4ff','#2a5fa8']];
  function colOf(id) { return COLS[parseInt(hash(String(id || 'x')).slice(-2), 36) % COLS.length]; }
  function av(id, name, size, photo, extra) {
    var c = colOf(id || name);
    var st = 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * .36) + 'px;' +
      'background-image:' + (photo ? 'url(' + photo + ')' : 'linear-gradient(135deg,' + c[0] + ',' + c[1] + ')') + ';' + (extra || '');
    return '<span class="av" style="' + st + '">' + (photo ? '' : esc((name || '؟').slice(0, 1))) + '</span>';
  }

  /* ---------------- profiles (encrypted photo + bio) ---------------- */
  var PROFS = {}, profHooks = [];
  function prof(id) { return PROFS[id] || null; }
  function avp(id, name, size, extra) {
    var p = PROFS[id];
    return av(id, name, size, p && p.photo, extra);
  }
  function onProfiles(fn) { if (typeof fn === 'function') profHooks.push(fn); }
  function fireProfiles() { profHooks.forEach(function (f) { try { f(); } catch (e) {} }); }
  function pushProfile() {
    if (!S.name) return;
    BD.publish(NS + '/profile/' + TOKEN, { name: S.name, bio: S.bio || '', photo: S.photo || null, lvl: level(), ts: Date.now() }, { retain: true });
  }
  function watchProfiles() {
    BD.subscribe(NS + '/profile/#', function (topic, txt) {
      var id = String(topic).split('/').pop(); if (!id) return;
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.name) { PROFS[id] = m; fireProfiles(); }
    });
  }
  function when(ts) {
    if (!ts) return '';
    var d = Math.floor((Date.now() - ts) / 60000), en = S.lang === 'en';
    if (d < 1) return en ? 'now' : 'دلوقتي';
    if (d < 60) return en ? d + 'm' : 'من ' + d + ' د';
    if (d < 1440) return en ? Math.floor(d / 60) + 'h' : 'من ' + Math.floor(d / 60) + ' س';
    return en ? Math.floor(d / 1440) + 'd' : 'من ' + Math.floor(d / 1440) + ' ي';
  }
  var toastEl = document.getElementById('toast');
  function toast(m) {
    if (!toastEl) return;
    toastEl.textContent = m; toastEl.classList.add('show');
    clearTimeout(window.__tt); window.__tt = setTimeout(function () { toastEl.classList.remove('show'); }, 2100);
  }
  function copy(txt) {
    try { navigator.clipboard.writeText(txt); toast(t('copied')); }
    catch (e) {
      var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta);
      ta.select(); try { document.execCommand('copy'); toast(t('copied')); } catch (x) { toast(txt); }
      ta.remove();
    }
  }
  var AC = null;
  function tone(f, dur, type, vol) {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      if (!AC) AC = new C();
      if (AC.state === 'suspended') AC.resume();
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.value = f || 660; g.gain.value = vol || .05;
      o.connect(g); g.connect(AC.destination); o.start();
      g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + (dur || .14));
      o.stop(AC.currentTime + (dur || .14) + .02);
    } catch (e) {}
  }
  function shrink(file, max, q) {
    return new Promise(function (res) {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var sc = Math.min(1, max / Math.max(img.width, img.height));
          var cv = document.createElement('canvas');
          cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          res(cv.toDataURL('image/jpeg', q));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function pickImage(max, q, camera) {
    return new Promise(function (res) {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*';
      if (camera) inp.setAttribute('capture', 'environment');
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0];
        if (!f) { res(null); return; }
        shrink(f, max, q).then(res);
      });
      inp.click();
    });
  }

  /* ---------------- theme ---------------- */
  var THEMES = { gold: ['#f2c96b', '#d9a441'], rose: ['#ff9ab8', '#e05b86'], mint: ['#8ff0d8', '#38d6c4'], ice: ['#bcd7ff', '#6b9cff'] };
  function applyTheme() {
    var th = THEMES[S.theme] || THEMES.gold;
    document.documentElement.style.setProperty('--gold', th[0]);
    document.documentElement.style.setProperty('--gold-2', th[1]);
    document.documentElement.dir = S.lang === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = S.lang;
  }

  /* ---------------- presence ---------------- */
  var online = {}, presOff = null, painters = [];
  function beat() {
    if (!S.name) return;
    BD.publish(NS + '/presence/' + TOKEN, { name: S.name, age: S.age || null, gender: S.gender || '',
      lvl: level(), vip: S.vip, photo: S.photo ? 1 : 0, ts: Date.now() }, { retain: true });
  }
  function watchPresence() {
    if (presOff) return;
    presOff = BD.subscribe(NS + '/presence/#', function (topic, txt) {
      var id = String(topic).split('/').pop();
      if (!id || id === TOKEN) return;
      if (!txt) { delete online[id]; return; }
      try { var m = JSON.parse(txt); if (m && m.ts) { online[id] = m; } } catch (e) {}
    });
  }
  function livePeople() {
    var now = Date.now(), out = [];
    Object.keys(online).forEach(function (k) {
      var d = online[k];
      if (d && now - d.ts < 95000) out.push({ id: k, d: d });
    });
    return out.sort(function (a, b) { return b.d.ts - a.d.ts; });
  }
  function onPresence(fn) { painters.push(fn); }
  function paintPresence() { painters.forEach(function (f) { try { f(); } catch (e) {} }); }
  setInterval(function () { paintPresence(); }, 20000);

  /* ---------------- data: gifts, vip ---------------- */
  var GIFTS = [
    { id: 'rose', n: ['وردة', 'Rose'], p: 5, ic: 'rose' },
    { id: 'gem', n: ['جوهرة', 'Gem'], p: 20, ic: 'diamond' },
    { id: 'crown', n: ['تاج', 'Crown'], p: 60, ic: 'crown' },
    { id: 'rocket', n: ['صاروخ', 'Rocket'], p: 120, ic: 'rocket' },
    { id: 'moon', n: ['قمر', 'Moon'], p: 200, ic: 'moon' },
    { id: 'star', n: ['نجمة', 'Star'], p: 300, ic: 'star' }
  ];
  var VIP = [
    { t: 1, n: ['فضي', 'Silver'], p: 500, perks: [['badge', 'علامة فضية', 'Silver badge']] },
    { t: 2, n: ['ذهبي', 'Gold'], p: 1500, perks: [['crown', 'علامة ذهبية', 'Golden badge'], ['gift', 'هدايا أكبر', 'Bigger gifts']] },
    { t: 3, n: ['ملكي', 'Royal'], p: 4000, perks: [['crown', 'دخول أولوية', 'Priority entry'], ['bolt', 'إطار متحرك', 'Animated frame']] }
  ];

  /* ---------------- router ---------------- */
  var SCREENS = {}, cur = null, stack = [];
  function go(name, opts, isBack) {
    var f = SCREENS[name];
    if (!f) { toast('missing: ' + name); return; }
    var built = f(opts || {});
    if (cur) {
      var old = cur.el;
      old.classList.add('out');
      setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 250);
      if (!isBack) stack.push(cur.name);
    }
    app.appendChild(built.el);
    cur = { name: name, el: built.el };
    painters.length = 0;
    if (built.mount) setTimeout(function () { built.mount(); }, 16);
    paintPresence();
  }
  function back() { var p = stack.pop(); go(p || 'home', {}, true); }

  /* ---------------- matching queue ---------------- */
  var qOff = null, qTimer = null, qEl = null;
  function endQueue(silent) {
    if (qOff) { try { qOff(); } catch (e) {} qOff = null; }
    clearTimeout(qTimer);
    BD.publish(NS + '/queue/' + TOKEN, '', { retain: true });
    if (qEl && qEl.parentNode) qEl.parentNode.removeChild(qEl);
    qEl = null;
    if (!silent) tone(420, .12, 'sine', .05);
  }
  function startMatch(kind) {
    if (!S.name) { go('setup'); return; }
    endQueue(true);
    kind = kind || 'text';
    qEl = document.createElement('div');
    qEl.className = 'queue';
    qEl.innerHTML = '<div><div class="ring"><i></i><i></i><i></i>' + ic(kind === 'voice' ? 'phone' : 'spark', 46) + '</div>' +
      '<h3 class="gold">' + esc(t('looking')) + '</h3><p>' + esc(t('lookingSub')) + '</p>' +
      '<button class="btn ghost" id="qc" style="max-width:210px;margin:0 auto">' + esc(t('cancel')) + '</button></div>';
    document.body.appendChild(qEl);
    qEl.querySelector('#qc').addEventListener('click', function () { endQueue(); });
    tone(600, .18, 'sine', .05);
    BD.publish(NS + '/queue/' + TOKEN, { ts: Date.now(), name: S.name, gender: S.gender || '', kind: kind, lvl: level() }, { retain: true });
    qOff = BD.subscribe(NS + '/queue/#', function (topic, txt) {
      var id = String(topic).split('/').pop();
      if (!id || id === TOKEN || !txt) return;
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (!m || !m.ts || Date.now() - m.ts > 30000 || (m.kind || 'text') !== kind) return;
      var code = 'M' + hash([TOKEN, id].sort().join('|')).slice(0, 6).toUpperCase();
      var peer = { id: id, name: m.name, gender: m.gender };
      endQueue(true);
      tone(880, .2, 'triangle', .07);
      go(kind === 'soul' ? 'soul' : 'room', { code: code, matched: true, peer: peer });
    });
    qTimer = setTimeout(function () { endQueue(); toast(t('nomatch')); }, 45000);
  }

  /* ---------------- effects ---------------- */
  function burst(x, y) {
    var w = document.createElement('div');
    w.className = 'burst'; w.style.left = x + 'px'; w.style.top = y + 'px';
    for (var i = 0; i < 16; i++) {
      var s = document.createElement('i');
      var a = (Math.PI * 2 * i) / 16, r = 46 + Math.random() * 78;
      s.style.setProperty('--dx', Math.cos(a) * r + 'px');
      s.style.setProperty('--dy', Math.sin(a) * r + 'px');
      s.style.background = i % 3 === 0 ? '#ff5c8a' : (i % 3 === 1 ? '#f2c96b' : '#38d6c4');
      s.style.animationDelay = (i * 11) + 'ms';
      w.appendChild(s);
    }
    document.body.appendChild(w);
    setTimeout(function () { w.remove(); }, 1200);
  }
  function flyGift(icon, x, y, size) {
    var g = document.createElement('div');
    g.className = 'flygift';
    g.style.left = (x - 24) + 'px'; g.style.top = (y - 60) + 'px';
    g.innerHTML = ic(icon || 'gift', size || 52);
    document.body.appendChild(g);
    setTimeout(function () { g.remove(); }, 1700);
  }

  window.BDC = {
    S: S, save: save, t: t, ic: ic, logo: logo, esc: esc, av: av, when: when, toast: toast,
    copy: copy, tone: tone, shrink: shrink, pickImage: pickImage, applyTheme: applyTheme,
    THEMES: THEMES, GIFTS: GIFTS, VIP: VIP, NS: NS, TOKEN: TOKEN, SCREENS: SCREENS,
    go: go, back: back, startMatch: startMatch, endQueue: endQueue,
    beat: beat, watchPresence: watchPresence, livePeople: livePeople, onPresence: onPresence,
    level: level, levelProgress: levelProgress, xp: xp, hash: hash, colOf: colOf,
    burst: burst, flyGift: flyGift, app: app,
    avp: avp, prof: prof, pushProfile: pushProfile, watchProfiles: watchProfiles, onProfiles: onProfiles
  };

  /* boot: profiles + avatar taps */
  watchProfiles();
  setTimeout(pushProfile, 1200);
  document.addEventListener('click', function (e) {
    var t2 = e.target && e.target.closest ? e.target.closest('[data-uid]') : null;
    if (!t2) return;
    var uid = t2.getAttribute('data-uid');
    if (!uid || uid === TOKEN) return;
    e.preventDefault(); e.stopPropagation();
    go('user', { id: uid, name: t2.getAttribute('data-name') || '' });
  }, true);
})();
