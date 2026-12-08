# -*- coding: utf-8 -*-
"""Hand-written seed templates for the IntentSOS Edge dataset.

Every template is one *group*: all samples expanded from it share a group id, and the
train/test split is done by group so the test set contains sentence shapes the model has
never seen (a random split of templated text would leak and inflate the score).

Languages: en (English), rm (Roman Urdu), ur (Urdu script).
Slots: {loc} a place phrase, {urg} an urgency tail.
"""

CLASSES = ["medical", "fire", "crime", "road_accident", "disaster", "personal_safety", "non_emergency"]

LOC = {
    "en": ["near the market", "on the main road", "at my house", "in our street", "at the school", "in the mall",
           "at the bus stop", "near the hospital", "in sector G-9", "at the petrol pump", "in our building", "near the mosque"],
    "rm": ["market ke paas", "main road par", "mere ghar mein", "hamari gali mein", "school mein", "mall mein",
           "bus stop par", "hospital ke qareeb", "G-9 mein", "petrol pump par", "hamari building mein", "masjid ke paas"],
    "ur": ["مارکیٹ کے پاس", "مین روڈ پر", "میرے گھر میں", "ہماری گلی میں", "اسکول میں", "مال میں",
           "بس اسٹاپ پر", "ہسپتال کے قریب", "جی نائن میں", "پیٹرول پمپ پر", "ہماری عمارت میں", "مسجد کے پاس"],
}
URG = {
    "en": ["please hurry", "send help now", "it is urgent", "help me", "please come fast", ""],
    "rm": ["jaldi madad karein", "fori madad bhejein", "bohat urgent hai", "please jaldi aayein", "meri madad karein", ""],
    "ur": ["جلدی مدد کریں", "فوراً مدد بھیجیں", "بہت ضروری ہے", "براہ کرم جلدی آئیں", "میری مدد کریں", ""],
}

T = {}

T["medical"] = {
 "en": [
  "My father has severe chest pain and is sweating {loc}, {urg}",
  "My mother collapsed and is not responding {loc}. {urg}",
  "A child is not breathing properly {loc}, we need an ambulance",
  "Someone had a seizure {loc} and is unconscious, {urg}",
  "My wife is in labour and the pain is getting worse, we need an ambulance {loc}",
  "He is having trouble breathing and his lips are turning blue {loc}",
  "My brother swallowed poison by mistake, {urg}",
  "An old man fainted {loc} and has a very weak pulse",
  "I think I am having a heart attack, my left arm is numb",
  "My baby has a very high fever and is not waking up, {urg}",
 ],
 "rm": [
  "Mere walid ko seene mein shadeed dard hai aur paseena aa raha hai {loc}, {urg}",
  "Meri walida gir gayi hain aur jawab nahi de rahin {loc}, {urg}",
  "Bachay ko saans lene mein bohat takleef hai {loc}, ambulance chahiye",
  "Kisi ko mirgi ka daura para hai aur woh behosh hai {loc}, {urg}",
  "Meri biwi ko dard-e-zeh shuru ho gaya hai, ambulance bhejein {loc}",
  "Unhein saans nahi aa rahi aur honth neelay ho rahe hain {loc}",
  "Mere bhai ne ghalti se zeher kha liya hai, {urg}",
  "Ek buzurg {loc} behosh ho gaye hain aur nabz bohat kamzor hai",
  "Mujhe lag raha hai mujhe dil ka daura par raha hai, baazu sun ho gaya hai",
  "Mere bachay ko bohat tez bukhar hai aur woh uth nahi raha, {urg}",
 ],
 "ur": [
  "میرے والد کو سینے میں شدید درد ہے اور پسینہ آ رہا ہے {loc}، {urg}",
  "میری والدہ گر گئی ہیں اور جواب نہیں دے رہیں {loc}، {urg}",
  "بچے کو سانس لینے میں بہت تکلیف ہے {loc}، ایمبولینس چاہیے",
  "کسی کو مرگی کا دورہ پڑا ہے اور وہ بے ہوش ہے {loc}، {urg}",
  "میری بیوی کو دردِ زہ شروع ہو گیا ہے، ایمبولینس بھیجیں {loc}",
  "انہیں سانس نہیں آ رہی اور ہونٹ نیلے ہو رہے ہیں {loc}",
  "میرے بھائی نے غلطی سے زہر کھا لیا ہے، {urg}",
  "ایک بزرگ {loc} بے ہوش ہو گئے ہیں اور نبض بہت کمزور ہے",
  "مجھے لگ رہا ہے مجھے دل کا دورہ پڑ رہا ہے، بازو سن ہو گیا ہے",
  "میرے بچے کو بہت تیز بخار ہے اور وہ اٹھ نہیں رہا، {urg}",
 ],
}

