export const lang = ["hi", "bn"].includes(localStorage.locale)
  ? localStorage.locale
  : "en";
const dict = new Map(
  `Give blood.|रक्तदान करें।|রক্ত দিন।
Stay connected.|जुड़े रहें।|পাশে থাকুন।
Join as a donor, decide when you’re available and respond to requests shared by people you trust.|दाता बनें, अपनी उपलब्धता चुनें और भरोसेमंद लोगों के अनुरोधों का जवाब दें।|দাতা হিসেবে নাম লেখান, নিজের সময় বাছুন এবং পরিচিতদের অনুরোধে সাড়া দিন।
Need blood urgently?|तुरंत रक्त चाहिए?|জরুরি রক্ত দরকার?
Call the hospital first. Share a request with your contacts while you arrange help.|पहले अस्पताल को फोन करें। साथ ही अपने परिचितों से मदद माँगें।|আগে হাসপাতালে ফোন করুন। পাশাপাশি পরিচিতদের সাহায্য চান।
Blood centre directory|रक्त केंद्र सूची|রক্তকেন্দ্রের তালিকা
Who can I call?|कहाँ फोन करूँ?|কোথায় ফোন করব?
Directory entries|सूची में केंद्र|তালিকাভুক্ত কেন্দ্র
Published phone numbers|प्रकाशित फ़ोन नंबर|প্রকাশিত ফোন নম্বর
Cities with direct calls|सीधे कॉल वाले शहर|সরাসরি ফোনের শহর
Community calendar · Demo|कार्यक्रम · डेमो|কর্মসূচি · নমুনা
Explore sample events. Confirm real donation visits with a centre.|नमूना शिविर देखें। वास्तविक दौरे के लिए केंद्र से पुष्टि करें।|নমুনা শিবির দেখুন। যাওয়ার আগে কেন্দ্রের সঙ্গে যোগাযোগ করুন।
Explore demo camps →|डेमो शिविर देखें →|নমুনা শিবির দেখুন →
From a request to a response|अनुरोध से जवाब तक|অনুরোধ থেকে উত্তর
Request blood|रक्त माँगें|রক্তের অনুরোধ
Choose a group, component, city and time frame.|समूह, घटक, शहर और समय चुनें।|গ্রুপ, উপাদান, শহর ও সময় বাছুন।
Coordinate calls|कॉल बाँटें|ফোনের কাজ ভাগ করুন
Split calls with family and keep track of replies.|परिवार के साथ कॉल बाँटें और जवाब दर्ज करें।|পরিবারের সঙ্গে ফোনের কাজ ভাগ করুন ও উত্তর লিখুন।
Respond as a donor|दाता के रूप में जवाब दें|দাতা হিসেবে সাড়া দিন
Open a shared link, check the details and offer to help.|लिंक खोलें, विवरण जाँचें और मदद की पेशकश करें।|লিংক খুলে তথ্য যাচাই করে সাহায্যের প্রস্তাব দিন।
Before you donate|रक्तदान से पहले|রক্তদানের আগে
Donation readiness|रक्तदान की तैयारी|রক্তদানের প্রস্তুতি
Answers stay on this page. A centre makes the final decision.|जवाब इसी पेज पर रहते हैं। अंतिम निर्णय केंद्र का है।|উত্তর এই পাতাতেই থাকে। চূড়ান্ত সিদ্ধান্ত কেন্দ্রের।
Have you checked when you can next donate?|क्या आपने पता किया है कि अगली बार कब दान कर सकते हैं?|আবার কবে রক্ত দিতে পারবেন জেনেছেন কি?
Speak to a centre first|पहले केंद्र से बात करें|আগে কেন্দ্রে কথা বলুন
Next step · Centre screening|अगला चरण · केंद्र पर जाँच|পরবর্তী ধাপ · কেন্দ্রে পরীক্ষা
Questions families ask|परिवारों के सवाल|পরিবারের প্রশ্ন
Manage a centre or camp?|केंद्र या शिविर चलाते हैं?|কেন্দ্র বা শিবির পরিচালনা করেন?
Open demo workspace →|डेमो खोलें →|নমুনা দেখুন →
Request blood →|रक्त माँगें →|রক্তের অনুরোধ →
Need blood?|रक्त चाहिए?|রক্ত দরকার?
Want to help?|मदद करना चाहते हैं?|সাহায্য করতে চান?
Ask your community for help or register to donate.|अपने समुदाय से मदद माँगें या रक्तदान के लिए पंजीकरण करें।|পরিচিতদের সাহায্য চান বা রক্তদাতা হিসেবে নাম লেখান।
Find a blood centre →|रक्त केंद्र खोजें →|রক্তকেন্দ্র খুঁজুন →
For emergencies, call your hospital directly. Do not wait for a donor response.|आपात स्थिति में सीधे अस्पताल को कॉल करें। दाता के जवाब का इंतज़ार न करें।|জরুরি অবস্থায় সরাসরি হাসপাতালে ফোন করুন। দাতার উত্তরের অপেক্ষা করবেন না।
Centres|केंद्र|কেন্দ্র
Plan a visit|केंद्र जाएँ|কেন্দ্রে যান
My donor profile|मेरी दाता प्रोफ़ाइल|আমার দাতা প্রোফাইল
Only your group, area and preferences are saved. No phone number or home address is shared.|सिर्फ रक्त समूह, क्षेत्र और पसंद सहेजते हैं। फ़ोन या घर का पता साझा नहीं होता।|শুধু গ্রুপ, এলাকা ও পছন্দ রাখা হয়। ফোন বা ঠিকানা শেয়ার হয় না।
1 · Your blood group|1 · आपका रक्त समूह|১ · রক্তের গ্রুপ
2 · Where can you donate?|2 · कहाँ रक्तदान कर सकते हैं?|২ · কোথায় রক্ত দিতে পারবেন?
3 · Readiness|3 · तैयारी|৩ · প্রস্তুতি
4 · How would you like to reply?|4 · कैसे जवाब देना चाहेंगे?|৪ · কীভাবে উত্তর দিতে চান?
Are you 18 or older?|क्या आप 18 वर्ष या उससे अधिक हैं?|আপনার বয়স কি ১৮ বা বেশি?
Have you checked your donation interval with a centre?|क्या आपने दान के बीच का अंतराल केंद्र से जाँचा है?|কেন্দ্রের সঙ্গে দানের ব্যবধান যাচাই করেছেন?
Not yet or unsure|अभी नहीं या पता नहीं|এখনও নয় বা নিশ্চিত নই
Compare incoming request links with my profile|अनुरोध लिंक का मिलान मेरी प्रोफ़ाइल से करें|অনুরোধের লিংক আমার প্রোফাইলের সঙ্গে মিলিয়ে দেখুন
I agree to save my preferences for 90 days. I can pause or delete them here.|मैं अपनी पसंद 90 दिन सहेजने को सहमत हूँ। मैं यहाँ रोक या मिटा सकता हूँ।|৯০ দিন পছন্দ সংরক্ষণে সম্মত। এখানেই বন্ধ বা মুছতে পারি।
Registration progress|पंजीकरण की प्रगति|নিবন্ধনের অগ্রগতি
Pause|रोकें|বিরতি
Delete profile|प्रोफ़ाइल मिटाएँ|প্রোফাইল মুছুন
Draft stuck on Mac?|Mac पर संदेश अटक गया?|Mac-এ বার্তা আটকে গেছে?
Copy the message, open a chat in WhatsApp Web, paste with ⌘V and press Return.|संदेश कॉपी करें, WhatsApp Web में चैट खोलें, ⌘V से पेस्ट करें और Return दबाएँ।|বার্তা কপি করে WhatsApp Web-এ চ্যাট খুলুন। ⌘V দিয়ে পেস্ট করে Return চাপুন।
Open WhatsApp Web ↗|WhatsApp Web खोलें ↗|WhatsApp Web খুলুন ↗
Choose a chat, then press Send in WhatsApp.|चैट चुनें और WhatsApp में Send दबाएँ।|চ্যাট বেছে WhatsApp-এ Send চাপুন।
Keep this browser to manage the request.|अनुरोध संभालने के लिए इसी ब्राउज़र का उपयोग करें।|অনুরোধ পরিচালনা করতে এই ব্রাউজার ব্যবহার করুন।
Copied. Paste into a WhatsApp chat and press Send.|कॉपी हो गया। WhatsApp चैट में पेस्ट करके Send दबाएँ।|কপি হয়েছে। WhatsApp চ্যাটে পেস্ট করে Send চাপুন।
Message selected. Press ⌘C on Mac or use Copy, then paste in WhatsApp.|संदेश चुना गया। Mac पर ⌘C दबाएँ या Copy चुनें, फिर WhatsApp में पेस्ट करें।|বার্তা নির্বাচিত। Mac-এ ⌘C চাপুন বা Copy বেছে নিয়ে WhatsApp-এ পেস্ট করুন।
Need blood urgently →|तुरंत रक्त चाहिए →|জরুরি রক্ত চাই →
Create a WhatsApp request or call a blood centre directly.|WhatsApp पर अनुरोध बनाएँ या सीधे रक्त केंद्र को कॉल करें।|WhatsApp অনুরোধ তৈরি করুন বা রক্তকেন্দ্রে ফোন করুন।
Need blood now?|अभी रक्त चाहिए?|এখনই রক্ত চাই?
Call the treating hospital directly. Do not wait for a WhatsApp response.|अस्पताल में सीधे फ़ोन करें। WhatsApp के जवाब की प्रतीक्षा न करें।|সরাসরি হাসপাতালে ফোন করুন। WhatsApp উত্তরের জন্য অপেক্ষা করবেন না।
What does the hospital need?|अस्पताल ने क्या माँगा है?|হাসপাতাল কী চেয়েছে?
Choose|चुनें|বাছুন
Choose city|शहर चुनें|শহর বাছুন
Hospital or centre|अस्पताल या केंद्र|হাসপাতাল বা কেন্দ্র
Confirm privately|निजी तौर पर बताएँ|ব্যক্তিগতভাবে জানান
Needed within|कितने समय में चाहिए|কতক্ষণে দরকার
Review request →|अनुरोध जाँचें →|অনুরোধ দেখুন →
Check before sharing|भेजने से पहले जाँचें|পাঠানোর আগে যাচাই করুন
Anyone with the link can view these details until it closes. WhatsApp messages may be forwarded. Leave out names and medical records.|लिंक बंद होने तक कोई भी इसे देख सकता है। संदेश आगे भेजे जा सकते हैं। नाम और मेडिकल रिकॉर्ड न दें।|লিংক বন্ধ হওয়ার আগে সবাই দেখতে পারেন। বার্তা ফরোয়ার্ড হতে পারে। নাম বা চিকিৎসার নথি দেবেন না।
I have permission to share these details.|मुझे ये विवरण साझा करने की अनुमति है।|এই তথ্য পাঠানোর অনুমতি আছে।
Create share link|लिंक बनाएँ|লিংক তৈরি করুন
Share your request|अनुरोध साझा करें|অনুরোধ পাঠান
Share on WhatsApp ↗|WhatsApp पर भेजें ↗|WhatsApp-এ পাঠান ↗
Copy message|संदेश कॉपी करें|বার্তা কপি করুন
Refresh responses|जवाब देखें|উত্তর দেখুন
Close request|अनुरोध बंद करें|অনুরোধ বন্ধ করুন
Can you help?|क्या आप मदद कर सकते हैं?|আপনি কি সাহায্য করতে পারবেন?
Confirm with the centre before travelling. Never pay for a match.|जाने से पहले केंद्र से पुष्टि करें। मिलान के लिए भुगतान न करें।|যাওয়ার আগে কেন্দ্রে নিশ্চিত করুন। ম্যাচের জন্য টাকা দেবেন না।
Last donation|पिछला रक्तदान|শেষ রক্তদান
Never donated|पहली बार|প্রথম বার
Other or unsure|अन्य या पता नहीं|অন্য বা নিশ্চিত নই
Date of last whole blood donation|पिछले पूर्ण रक्तदान की तारीख|শেষ পূর্ণ রক্তদানের তারিখ
Male · 90 days|पुरुष · 90 दिन|পুরুষ · ৯০ দিন
Female · 120 days|महिला · 120 दिन|মহিলা · ১২০ দিন
Ask the centre|केंद्र से पूछें|কেন্দ্রে জিজ্ঞেস করুন
Remember the date on this device|इस डिवाइस पर तारीख याद रखें|এই ডিভাইসে তারিখ রাখুন
Whole blood waiting period until|पूर्ण रक्तदान के लिए इस दिन तक प्रतीक्षा करें|পূর্ণ রক্তদানের জন্য অপেক্ষা করুন এই দিন পর্যন্ত
Only a blood centre can decide eligibility.|केवल रक्त केंद्र पात्रता तय कर सकता है।|শুধু রক্তকেন্দ্র যোগ্যতা নির্ধারণ করতে পারে।
I am 18 or older and will complete screening at the centre. I consent to recording my offer and any centre review.|मैं 18 या उससे अधिक उम्र का हूँ और केंद्र में जाँच कराऊँगा। मैं प्रस्ताव और समीक्षा दर्ज करने से सहमत हूँ।|আমার বয়স অন্তত ১৮ এবং কেন্দ্রে পরীক্ষা করাব। প্রস্তাব ও পর্যালোচনা সংরক্ষণে রাজি আছি।
Offer to donate|रक्तदान की पेशकश करें|রক্তদানের প্রস্তাব দিন
Withdraw offer|प्रस्ताव वापस लें|প্রস্তাব ফিরিয়ে নিন
Offer recorded · pending review|प्रस्ताव दर्ज · समीक्षा बाकी है|প্রস্তাব নথিভুক্ত · যাচাই বাকি
Request closed or expired|अनुरोध बंद है या समय समाप्त|অনুরোধ বন্ধ বা মেয়াদ শেষ
Ask someone to help|किसी से मदद माँगें|কারও সাহায্য চান
Share a call request without patient details.|रोगी का विवरण दिए बिना कॉल करने को कहें।|রোগীর তথ্য ছাড়াই ফোন করতে বলুন।
Choose a city and optionally add the blood group and component. Share only with someone you trust.|शहर चुनें। चाहें तो रक्त समूह और घटक जोड़ें। लिंक सिर्फ भरोसेमंद व्यक्ति को भेजें।|শহর বাছুন। চাইলে রক্তের গ্রুপ ও উপাদান যোগ করুন। শুধু বিশ্বস্ত ব্যক্তিকে পাঠান।
The link contains your selections. The page expires in two hours. No automatic alerts.|लिंक में आपकी पसंद है। पेज दो घंटे बाद बंद होगा। अलर्ट अपने आप नहीं जाएँगे।|লিংকে আপনার পছন্দ থাকবে। দুই ঘণ্টা পর পাতা বন্ধ হবে। নিজে থেকে বার্তা যাবে না।
Copy link|लिंक कॉपी करें|লিংক কপি করুন
Share|साझा करें|শেয়ার করুন
Copy reply|जवाब कॉपी करें|উত্তর কপি করুন
Copied. Paste it into your chat.|कॉपी हो गया। चैट में पेस्ट करें।|কপি হয়েছে। চ্যাটে পেস্ট করুন।
Choose a call result first.|पहले कॉल का नतीजा चुनें।|আগে ফোনের ফলাফল বাছুন।
This link is invalid or expired.|लिंक गलत है या इसकी अवधि समाप्त हो गई है।|লিংক ভুল বা মেয়াদ শেষ।
Can you call a blood centre?|क्या आप रक्त केंद्र पर फोन कर सकते हैं?|আপনি কি রক্তকেন্দ্রে ফোন করতে পারবেন?
Ask about availability and opening hours. Reply to the person who sent you this link.|उपलब्धता और समय पूछें। लिंक भेजने वाले को जवाब दें।|মজুত ও সময় জেনে যিনি লিংক পাঠিয়েছেন তাঁকে জানান।
Unverified request. Never send money or personal documents.|अनुरोध सत्यापित नहीं है। पैसे या निजी दस्तावेज़ न भेजें।|অনুরোধ যাচাই করা হয়নি। টাকা বা ব্যক্তিগত নথি পাঠাবেন না।
Find blood centres →|रक्त केंद्र खोजें →|রক্তকেন্দ্র খুঁজুন →
Expires|समाप्ति|মেয়াদ
Demo camps|डेमो शिविर|নমুনা শিবির
Find a number, call the centre and keep track of replies with your family.|केंद्र पर फ़ोन करें और परिवार के साथ जवाबों का हिसाब रखें।|কেন্দ্রে ফোন করুন আর পরিবারের সঙ্গে উত্তরগুলো লিখে রাখুন।
I need blood|रक्त चाहिए|রক্ত দরকার
I want to donate →|रक्तदान करना है →|রক্ত দিতে চাই →
My call result|कॉल का नतीजा|ফোনের ফলাফল
Not called|कॉल नहीं किया|ফোন করা হয়নি
Unavailable|उपलब्ध नहीं|পাওয়া যায়নি
Follow up with centre|केंद्र से फिर बात करें|কেন্দ্রের সঙ্গে আবার কথা বলুন
calls logged|कॉल दर्ज|কল লেখা হয়েছে
Private to this tab. Call to confirm stock.|सिर्फ इस टैब में। स्टॉक की पुष्टि फ़ोन से करें।|শুধু এই ট্যাবে। ফোনে মজুত নিশ্চিত করুন।
Call next|अगला कॉल|এবার ফোন করুন
Clear all call results|नतीजे हटाएँ|ফলাফল মুছুন
Plan your donation|रक्तदान की योजना बनाएँ|রক্তদানের পরিকল্পনা করুন
Choose a city to call a centre directly. No account needed.|शहर चुनें और सीधे फ़ोन करें। खाता ज़रूरी नहीं।|শহর বেছে সরাসরি ফোন করুন। অ্যাকাউন্ট লাগবে না।
Ask when donors can visit, what to bring and whether you need an appointment.|पूछें कब आना है, क्या लाना है और क्या समय लेना ज़रूरी है।|কখন যাবেন, কী আনবেন আর আগে সময় নিতে হবে কি না জিজ্ঞেস করুন।
Plan a call|कॉल की योजना|ফোনের পরিকল্পনা
Hide reminder options|विकल्प बंद करें|বিকল্প বন্ধ করুন
Download a calendar reminder to call tomorrow. No appointment has been booked.|कल कॉल का रिमाइंडर डाउनलोड करें। अपॉइंटमेंट बुक नहीं हुआ है।|কাল ফোন করার রিমাইন্ডার ডাউনলোড করুন। অ্যাপয়েন্টমেন্ট বুক হয়নি।
Browse all centres →|सभी केंद्र देखें →|সব কেন্দ্র দেখুন →
Other donation services|अन्य रक्तदान सेवाएँ|অন্যান্য রক্তদান পরিষেবা
No phone numbers here. Open a listing for contact details.|यहाँ फ़ोन नंबर नहीं है। संपर्क विवरण के लिए सूची खोलें।|এখানে ফোন নম্বর নেই। যোগাযোগের জন্য তালিকা খুলুন।
Choose your city above to narrow these results.|ऊपर अपना शहर चुनें।|উপরে শহর বেছে নিন।
Try a city instead of a neighbourhood, or browse by state.|इलाके की जगह शहर या राज्य चुनें।|এলাকার বদলে শহর বা রাজ্য বেছে নিন।
Register as donor|दाता बनें|দাতা হোন
Give hope.|उम्मीद जगाएँ।|আশা জাগান।
Check blood stock ↗|रक्त का स्टॉक देखें ↗|রক্তের মজুত দেখুন ↗
Register as a donor →|दाता पंजीकरण →|দাতা নিবন্ধন →
Register as a donor|दाता पंजीकरण|দাতা নিবন্ধন
Find a blood centre by city or name|शहर या नाम से रक्त केंद्र खोजें|শহর বা নাম দিয়ে রক্তকেন্দ্র খুঁজুন
Enter city or hospital|शहर या अस्पताल लिखें|শহর বা হাসপাতাল লিখুন
Search centres|केंद्र खोजें|কেন্দ্র খুঁজুন
Blood centres|रक्त केंद्र|রক্তকেন্দ্র
With phone number|फ़ोन नंबर सहित|ফোন নম্বর সহ
Prepare a call by blood group and component|रक्त समूह और घटक के अनुसार कॉल की तैयारी करें|রক্তের গ্রুপ ও উপাদান অনুযায়ী কী জিজ্ঞেস করবেন
Change location|स्थान बदलें|অবস্থান বদলান
Blood donation · India|रक्तदान · भारत|রক্তদান · ভারত
Try donor matching|दाता मिलान आज़माएँ|দাতা মেলানোর নমুনা দেখুন
Use fictional details. Demo profiles receive simulated requests only.|काल्पनिक जानकारी दें। डेमो में केवल नकली अनुरोध मिलेंगे।|কাল্পনিক তথ্য দিন। ডেমোতে শুধু নমুনা অনুরোধ আসবে।
Demo donor profile|डेमो दाता प्रोफ़ाइल|নমুনা দাতা প্রোফাইল
Use fictional details only. No real donation alerts.|काल्पनिक विवरण दें। वास्तविक अलर्ट नहीं मिलेंगे।|কাল্পনিক তথ্য দিন। আসল অনুরোধ আসবে না।
1 / 2 · Matching preferences|1 / 2 · मिलान की पसंद|1 / 2 · পছন্দ ঠিক করুন
Receive simulated matches|डेमो अनुरोध पाएँ|নমুনা অনুরোধ পান
Continue →|आगे बढ़ें →|এগিয়ে যান →
2 / 2 · Demo sign-in|2 / 2 · डेमो लॉगिन|2 / 2 · ডেমো লগইন
3–32 lowercase letters, numbers or underscores|3–32 छोटे अंग्रेज़ी अक्षर, अंक या अंडरस्कोर|৩–৩২টি ছোট হাতের ইংরেজি অক্ষর, সংখ্যা বা আন্ডারস্কোর
Demo password|डेमो पासवर्ड|ডেমো পাসওয়ার্ড
Use a unique password of at least 10 characters. No password reset.|कम से कम 10 अक्षरों का नया पासवर्ड रखें। रीसेट उपलब्ध नहीं है।|অন্তত ১০ অক্ষরের নতুন পাসওয়ার্ড দিন। রিসেট করা যাবে না।
Show password|पासवर्ड दिखाएँ|পাসওয়ার্ড দেখান
Back|पीछे|পিছনে
Create demo profile|डेमो प्रोफ़ाइल बनाएँ|ডেমো প্রোফাইল তৈরি করুন
Retry profile|फिर प्रयास करें|আবার চেষ্টা করুন
Demo profile ready|डेमो प्रोफ़ाइल तैयार है|ডেমো প্রোফাইল তৈরি হয়েছে
View dashboard|डैशबोर्ड देखें|ড্যাশবোর্ড দেখুন
Matching is paused. You can turn it on from your dashboard.|मिलान बंद है। डैशबोर्ड से चालू करें।|মেলানো বন্ধ আছে। ড্যাশবোর্ড থেকে চালু করুন।
You can now respond to simulated requests.|अब आप डेमो अनुरोधों का जवाब दे सकते हैं।|এখন নমুনা অনুরোধের উত্তর দিতে পারবেন।
Confirm closing for everyone|सभी के लिए बंद करने की पुष्टि करें|সবার জন্য বন্ধ করা নিশ্চিত করুন
Find a centre ↓|केंद्र खोजें ↓|কেন্দ্র খুঁজুন ↓
Any|सभी|সব
Added to call list|सूची में जोड़ा गया|তালিকায় যোগ হয়েছে
Call a blood centre →|रक्त केंद्र पर फ़ोन करें →|রক্তকেন্দ্রে ফোন করুন →
Call to confirm availability|उपलब्धता के लिए फ़ोन करें|ফোন করে মজুত নিশ্চিত করুন
Explore demo|डेमो देखें|ডেমো দেখুন
India · Blood centre directory|भारत · रक्त केंद्र सूची|ভারত · রক্তকেন্দ্র তালিকা
Find blood centres.|रक्त केंद्र खोजें।|রক্তকেন্দ্র খুঁজুন।
Make every call count.|मिलकर फ़ोन करें।|একসঙ্গে ফোন করুন।
Find a number, divide calls with family and keep track of who needs a call back.|नंबर खोजें, परिवार के साथ कॉल बाँटें और याद रखें कि दोबारा कहाँ फ़ोन करना है।|নম্বর খুঁজে পরিবারের সঙ্গে ফোনের কাজ ভাগ করুন। কাকে আবার ফোন করতে হবে জেনে রাখুন।
Try a group call list →|कॉल सूची आज़माएँ →|কল তালিকা দেখুন →
City, hospital or PIN code|शहर, अस्पताल या पिन कोड|শহর, হাসপাতাল বা পিন কোড
Search a city or centre|शहर या केंद्र खोजें|শহর বা কেন্দ্র খুঁজুন
Any group|सभी समूह|সব গ্রুপ
Any component|सभी घटक|সব উপাদান
Browse by state and district|राज्य और ज़िले से खोजें|রাজ্য ও জেলা অনুযায়ী দেখুন
Group and component prepare your call. Results show contacts only.|समूह और घटक से फ़ोन का सवाल तैयार होता है। परिणाम में सिर्फ़ संपर्क दिखते हैं।|গ্রুপ ও উপাদান দিয়ে ফোনের প্রশ্ন তৈরি হয়। ফলাফলে শুধু যোগাযোগের তথ্য থাকে।
What to ask|क्या पूछें|কী জিজ্ঞাসা করবেন
Ask the centre about stock, hours and the right desk.|स्टॉक, समय और सही काउंटर के बारे में पूछें।|মজুত, সময় ও যোগাযোগের কাউন্টার জেনে নিন।
Calling together?|मिलकर फ़ोन करें|একসঙ্গে ফোন করছেন?
Choose centres and split the calls with someone you trust.|केंद्र चुनें और भरोसेमंद लोगों के साथ कॉल बाँटें।|কেন্দ্র বেছে বিশ্বস্ত কারও সঙ্গে ফোনের কাজ ভাগ করুন।
Try a sample|उदाहरण देखें|নমুনা দেখুন
Create call list|कॉल सूची बनाएँ|কল তালিকা তৈরি করুন
+ Call list|+ कॉल सूची|+ কল তালিকা
✓ On list|✓ सूची में|✓ তালিকায়
Practice call list|अभ्यास सूची|নমুনা কল তালিকা
Shared call list|साझा कॉल सूची|ভাগ করা কল তালিকা
Take this call|मैं फ़ोन करूँगा|আমি ফোন করব
Your call|आपकी कॉल|আপনার কল
To call|फ़ोन करना है|ফোন করতে হবে
On call|कॉल जारी|ফোন চলছে
Finished|पूरा हुआ|শেষ
No answer|जवाब नहीं|উত্তর নেই
Call back|दोबारा फ़ोन करें|আবার ফোন করুন
Release|छोड़ें|ছেড়ে দিন
Reopen|फिर खोलें|আবার খুলুন
Invite a helper|मदद के लिए बुलाएँ|সাহায্যের জন্য ডাকুন
Anyone with the link can update the list. Share privately.|लिंक वाला कोई भी व्यक्ति सूची बदल सकता है। निजी तौर पर साझा करें।|লিংক থাকলে যে কেউ তালিকা বদলাতে পারবেন। ব্যক্তিগতভাবে পাঠান।
A helper is handling this call.|कोई और यह कॉल कर रहा है।|অন্য কেউ ফোন করছেন।
Updated|अपडेट हुआ|আপডেট হয়েছে
Copy link|लिंक कॉपी करें|লিংক কপি করুন
End list for everyone|सभी के लिए सूची बंद करें|সবার জন্য তালিকা বন্ধ করুন
Fictional centres. No phone calls are placed.|काल्पनिक केंद्र। फ़ोन नहीं किया जाएगा।|কাল্পনিক কেন্দ্র। ফোন করা হবে না।
Track calls only. This list never confirms blood availability.|सिर्फ़ कॉल का रिकॉर्ड। यह रक्त की उपलब्धता की पुष्टि नहीं है।|শুধু কলের রেকর্ড। রক্তের মজুত নিশ্চিত নয়।
Call assignments last 5 minutes. The list expires at|कॉल 5 मिनट के लिए मिलती है। सूची समाप्त होगी|কলের দায়িত্ব ৫ মিনিটের। তালিকার মেয়াদ শেষ হবে
Create demo donor profile|डेमो दाता प्रोफ़ाइल बनाएँ|নমুনা দাতা প্রোফাইল তৈরি করুন
Official camp search ↗|सरकारी शिविर सूची ↗|সরকারি শিবির তালিকা ↗
Resources|जानकारी|তথ্য
Donate blood|रक्तदान करें|রক্ত দিন
Reset|हटाएँ|মুছুন
Find a centre|केंद्र खोजें|কেন্দ্র খুঁজুন
Public contacts · Simulated requests|सार्वजनिक संपर्क · डेमो अनुरोध|প্রকাশিত যোগাযোগ · ডেমো অনুরোধ
Practice offline|ऑफ़लाइन अभ्यास|অফলাইনে অনুশীলন
INDIA · PUBLIC DIRECTORY|भारत · सार्वजनिक निर्देशिका|ভারত · প্রকাশিত তালিকা
Find a blood centre|रक्त केंद्र खोजें|রক্তকেন্দ্র খুঁজুন
Search published contacts and call to confirm availability.|प्रकाशित संपर्क खोजें और उपलब्धता की पुष्टि फ़ोन पर करें।|প্রকাশিত নম্বর খুঁজে ফোন করে মজুত নিশ্চিত করুন।
I want to donate →|मैं रक्तदान करना चाहता हूँ →|আমি রক্ত দিতে চাই →
Find centres|केंद्र खोजें|কেন্দ্র খুঁজুন
Clear filters|फ़िल्टर हटाएँ|ফিল্টার মুছুন
Partial directory · No live stock here|सीमित सूची · लाइव स्टॉक नहीं|আংশিক তালিকা · সরাসরি মজুত দেখায় না
Report issue|गलती बताएँ|ভুল জানান
Call|कॉल करें|ফোন করুন
Simulator|सिम्युलेटर|সিমুলেটর
Blood supply simulator|रक्त आपूर्ति सिम्युलेटर|রক্ত সরবরাহ সিমুলেটর
Try a search with fictional stock. No real requests are sent.|काल्पनिक स्टॉक से अभ्यास करें। कोई असली अनुरोध नहीं भेजा जाता।|কাল্পনিক মজুত দিয়ে চেষ্টা করুন। বাস্তব অনুরোধ পাঠানো হয় না।
Component, radius & location tools|घटक, दूरी और स्थान के विकल्प|উপাদান, দূরত্ব ও অবস্থান
Try the stock simulator →|सिम्युलेटर आज़माएँ →|সিমুলেটর দেখুন →
Review combined request|संयुक्त अनुरोध देखें|যৌথ অনুরোধ দেখুন
Sign in to see your camps|अपने शिविर देखने के लिए साइन इन करें|আপনার শিবির দেখতে সাইন ইন করুন
Join waitlist|प्रतीक्षा सूची में जुड़ें|অপেক্ষা তালিকায় যোগ দিন
Leave waitlist|प्रतीक्षा सूची से हटें|অপেক্ষা তালিকা ছাড়ুন
No local listing matches|कोई केंद्र नहीं मिला|কোনো কেন্দ্র পাওয়া যায়নি
No saved matches|सहेजा हुआ केंद्र नहीं मिला|সংরক্ষিত কেন্দ্র পাওয়া যায়নি
Wrong number|गलत नंबर|ভুল নম্বর
Incorrect location|गलत पता|ভুল ঠিকানা
Listing outdated|पुरानी जानकारी|পুরনো তথ্য
Search again to update the results.|नए परिणामों के लिए फिर खोजें।|ফলাফল আপডেট করতে আবার খুঁজুন।
Directory|निर्देशिका|তালিকা
Real contacts ↗|वास्तविक संपर्क ↗|প্রকৃত যোগাযোগ ↗
Find a real centre|वास्तविक केंद्र खोजें|প্রকৃত কেন্দ্র খুঁজুন
Use the national portal for state, district and component search. Contact the centre to confirm availability and hours.|राज्य, ज़िला और घटक से खोजने के लिए राष्ट्रीय पोर्टल खोलें। उपलब्धता और समय केंद्र से पक्का करें।|রাজ্য, জেলা ও উপাদান অনুযায়ী খুঁজতে জাতীয় পোর্টাল খুলুন। সময় ও মজুত কেন্দ্রের সঙ্গে নিশ্চিত করুন।
Check national availability ↗|राष्ट्रीय पोर्टल पर खोजें ↗|জাতীয় পোর্টালে খুঁজুন ↗
National directory ↗|राष्ट्रीय निर्देशिका ↗|জাতীয় তালিকা ↗
Published contacts|प्रकाशित संपर्क|প্রকাশিত যোগাযোগ
Five institutional contacts and 112 Indian Red Cross directory entries. Check the source for phone numbers, hours and changes. No live stock here.|पाँच संस्थागत संपर्क और इंडियन रेड क्रॉस की 112 प्रविष्टियाँ। फ़ोन और समय मूल स्रोत पर देखें। यहाँ लाइव स्टॉक नहीं है।|পাঁচটি প্রাতিষ্ঠানিক যোগাযোগ ও ইন্ডিয়ান রেড ক্রসের ১১২টি তালিকাভুক্ত কেন্দ্র। ফোন ও সময় উৎসে দেখুন। এখানে সরাসরি মজুতের তথ্য নেই।
Hospital or city|अस्पताल या शहर|হাসপাতাল বা শহর
State|राज्य|রাজ্য
District or area|ज़िला या इलाका|জেলা বা এলাকা
Source ↗|स्रोत ↗|উৎস ↗
Map ↗|नक्शा ↗|মানচিত্র ↗
View contact ↗|संपर्क देखें ↗|যোগাযোগ দেখুন ↗
General enquiries|सामान्य जानकारी|সাধারণ তথ্য
Donation enquiries|रक्तदान की जानकारी|রক্তদানের তথ্য
Blood issue counter|रक्त वितरण काउंटर|রক্ত বিতরণ কাউন্টার
Saved only|सहेजे हुए|সংরক্ষিত
Save|सहेजें|রাখুন
Show more|और दिखाएँ|আরও দেখুন
Component|घटक|উপাদান
Whole blood|पूर्ण रक्त|সম্পূর্ণ রক্ত
Red cells|लाल रक्त कोशिकाएँ|লোহিত কণিকা
Plasma|प्लाज़्मा|প্লাজমা
Platelets|प्लेटलेट्स|প্লেটলেট
Voice search|बोलकर खोजें|কথা বলে খুঁজুন
Simulation checked|डेमो जाँच|ডেমো যাচাই
Shortfall in this area|इलाके में कमी|এলাকায় ঘাটতি
Multi-centre estimate|कई केंद्रों का अनुमान|একাধিক কেন্দ্রের হিসাব
Expand to 50 km|50 किमी तक खोजें|৫০ কিমি পর্যন্ত খুঁজুন
One centre cannot cover this search. This estimate combines simulated stock, with no automatic holds.|एक केंद्र में पूरी मात्रा नहीं है। यह कई केंद्रों का डेमो अनुमान है। कोई आरक्षण नहीं हुआ है।|একটি কেন্দ্রে পর্যাপ্ত পরিমাণ নেই। এটি একাধিক কেন্দ্রের ডেমো হিসাব। কোনও বুকিং হয়নি।
Search nearby|पास में खोजें|কাছে খুঁজুন
Compare distance and simulated stock.|दूरी और डेमो स्टॉक की तुलना करें।|দূরত্ব ও ডেমো মজুত তুলনা করুন।
Choose a route|विकल्प चुनें|বিকল্প বাছুন
Reserve units or ask a donor.|यूनिट आरक्षित करें या दाता से पूछें।|ইউনিট সংরক্ষণ করুন বা দাতাকে বলুন।
Follow your request|अनुरोध का हाल देखें|অনুরোধের অবস্থা দেখুন
Check the timeline on your dashboard.|डैशबोर्ड पर प्रगति देखें।|ড্যাশবোর্ডে অগ্রগতি দেখুন।
Timeline|समयरेखा|সময়রেখা
Next 7 days|अगले 7 दिन|আগামী ৭ দিন
This month|इस महीने|এই মাস
Joined|पंजीकृत|নিবন্ধিত
Sign in to join|जुड़ने के लिए लॉग इन करें|যোগ দিতে লগইন করুন
Join demo camp|डेमो शिविर में जुड़ें|ডেমো শিবিরে যোগ দিন
Cancel registration|पंजीकरण रद्द करें|নিবন্ধন বাতিল
Event details|शिविर का विवरण|শিবিরের বিবরণ
Fictional venue. No travel or appointment required.|काल्पनिक स्थल। वहाँ जाने या बुकिंग की ज़रूरत नहीं है।|কাল্পনিক স্থান। যাওয়া বা বুকিং করার প্রয়োজন নেই।
places left|स्थान बाकी|আসন বাকি
Campus volunteers|कॉलेज स्वयंसेवक|কলেজ স্বেচ্ছাসেবক
Neighbourhood collective|स्थानीय समूह|স্থানীয় দল
Community sports club|स्थानीय खेल क्लब|স্থানীয় ক্রীড়া ক্লাব
No events for this filter.|इस विकल्प में कोई शिविर नहीं।|এই ফিল্টারে শিবির নেই।
Low data mode|कम डेटा मोड|কম ডেটা মোড
Standard mode|सामान्य मोड|সাধারণ মোড
FAQs & accessibility|सवाल और सुगमता|প্রশ্ন ও অভিগম্যতা
Privacy & terms|गोपनीयता व शर्तें|গোপনীয়তা ও শর্ত
About & contact|परिचय और संपर्क|পরিচয় ও যোগাযোগ
Recurring reminder|नियमित रिमाइंडर|নিয়মিত অনুস্মারক
Demo donor card|डेमो दाता कार्ड|ডেমো দাতা কার্ড
Participation certificate|भागीदारी प्रमाणपत्र|অংশগ্রহণের শংসাপত্র
Pause matching|मिलान रोकें|মিল খোঁজা বন্ধ রাখুন
Enable tab alerts|टैब अलर्ट चालू करें|ট্যাব সতর্কতা চালু করুন
Disable tab alerts|टैब अलर्ट बंद करें|ট্যাব সতর্কতা বন্ধ করুন
Why does the component matter?|घटक का क्या महत्व है?|উপাদান কেন গুরুত্বপূর্ণ?
Red cells and plasma follow different ABO rules. This teaching example omits Rh, antibodies and clinical exceptions. Only a transfusion service can choose a product and confirm compatibility.|लाल कोशिकाओं और प्लाज़्मा के ABO नियम अलग हैं। इस शैक्षिक उदाहरण में Rh, एंटीबॉडी और चिकित्सकीय अपवाद शामिल नहीं हैं। केवल ट्रांसफ़्यूज़न सेवा घटक और अनुकूलता तय कर सकती है।|লোহিত কণিকা ও প্লাজমার ABO নিয়ম আলাদা। এই শিক্ষামূলক উদাহরণে Rh, অ্যান্টিবডি ও চিকিৎসাগত ব্যতিক্রম নেই। কেবল রক্তসঞ্চালন বিভাগ উপাদান বাছাই ও সামঞ্জস্য নিশ্চিত করতে পারে।
Example recipient|उदाहरण के लिए प्राप्तकर्ता|উদাহরণে গ্রহীতা
Donor groups in this example|उदाहरण में दाता के समूह|উদাহরণে দাতার গ্রুপ
Use a fictional username, a unique demo password and fictional profile details. No email required. Save your login privately. There is no password recovery in this demo.|काल्पनिक नाम व जानकारी और अलग डेमो पासवर्ड का उपयोग करें। ईमेल ज़रूरी नहीं। पासवर्ड वापस नहीं मिल सकता।|কাল্পনিক নাম ও তথ্য এবং আলাদা ডেমো পাসওয়ার্ড ব্যবহার করুন। ইমেল লাগবে না। পাসওয়ার্ড ফেরত পাওয়ার ব্যবস্থা নেই।
Already registered? Sign in|खाता है? लॉग इन करें|অ্যাকাউন্ট আছে? লগইন করুন
This profile is saved to your demo account. Use fictional details only.|प्रोफ़ाइल डेमो खाते में सहेजी जाएगी। केवल काल्पनिक जानकारी दें।|প্রোফাইল ডেমো অ্যাকাউন্টে থাকবে। শুধু কাল্পনিক তথ্য দিন।
Donor dashboard|दाता डैशबोर्ड|দাতার ড্যাশবোর্ড
Patient dashboard|मरीज़ डैशबोर्ड|রোগীর ড্যাশবোর্ড
Set up your donor profile to receive matches.|मिलान के लिए दाता प्रोफ़ाइल बनाएँ।|মিল পেতে দাতার প্রোফাইল তৈরি করুন।
Available donors can accept open requests for their saved group.|उपलब्ध दाता अपने समूह के अनुरोध स्वीकार कर सकते हैं।|উপলব্ধ দাতারা নিজের গ্রুপের অনুরোধ গ্রহণ করতে পারেন।
Reserve stock or open a donor request from Find blood.|रक्त खोजें पर स्टॉक आरक्षित करें या दाता को अनुरोध भेजें।|রক্ত খুঁজুন থেকে মজুত সংরক্ষণ করুন বা দাতাকে অনুরোধ পাঠান।
Pending|लंबित|অপেক্ষারত
Accepted|स्वीकृत|গৃহীত
Closed|पूर्ण|সম্পূর্ণ
Expired|समाप्त|মেয়াদ শেষ
Cancelled|रद्द|বাতিল
Reserved|आरक्षित|সংরক্ষিত
Open requests|खुले अनुरोध|চলতি অনুরোধ
Units reserved|आरक्षित यूनिट|সংরক্ষিত ইউনিট
Donor replies|दाता के उत्तर|দাতার উত্তর
Matching requests|मिलते अनुरोध|মিল আছে
Activity log|गतिविधि|কার্যকলাপ
Account activity will appear here.|खाते की गतिविधि यहाँ दिखेगी।|অ্যাকাউন্টের কার্যকলাপ এখানে দেখাবে।
No requests yet|अभी अनुरोध नहीं हैं|এখনও অনুরোধ নেই
Try another filter or refresh your dashboard.|फ़िल्टर बदलें या रीफ़्रेश करें।|ফিল্টার বদলান বা রিফ্রেশ করুন।
Find blood →|रक्त खोजें →|রক্ত খুঁজুন →
Explore Indian donation guidelines. For personal advice or urgent help, contact a hospital directly.|भारतीय रक्तदान दिशानिर्देश देखें। व्यक्तिगत सलाह या आपात सहायता के लिए अस्पताल से संपर्क करें।|ভারতের রক্তদানের নিয়ম জানুন। ব্যক্তিগত পরামর্শ বা জরুরি সহায়তার জন্য হাসপাতালে যোগাযোগ করুন।
Leave out names, contact details and medical history. This browser demo forgets its chat on reload.|नाम, संपर्क और स्वास्थ्य विवरण न दें। रीलोड पर चैट मिटेगी।|নাম, যোগাযোগ বা স্বাস্থ্য তথ্য দেবেন না। রিলোডে চ্যাট মুছে যাবে।
No matching stock in this radius. Expand your search. Try a donor request below.|इस दायरे में स्टॉक नहीं है। दायरा बढ़ाएँ या दाता को अनुरोध भेजें।|এই দূরত্বে মজুত নেই। দূরত্ব বাড়ান বা দাতাকে অনুরোধ পাঠান।
Sign in with a matching donor profile to see this demo request.|डेमो अनुरोध देखने के लिए मिलती दाता प्रोफ़ाइल से लॉग इन करें।|ডেমো অনুরোধ দেখতে উপযুক্ত দাতা প্রোফাইলে লগইন করুন।
This match is unavailable for this profile or has expired.|यह मिलान उपलब्ध नहीं है या समाप्त हो गया।|এই মিল উপলব্ধ নেই বা মেয়াদ শেষ।
Based on the latest 100 visible requests. These are simulated milestones.|हाल के 100 अनुरोधों पर आधारित डेमो उपलब्धियाँ।|সাম্প্রতিক ১০০টি অনুরোধের ভিত্তিতে ডেমো অর্জন।
Shared demo|साझा डेमो|শেয়ার করা ডেমো
Try without sign-in|बिना लॉगिन आज़माएँ|লগইন ছাড়া দেখুন
Practice · resets on reload|अभ्यास · रीलोड पर रीसेट|অনুশীলন · রিলোডে মুছবে
Return to shared demo|साझा डेमो पर लौटें|ডেমোতে ফিরুন
Find blood|रक्त खोजें|রক্ত খুঁজুন
Donate|रक्तदान|রক্তদান
Camps|शिविर|শিবির
Learn|जानें|জানুন
Dashboard|डैशबोर्ड|ড্যাশবোর্ড
Sign in|लॉग इन|লগইন
Become a donor|दाता बनें|দাতা হন
City|शहर|শহর
Kolkata|कोलकाता|কলকাতা
Delhi|दिल्ली|দিল্লি
Mumbai|मुंबई|মুম্বই
Bengaluru|बेंगलुरु|বেঙ্গালুরু
Chennai|चेन्नई|চেন্নাই
Simulation only · Use fictional data|केवल डेमो · काल्पनिक जानकारी दें|শুধু ডেমো · কাল্পনিক তথ্য দিন
Find blood.|रक्त खोजें।|রক্ত খুঁজুন।
Closer to home.|घर के पास।|বাড়ির কাছেই।
Search local blood banks or ask nearby donors.|स्थानीय ब्लड बैंक और दाता खोजें।|স্থানীয় ব্লাড ব্যাঙ্ক ও দাতা খুঁজুন।
Explore donation →|रक्तदान जानें →|রক্তদান নিয়ে জানুন →
Location|इलाका|এলাকা
Blood group|रक्त समूह|রক্তের গ্রুপ
Units needed|यूनिट|ইউনিট
Search blood|रक्त खोजें|রক্ত খুঁজুন
Use my location|मेरी लोकेशन लें|আমার অবস্থান নিন
Only the selected demo area is sent.|केवल चुना इलाका भेजा जाता है।|শুধু নির্বাচিত এলাকা পাঠানো হয়।
Radius|दायरा|দূরত্ব
Demo only. For real emergencies, contact a hospital directly.|केवल डेमो। आपात स्थिति में सीधे अस्पताल से संपर्क करें।|শুধু ডেমো। জরুরি অবস্থায় সরাসরি হাসপাতালে যোগাযোগ করুন।
Check eligibility →|पात्रता जाँचें →|যোগ্যতা যাচাই →
Find a camp →|शिविर खोजें →|শিবির খুঁজুন →
Donation guide →|रक्तदान गाइड →|রক্তদান নির্দেশিকা →
For organisations →|संस्थाओं के लिए →|প্রতিষ্ঠানের জন্য →
For organisations|संस्थाओं के लिए|প্রতিষ্ঠানের জন্য
Nearby blood banks|नज़दीकी ब्लड बैंक|কাছের ব্লাড ব্যাঙ্ক
Nearest first|सबसे पास पहले|সবচেয়ে কাছে আগে
Most stock first|अधिक स्टॉक पहले|বেশি মজুত আগে
Demo locations|डेमो स्थान|ডেমো কেন্দ্র
Street map|नक्शा|মানচিত্র
Use diagram|चित्र देखें|চিত্র দেখুন
Request →|अनुरोध →|অনুরোধ →
Donor network|दाता नेटवर्क|দাতা নেটওয়ার্ক
Create donor request|दाता को अनुरोध भेजें|দাতাকে অনুরোধ পাঠান
Demo requests expire in 30 minutes.|डेमो अनुरोध 30 मिनट में समाप्त होंगे।|ডেমো অনুরোধ ৩০ মিনিটে শেষ হবে।
Give close to home.|घर के पास रक्तदान करें।|কাছেই রক্ত দিন।
Start with a demo profile. Choose your area, set your availability and decide which matches to accept.|डेमो प्रोफ़ाइल में इलाका और उपलब्धता चुनें। अनुरोध स्वीकार करना आपका निर्णय है।|ডেমো প্রোফাইলে এলাকা ও উপলব্ধতা বাছুন। কোন অনুরোধ নেবেন তা আপনার সিদ্ধান্ত।
Eligibility check|पात्रता जाँच|যোগ্যতা যাচাই
Explore basic whole blood criteria. Answers stay on this screen. A blood centre must assess each donor.|पूरे रक्त के कुछ मानदंड जानें। उत्तर यहीं रहेंगे। अंतिम जाँच रक्त केंद्र करेगा।|সম্পূর্ণ রক্তদানের প্রাথমিক শর্ত জানুন। উত্তর এখানেই থাকবে। রক্তকেন্দ্রের পরীক্ষা আবশ্যক।
Start check|जाँच शुरू करें|যাচাই শুরু করুন
How matching works|मिलान कैसे होता है|কীভাবে মিল হয়
Only available demo donors with the same group inside the requested radius see a match. Ignore it privately or accept it on your dashboard.|चुने दायरे में उसी समूह के उपलब्ध डेमो दाता अनुरोध देख सकते हैं। डैशबोर्ड पर स्वीकार करें या छोड़ें।|নির্দিষ্ট দূরত্বে একই গ্রুপের উপলব্ধ ডেমো দাতারা অনুরোধ দেখেন। ড্যাশবোর্ডে গ্রহণ করুন বা এড়িয়ে যান।
Upcoming demo camps|आगामी डेमो शिविर|আসন্ন ডেমো শিবির
View all →|सभी देखें →|সব দেখুন →
Donation camps|रक्तदान शिविर|রক্তদান শিবির
Fictional events only. Save a reminder on this device. No appointments are made.|काल्पनिक शिविर। इस डिवाइस पर रिमाइंडर रखें। बुकिंग नहीं होगी।|কাল্পনিক শিবির। এই ডিভাইসে মনে করিয়ে দেওয়ার জন্য রাখুন। বুকিং হবে না।
All camps|सभी शिविर|সব শিবির
Saved|सहेजे गए|সংরক্ষিত
Save camp|शिविर सहेजें|শিবির রাখুন
Unsave|हटाएँ|সরান
Calendar ↗|कैलेंडर ↗|ক্যালেন্ডার ↗
Demo camp|डेमो शिविर|ডেমো শিবির
My plan|मेरी योजना|আমার পরিকল্পনা
No saved camps in this city.|इस शहर में कोई शिविर नहीं सहेजा।|এই শহরে কোনও শিবির সংরক্ষিত নেই।
Plan a camp →|शिविर की योजना →|শিবিরের পরিকল্পনা →
Organisation workspace|संस्था पोर्टल|প্রতিষ্ঠানের পোর্টাল
Compare stock, test demand and plan a fictional drive on this device. Nothing is published.|स्टॉक और माँग देखें। काल्पनिक शिविर इस डिवाइस पर ही रहेगा।|মজুত ও চাহিদা দেখুন। কাল্পনিক শিবির শুধু এই ডিভাইসে থাকবে।
Download city stock|स्टॉक डाउनलोड करें|মজুত ডাউনলোড করুন
Date|तारीख|তারিখ
Save on this device|इस डिवाइस पर सहेजें|এই ডিভাইসে রাখুন
Is this your first whole blood donation?|क्या यह आपका पहला पूर्ण रक्तदान है?|এটি কি আপনার প্রথম সম্পূর্ণ রক্তদান?
Which age range applies?|आपकी उम्र कितनी है?|আপনার বয়স কত?
Do you feel well today?|क्या आज आप स्वस्थ महसूस करते हैं?|আজ কি আপনি সুস্থ বোধ করছেন?
Yes|हाँ|হ্যাঁ
No|नहीं|না
Unsure|पता नहीं|নিশ্চিত নই
Outside these ranges|इन सीमाओं से बाहर|এই সীমার বাইরে
Review answers|उत्तर देखें|উত্তর দেখুন
The age and wellness answers fit these two basic criteria. Other checks are required.|आयु और स्वास्थ्य के दो प्रारंभिक मानदंड पूरे हैं। अन्य जाँच ज़रूरी हैं।|বয়স ও সুস্থতার দুটি প্রাথমিক শর্ত মিলেছে। আরও পরীক্ষা প্রয়োজন।
Please discuss your answers with a blood centre before planning a donation.|रक्तदान से पहले रक्त केंद्र से बात करें।|রক্তদানের আগে রক্তকেন্দ্রের সঙ্গে কথা বলুন।
This is not clearance to donate.|यह रक्तदान की मंज़ूरी नहीं है।|এটি রক্তদানের অনুমতি নয়।
Start again|फिर शुरू करें|আবার শুরু করুন
Close|बंद करें|বন্ধ করুন
Donation guide|रक्तदान गाइड|রক্তদান নির্দেশিকা
Explore the process before joining a drive.|शिविर से पहले प्रक्रिया जानें।|শিবিরে যাওয়ার আগে প্রক্রিয়া জানুন।
First time donating?|पहली बार रक्तदान?|প্রথমবার রক্তদান?
Hosting a drive?|शिविर आयोजित कर रहे हैं?|শিবির করছেন?
How this demo works|डेमो कैसे काम करता है|ডেমো কীভাবে কাজ করে
Ask the centre about screening and what to bring. A trained professional makes the final decision.|केंद्र से जाँच और ज़रूरी चीज़ें पूछें। प्रशिक्षित कर्मी अंतिम निर्णय लेंगे।|কেন্দ্রের কাছে পরীক্ষা ও কী আনতে হবে জানুন। প্রশিক্ষিত কর্মী সিদ্ধান্ত নেবেন।
Start with a licensed blood centre. Agree on capacity, a private screening space and a plan for follow-up.|लाइसेंस प्राप्त केंद्र से क्षमता, निजी जाँच स्थान और आगे की योजना तय करें।|অনুমোদিত কেন্দ্রের সঙ্গে ধারণক্ষমতা, ব্যক্তিগত পরীক্ষার স্থান ও পরবর্তী পরিকল্পনা ঠিক করুন।
Stock and events are fictional. The web guide searches sourced answers. Model lab explains the separate ML experiments.|स्टॉक और शिविर काल्पनिक हैं। गाइड स्रोतों से उत्तर खोजती है। मॉडल लैब में प्रयोग देखें।|মজুত ও শিবির কাল্পনিক। নির্দেশিকায় সূত্রসহ উত্তর খুঁজুন। মডেল ল্যাবে পরীক্ষা দেখুন।
Ask about blood donation|रक्तदान के बारे में पूछें|রক্তদান নিয়ে জিজ্ঞাসা করুন
Question library|प्रश्न संग्रह|প্রশ্ন তালিকা
Ask →|पूछें →|জিজ্ঞাসা →
Clear chat|चैट हटाएँ|চ্যাট মুছুন
Model lab|मॉडल लैब|মডেল ল্যাব
Create account|खाता बनाएँ|অ্যাকাউন্ট খুলুন
Username|उपयोगकर्ता नाम|ব্যবহারকারীর নাম
Password|पासवर्ड|পাসওয়ার্ড
Patient|मरीज़|রোগী
Donor|दाता|দাতা
Account type|खाते का प्रकार|অ্যাকাউন্টের ধরন
Account|खाता|অ্যাকাউন্ট
Sign out|लॉग आउट|লগআউট
Area|इलाका|এলাকা
Availability|उपलब्धता|উপলব্ধতা
Available|उपलब्ध|উপলব্ধ
Paused|रुका हुआ|বিরত
Save profile|प्रोफ़ाइल सहेजें|প্রোফাইল রাখুন
Edit donor profile|दाता प्रोफ़ाइल बदलें|দাতা প্রোফাইল বদলান
Donor profile|दाता प्रोफ़ाइल|দাতা প্রোফাইল
Your dashboard|आपका डैशबोर्ड|আপনার ড্যাশবোর্ড
Sign in with a demo account to access requests.|अनुरोध के लिए डेमो खाते में लॉग इन करें।|অনুরোধ দেখতে ডেমো অ্যাকাউন্টে লগইন করুন।
Requests|अनुरोध|অনুরোধ
Accept request|अनुरोध स्वीकारें|গ্রহণ করুন
Ignore|छोड़ें|এড়িয়ে যান
Share on WhatsApp ↗|WhatsApp पर साझा करें ↗|WhatsApp-এ শেয়ার করুন ↗
Drop of Home simulation only. No real blood request. Matching demo donors can sign in to accept or ignore.|केवल डेमो। वास्तविक रक्त अनुरोध नहीं है। मिलते हुए डेमो दाता लॉग इन करके स्वीकार कर सकते हैं या छोड़ सकते हैं।|শুধু ডেমো। আসল রক্তের অনুরোধ নয়। উপযুক্ত ডেমো দাতা লগইন করে গ্রহণ বা এড়িয়ে যেতে পারেন।
All|सभी|সব
Open|खुले|খোলা
History|इतिहास|ইতিহাস
Donation history|रक्तदान इतिहास|রক্তদানের ইতিহাস
Completed demo matches|पूरे हुए डेमो मिलान|সম্পূর্ণ ডেমো মিল
Cancel|रद्द करें|বাতিল
Close request|अनुरोध बंद करें|অনুরোধ বন্ধ করুন
Confirm demo request|डेमो अनुरोध की पुष्टि|ডেমো অনুরোধ নিশ্চিত করুন
Review request|अनुरोध देखें|অনুরোধ দেখুন
Refresh|रीफ़्रेश|রিফ্রেশ
Refresh data|डेटा रीफ़्रेश|ডেটা রিফ্রেশ
Ask nearby donors for help or choose when you can give blood.|आसपास के दाताओं से मदद माँगें या रक्तदान का समय चुनें।|কাছের দাতাদের সাহায্য চান বা কখন রক্ত দেবেন বেছে নিন।
Other city · share manually|दूसरा शहर · खुद साझा करें|অন্য শহর · নিজে শেয়ার করুন
City and hospital|शहर और अस्पताल|শহর ও হাসপাতাল
Invite nearby registered donors|आसपास के पंजीकृत दाताओं को आमंत्रित करें|কাছের নিবন্ধিত দাতাদের আমন্ত্রণ জানান
Area near the hospital|अस्पताल के पास का इलाका|হাসপাতালের কাছের এলাকা
Match preferences|मिलान की प्राथमिकताएँ|অনুরোধের পছন্দ
Travel radius|यात्रा की दूरी|যাতায়াতের দূরত্ব
Requests to show|कौन से अनुरोध दिखाएँ|যে অনুরোধগুলি দেখাব
First name or nickname (optional)|नाम या उपनाम (वैकल्पिक)|নাম বা ডাকনাম (ঐচ্ছিক)
Readiness for matching|अनुरोध पाने की तैयारी|অনুরোধ পাওয়ার প্রস্তুতি
Are you feeling unwell today?|क्या आज आपकी तबीयत खराब है?|আপনি কি আজ অসুস্থ বোধ করছেন?
Have you recently had an infection or taken antibiotics?|क्या हाल में आपको संक्रमण हुआ या आपने एंटीबायोटिक ली है?|সম্প্রতি সংক্রমণ হয়েছে বা অ্যান্টিবায়োটিক খেয়েছেন কি?
Have you recently had surgery or a dental procedure?|क्या हाल ही में सर्जरी या दाँतों का इलाज हुआ है?|সম্প্রতি অস্ত্রোপচার বা দাঁতের চিকিৎসা হয়েছে কি?
Have you recently had a tattoo, piercing or other needle exposure?|क्या हाल में टैटू बनवाया, पियरसिंग करवाई या सुई लगी है?|সম্প্রতি ট্যাটু, পিয়ার্সিং বা অন্যভাবে সুঁই লেগেছে কি?
Do you need to discuss medicines or ongoing treatment?|क्या दवाओं या चल रहे इलाज पर बात करनी है?|ওষুধ বা চলমান চিকিৎসা নিয়ে আলোচনা করা দরকার কি?
Do you need to discuss pregnancy, childbirth or breastfeeding?|क्या गर्भावस्था, प्रसव या स्तनपान पर बात करनी है?|গর্ভাবস্থা, সন্তান জন্ম বা স্তন্যদান নিয়ে আলোচনা দরকার কি?
Have you been advised to wait or been deferred from donating?|क्या आपको रक्तदान के लिए रुकने को कहा गया है?|আপনাকে কি রক্তদানের আগে অপেক্ষা করতে বলা হয়েছে?
Do you need to discuss recent travel or a possible infection exposure?|क्या हाल की यात्रा या संक्रमण के संपर्क पर बात करनी है?|সম্প্রতি ভ্রমণ বা সংক্রমণের সংস্পর্শ নিয়ে কথা বলা দরকার কি?
Yes or unsure|हाँ या पक्का नहीं|হ্যাঁ বা নিশ্চিত নই
Show matching requests in my dashboard|मेरे डैशबोर्ड पर मिलते अनुरोध दिखाएँ|আমার ড্যাশবোর্ডে উপযুক্ত অনুরোধ দেখান
Enable browser alerts|ब्राउज़र सूचनाएँ चालू करें|ব্রাউজার বিজ্ঞপ্তি চালু করুন
Turn off alerts|सूचनाएँ बंद करें|বিজ্ঞপ্তি বন্ধ করুন
Nearby requests|आसपास के अनुरोध|কাছের অনুরোধ
Sort by my location|मेरी जगह से दूरी के अनुसार देखें|আমার অবস্থান থেকে দূরত্ব অনুযায়ী সাজান
Report a suspicious request|संदिग्ध अनुरोध की रिपोर्ट करें|সন্দেহজনক অনুরোধ জানান
Review & accept →|जाँचें और स्वीकारें →|যাচাই করে গ্রহণ করুন →
Decline|अस्वीकार करें|প্রত্যাখ্যান করুন
Donation history|रक्तदान का इतिहास|রক্তদানের ইতিহাস
Plan a repeat request|अगले अनुरोध की योजना बनाएँ|পরবর্তী অনুরোধের পরিকল্পনা করুন
Save on this device|इस डिवाइस पर सहेजें|এই ডিভাইসে রাখুন
Download calendar reminder|कैलेंडर रिमाइंडर डाउनलोड करें|ক্যালেন্ডার রিমাইন্ডার ডাউনলোড করুন
Simulation|डेमो|ডেমো`
    .split("\n")
    .map((r) => {
      const [k, h, b] = r.split("|");
      return [k, lang === "hi" ? h : b];
    }),
);
export function t(s) {
  if (lang === "en") return s;
  if (dict.has(s)) return dict.get(s);
  const h = lang === "hi";
  if (s.endsWith("Only one open request per area and group is allowed.")) {
    const radius = s.match(/within (\d+) km/);
    return (
      (radius
        ? h
          ? radius[1] + " किमी के समान समूह के उपलब्ध दाता स्वीकार कर सकते हैं। "
          : radius[1] + " কিমির মধ্যে একই গ্রুপের উপলব্ধ দাতা গ্রহণ করতে পারেন। "
        : h
          ? "रद्द करने पर डेमो स्टॉक वापस मिलेगा। "
          : "বাতিলে ডেমো মজুত ফিরে আসবে। ") +
      (h
        ? "लंबित अनुरोध व आरक्षण 30 मिनट में समाप्त होंगे। कोई वास्तविक अनुरोध नहीं जाएगा। एक इलाके व समूह के लिए एक खुला अनुरोध मान्य है।"
        : "অপেক্ষারত অনুরোধ ও সংরক্ষণ ৩০ মিনিটে শেষ হবে। বাস্তব অনুরোধ পাঠানো হয় না। প্রতি এলাকায় প্রতি গ্রুপে একটি চলতি অনুরোধ রাখা যায়।")
    );
  }
  return s
    .replace(/units available$/, h ? "यूनिट उपलब्ध" : "ইউনিট উপলব্ধ")
    .replace(
      /^(\d+) units? of (\S+) within (\d+) km of (.+) · Simulated stock$/,
      h
        ? "$4 से $3 किमी · $2 की $1 यूनिट · डेमो"
        : "$4 থেকে $3 কিমি · $2 এর $1 ইউনিট · ডেমো",
    )
    .replace(
      /Available (\S+) accounts within (\d+) km can respond to your request./,
      h
        ? "$2 किमी में उपलब्ध $1 दाता जवाब दे सकते हैं।"
        : "$2 কিমির মধ্যে উপলব্ধ $1 দাতা সাড়া দিতে পারেন।",
    );
}
export function translate() {
  document.documentElement.lang = lang;
  const l = document.querySelector("#locale");
  l.value = lang;
  l.onchange = () => {
    localStorage.locale = l.value;
    location.reload();
  };
  if (lang === "en") return;
  function walk(root) {
    if (root.nodeType === 3) {
      const v = root.data.trim(),
        a = t(v);
      if (a !== v) root.data = root.data.replace(v, () => a);
    } else if (
      root.nodeType === 1 &&
      !root.matches("script,style,svg,#locale,#turns,#suggestions")
    )
      root.childNodes.forEach(walk);
  }
  walk(document.body);
  new MutationObserver((rows) =>
    rows.forEach((r) => r.addedNodes.forEach(walk)),
  ).observe(document.body, { childList: true, subtree: true });
}