T["fire"] = {
 "en": [
  "There is a fire in the kitchen and it is spreading {loc}, {urg}",
  "Our building is on fire {loc}, people are trapped inside",
  "I can see smoke and flames coming from a shop {loc}",
  "A gas cylinder has caught fire {loc}, {urg}",
  "The wiring short-circuited and sparks started a fire {loc}",
  "A car is burning {loc} and the flames are getting bigger",
  "There is a strong smell of gas and smoke {loc}, we need the fire brigade",
  "Fire broke out in the factory {loc}, workers cannot get out",
  "The curtains caught fire from a candle and the room is filling with smoke",
  "Please send the fire brigade, flames are spreading to the next house {loc}",
 ],
 "rm": [
  "Kitchen mein aag lag gayi hai aur phail rahi hai {loc}, {urg}",
  "Hamari building mein aag lagi hai {loc}, log andar phanse hue hain",
  "Dukaan se dhuan aur shuale nikal rahe hain {loc}",
  "Gas cylinder ne aag pakar li hai {loc}, {urg}",
  "Taar mein short circuit hua aur chingariyon se aag lag gayi {loc}",
  "Gari jal rahi hai {loc} aur shuale barh rahe hain",
  "Gas ki tez boo aur dhuan hai {loc}, fire brigade bhejein",
  "Factory mein aag lag gayi hai {loc}, mazdoor bahar nahi nikal pa rahe",
  "Mombatti se parde ko aag lag gayi hai aur kamra dhuein se bhar raha hai",
  "Fire brigade bhejein, aag parosi ke ghar tak phail rahi hai {loc}",
 ],
 "ur": [
  "باورچی خانے میں آگ لگ گئی ہے اور پھیل رہی ہے {loc}، {urg}",
  "ہماری عمارت میں آگ لگی ہے {loc}، لوگ اندر پھنسے ہوئے ہیں",
  "دکان سے دھواں اور شعلے نکل رہے ہیں {loc}",
  "گیس سلنڈر نے آگ پکڑ لی ہے {loc}، {urg}",
  "تار میں شارٹ سرکٹ ہوا اور چنگاریوں سے آگ لگ گئی {loc}",
  "گاڑی جل رہی ہے {loc} اور شعلے بڑھ رہے ہیں",
  "گیس کی تیز بو اور دھواں ہے {loc}، فائر بریگیڈ بھیجیں",
  "فیکٹری میں آگ لگ گئی ہے {loc}، مزدور باہر نہیں نکل پا رہے",
  "موم بتی سے پردے کو آگ لگ گئی ہے اور کمرہ دھوئیں سے بھر رہا ہے",
  "فائر بریگیڈ بھیجیں، آگ پڑوسی کے گھر تک پھیل رہی ہے {loc}",
 ],
}

T["crime"] = {
 "en": [
  "Armed men are robbing a shop {loc}, {urg}",
  "Someone is trying to break into my house right now {loc}",
  "Two men on a motorbike snatched my phone and bag {loc}",
  "A man pointed a gun at us {loc}, we are hiding",
  "There is a fight with knives going on {loc}, {urg}",
  "My car was stolen from the parking {loc}, I need the police",
  "Thieves are inside the neighbours' house, I can hear them {loc}",
  "I saw a man with a pistol threatening people {loc}",
  "My child has been kidnapped, a stranger took him {loc}",
  "Someone is firing shots {loc}, everyone is running",
 ],
 "rm": [
  "Musalah log dukaan loot rahe hain {loc}, {urg}",
  "Koi abhi mere ghar mein ghusne ki koshish kar raha hai {loc}",
  "Do bike sawaron ne mera phone aur bag cheen liya {loc}",
  "Aik aadmi ne hum par pistol taan li {loc}, hum chup gaye hain",
  "Chhuriyon se larai ho rahi hai {loc}, {urg}",
  "Meri gari parking se chori ho gayi {loc}, police chahiye",
  "Chor parosiyon ke ghar mein hain, mujhe awazein aa rahi hain {loc}",
  "Maine aik aadmi ko pistol ke saath logon ko dhamkate dekha {loc}",
  "Mera bacha aghwa ho gaya hai, koi ajnabi le gaya {loc}",
  "Koi firing kar raha hai {loc}, sab bhaag rahe hain",
 ],
 "ur": [
  "مسلح افراد دکان لوٹ رہے ہیں {loc}، {urg}",
  "کوئی ابھی میرے گھر میں گھسنے کی کوشش کر رہا ہے {loc}",
  "دو موٹر سائیکل سواروں نے میرا فون اور بیگ چھین لیا {loc}",
  "ایک آدمی نے ہم پر پستول تان لی {loc}، ہم چھپ گئے ہیں",
  "چھریوں سے لڑائی ہو رہی ہے {loc}، {urg}",
  "میری گاڑی پارکنگ سے چوری ہو گئی {loc}، پولیس چاہیے",
  "چور پڑوسیوں کے گھر میں ہیں، مجھے آوازیں آ رہی ہیں {loc}",
  "میں نے ایک آدمی کو پستول کے ساتھ لوگوں کو دھمکاتے دیکھا {loc}",
  "میرا بچہ اغوا ہو گیا ہے، کوئی اجنبی لے گیا {loc}",
  "کوئی فائرنگ کر رہا ہے {loc}، سب بھاگ رہے ہیں",
 ],
}

T["road_accident"] = {
 "en": [
  "There was a serious car crash {loc} and people are injured, {urg}",
  "A motorbike hit a pedestrian {loc} and he is bleeding on the road",
  "A truck overturned {loc} and the driver is trapped",
  "Two cars collided head on {loc}, one passenger is not moving",
  "A bus fell off the road {loc}, many passengers are hurt",
  "A rickshaw was hit by a speeding van {loc}, we need an ambulance",
  "My friend crashed his bike {loc} and cannot get up",
  "A car hit a child crossing the road {loc}",
  "Major accident on the motorway, vehicles are piled up and people are hurt",
  "A tyre burst and our car flipped {loc}, we are stuck inside",
 ],
 "rm": [
  "Gari ka bara hadsa hua hai {loc} aur log zakhmi hain, {urg}",
  "Motorbike ne paidal chalne walay ko takkar mari {loc} aur khoon beh raha hai",
  "Truck palat gaya hai {loc} aur driver phansa hua hai",
  "Do gariyon ki aamne saamne takkar hui {loc}, aik musafir hil nahi raha",
  "Bus sarak se neeche gir gayi {loc}, bohat se musafir zakhmi hain",
  "Rickshaw ko tez raftar van ne maar di {loc}, ambulance chahiye",
  "Mera dost bike se gir gaya {loc} aur utth nahi pa raha",
  "Sarak paar karte bachay ko gari ne takkar mar di {loc}",
  "Motorway par bara accident hua hai, gariyan takra gayi hain aur log zakhmi hain",
  "Tyre phat gaya aur hamari gari ulat gayi {loc}, hum andar phanse hain",
 ],
 "ur": [
  "گاڑی کا بڑا حادثہ ہوا ہے {loc} اور لوگ زخمی ہیں، {urg}",
  "موٹر سائیکل نے پیدل چلنے والے کو ٹکر مار دی {loc} اور خون بہہ رہا ہے",
  "ٹرک الٹ گیا ہے {loc} اور ڈرائیور پھنسا ہوا ہے",
  "دو گاڑیوں کی آمنے سامنے ٹکر ہوئی {loc}، ایک مسافر ہل نہیں رہا",
  "بس سڑک سے نیچے گر گئی {loc}، بہت سے مسافر زخمی ہیں",
  "رکشے کو تیز رفتار ویگن نے مار دی {loc}، ایمبولینس چاہیے",
  "میرا دوست بائیک سے گر گیا {loc} اور اٹھ نہیں پا رہا",
  "سڑک پار کرتے بچے کو گاڑی نے ٹکر مار دی {loc}",
  "موٹروے پر بڑا حادثہ ہوا ہے، گاڑیاں ٹکرا گئی ہیں اور لوگ زخمی ہیں",
  "ٹائر پھٹ گیا اور ہماری گاڑی الٹ گئی {loc}، ہم اندر پھنسے ہیں",
 ],
}

T["disaster"] = {
 "en": [
  "A strong earthquake just shook the building {loc}, walls are cracking",
  "Flood water is entering our houses {loc} and the level keeps rising",
  "The river has overflowed and our village is under water, {urg}",
  "A landslide blocked the road {loc} and houses are buried",
  "A building collapsed after the earthquake and people are under the rubble {loc}",
  "Heavy rain has flooded the whole street {loc}, we are stuck on the roof",
  "A cloudburst hit our area {loc} and the stream is washing away homes",
  "A storm blew off the roofs {loc} and trees have fallen on houses",
  "Glacier lake outburst warning, water is rushing down the valley {loc}",
  "The dam wall is leaking {loc} and the nearby area needs to be evacuated",
 ],
 "rm": [
  "Abhi zalzala aaya hai {loc} aur deewaron mein darar par rahi hain",
  "Hamare gharon mein sailab ka pani aa raha hai {loc} aur satah barh rahi hai",
  "Darya ka pani kinaray tor kar gaon mein aa gaya hai, {urg}",
  "Landslide se sarak band ho gayi {loc} aur ghar dab gaye hain",
  "Zalzalay ke baad imarat gir gayi hai aur log malbay ke neeche hain {loc}",
  "Tez barish se poori gali doob gayi hai {loc}, hum chhat par phanse hain",
  "Baadal phatne se pani ka rela aaya hai {loc} aur ghar beh rahe hain",
  "Aandhi se chhatein ur gayi hain {loc} aur darakht gharon par gir gaye hain",
  "Glacier jheel ka pani wadi mein tezi se aa raha hai {loc}, warning hai",
  "Dam ki deewar se pani reis raha hai {loc}, ilaqa khali karwana hoga",
 ],
 "ur": [
  "ابھی زلزلہ آیا ہے {loc} اور دیواروں میں دراڑیں پڑ رہی ہیں",
  "ہمارے گھروں میں سیلاب کا پانی آ رہا ہے {loc} اور سطح بڑھ رہی ہے",
  "دریا کا پانی کناروں سے نکل کر گاؤں میں آ گیا ہے، {urg}",
  "لینڈ سلائیڈنگ سے سڑک بند ہو گئی {loc} اور گھر دب گئے ہیں",
  "زلزلے کے بعد عمارت گر گئی ہے اور لوگ ملبے کے نیچے ہیں {loc}",
  "تیز بارش سے پوری گلی ڈوب گئی ہے {loc}، ہم چھت پر پھنسے ہیں",
  "بادل پھٹنے سے پانی کا ریلا آیا ہے {loc} اور گھر بہہ رہے ہیں",
  "آندھی سے چھتیں اڑ گئی ہیں {loc} اور درخت گھروں پر گر گئے ہیں",
  "گلیشیر جھیل کا پانی وادی میں تیزی سے آ رہا ہے {loc}، وارننگ ہے",
  "ڈیم کی دیوار سے پانی رس رہا ہے {loc}، علاقہ خالی کروانا ہوگا",
 ],
}

T["personal_safety"] = {
 "en": [
  "A man has been following me for ten minutes {loc} and I am scared",
  "Someone is harassing me and will not stop touching me {loc}, {urg}",
  "My husband is beating me and I am locked inside the room",
  "A stranger in a car keeps trying to pull me in {loc}",
  "I am being blackmailed with my private photos and I fear for my safety",
  "A group of boys is teasing and cornering my sister {loc}",
  "My boss keeps cornering me at the office and threatening me",
  "Someone keeps threatening to hurt me and my family, I do not feel safe at home",
  "A child is being abused by an adult in our neighbourhood {loc}",
  "I am a woman alone and a drunk man is blocking my way {loc}",
 ],
 "rm": [
  "Aik aadmi das minute se mera peecha kar raha hai {loc} aur mujhe dar lag raha hai",
  "Koi mujhe tang kar raha hai aur haath lagana band nahi kar raha {loc}, {urg}",
  "Mera shohar mujhe maar raha hai aur main kamray mein band hoon",
  "Gari mein ajnabi mujhe kheenchne ki koshish kar raha hai {loc}",
  "Meri private tasveeron se mujhe blackmail kiya ja raha hai aur mujhe apni hifazat ka dar hai",
  "Larkon ka group meri behan ko tang kar raha hai aur gher liya hai {loc}",
  "Mera boss office mein mujhe tang karta hai aur dhamkiyan deta hai",
  "Koi mujhe aur mere ghar walon ko nuqsan pohanchane ki dhamki de raha hai, ghar mein mehfooz nahi hoon",
  "Hamare mohalle mein aik bachay ke saath zyadti ho rahi hai {loc}",
  "Main akeli aurat hoon aur nashe mein aik aadmi mera rasta rok raha hai {loc}",
 ],
 "ur": [
  "ایک آدمی دس منٹ سے میرا پیچھا کر رہا ہے {loc} اور مجھے ڈر لگ رہا ہے",
  "کوئی مجھے تنگ کر رہا ہے اور ہاتھ لگانا بند نہیں کر رہا {loc}، {urg}",
  "میرا شوہر مجھے مار رہا ہے اور میں کمرے میں بند ہوں",
  "گاڑی میں اجنبی مجھے کھینچنے کی کوشش کر رہا ہے {loc}",
  "میری نجی تصویروں سے مجھے بلیک میل کیا جا رہا ہے اور مجھے اپنی حفاظت کا ڈر ہے",
  "لڑکوں کا گروہ میری بہن کو تنگ کر رہا ہے اور گھیر لیا ہے {loc}",
  "میرا باس دفتر میں مجھے تنگ کرتا ہے اور دھمکیاں دیتا ہے",
  "کوئی مجھے اور میرے گھر والوں کو نقصان پہنچانے کی دھمکی دے رہا ہے، میں گھر میں محفوظ نہیں ہوں",
  "ہمارے محلے میں ایک بچے کے ساتھ زیادتی ہو رہی ہے {loc}",
  "میں اکیلی عورت ہوں اور نشے میں ایک آدمی میرا راستہ روک رہا ہے {loc}",
 ],
}

T["non_emergency"] = {
 "en": [
  "What time does the pharmacy open tomorrow morning?",
  "I want to book a doctor appointment for next week",
  "How do I install a smoke detector in my house?",
  "Where can I buy a fire extinguisher {loc}?",
  "The traffic is slow today because of a cricket match {loc}",
  "My phone battery is dying, where is the nearest charging point {loc}?",
  "Can you tell me the weather forecast for tonight?",
  "I am just testing this app to see how it works",
  "I lost my umbrella {loc}, it is not urgent",
  "Please remind me to renew my driving licence",
  "We are having a fire safety drill at the office today, no need to worry",
  "I watched an action movie about a robbery last night",
  "The news said there might be rain tomorrow, should I carry an umbrella?",
  "My neighbour is cooking on the barbecue {loc}, it smells great",
 ],
 "rm": [
  "Dawakhana kal subah kitne baje khulta hai?",
  "Mujhe agle hafte doctor ka appointment book karna hai",
  "Ghar mein smoke detector kaise lagate hain?",
  "Fire extinguisher kahan se milega {loc}?",
  "Aaj cricket match ki wajah se traffic slow hai {loc}",
  "Mere phone ki battery khatam ho rahi hai, charging point kahan hai {loc}?",
  "Aaj raat ka mausam kaisa rahega?",
  "Main bas dekh raha hoon ke yeh app kaise kaam karti hai",
  "Meri chhatri kho gayi {loc}, koi jaldi nahi hai",
  "Mujhe yaad dila dein ke driving licence renew karwana hai",
  "Aaj office mein fire safety drill hai, fikar ki baat nahi",
  "Kal raat maine daketi par aik action film dekhi",
  "Khabron mein hai ke kal barish ho sakti hai, kya chhatri le jaun?",
  "Parosi {loc} barbecue bana raha hai, khushboo bohat achi hai",
 ],
 "ur": [
  "دواخانہ کل صبح کتنے بجے کھلتا ہے؟",
  "مجھے اگلے ہفتے ڈاکٹر کا اپوائنٹمنٹ بک کرنا ہے",
  "گھر میں سموک ڈیٹیکٹر کیسے لگاتے ہیں؟",
  "فائر ایکسٹنگوشر کہاں سے ملے گا {loc}؟",
  "آج کرکٹ میچ کی وجہ سے ٹریفک سست ہے {loc}",
  "میرے فون کی بیٹری ختم ہو رہی ہے، چارجنگ پوائنٹ کہاں ہے {loc}؟",
  "آج رات کا موسم کیسا رہے گا؟",
  "میں بس دیکھ رہا ہوں کہ یہ ایپ کیسے کام کرتی ہے",
  "میری چھتری کھو گئی {loc}، کوئی جلدی نہیں ہے",
  "مجھے یاد دلائیں کہ ڈرائیونگ لائسنس رینیو کروانا ہے",
  "آج دفتر میں فائر سیفٹی ڈرل ہے، فکر کی کوئی بات نہیں",
  "کل رات میں نے ڈکیتی پر ایک ایکشن فلم دیکھی",
  "خبروں میں ہے کہ کل بارش ہو سکتی ہے، کیا چھتری لے جاؤں؟",
  "پڑوسی {loc} باربی کیو بنا رہا ہے، خوشبو بہت اچھی ہے",
 ],
}

# Short, keyword-style inputs people actually type in a panic. Each one is its own group.
SHORT = {
 "medical": ["ambulance", "ambulance chahiye", "ایمبولینس چاہیے", "heart attack", "dil ka daura", "دل کا دورہ", "behosh", "بے ہوش",
             "doctor chahiye abhi", "need a doctor now"],
 "fire": ["fire", "aag lag gayi", "آگ لگ گئی", "fire brigade", "dhuan hi dhuan", "دھواں", "gas leak", "gas leak ho rahi hai"],
 "crime": ["robbery", "daketi ho rahi hai", "ڈکیتی", "chor chor", "چور", "police chahiye", "پولیس بلائیں", "gunman", "firing ho rahi hai"],
 "road_accident": ["accident", "accident ho gaya", "حادثہ", "car crash", "gari ka accident", "گاڑی کا حادثہ", "bike accident", "hit and run"],
 "disaster": ["earthquake", "zalzala", "زلزلہ", "flood", "sailab", "سیلاب", "landslide", "building gir gayi"],
 "personal_safety": ["someone is following me", "koi peecha kar raha hai", "کوئی پیچھا کر رہا ہے", "harassment", "mujhe dar lag raha hai",
                     "مجھے ڈر لگ رہا ہے", "i feel unsafe", "mujhe bachao", "مجھے بچاؤ"],
 "non_emergency": ["hello", "hi", "test", "السلام علیکم", "assalam o alaikum", "thank you", "shukriya", "شکریہ", "what can this app do",
                   "weather today", "aaj ka mausam"],
}
