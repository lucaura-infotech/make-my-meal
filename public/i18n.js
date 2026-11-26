// Make My Meal — Hindi & Gujarati interface.
// Works on the rendered page: every text node / placeholder whose English text is in the dictionary
// is swapped, and swapped back when English is chosen. Dish names, recipes and coach tips stay in English.
// Admin pages are never translated.
(() => {
  // [English, Hindi, Gujarati]
  const ROWS = [
    // nav & common
    ["Log in", "लॉग इन", "લૉગ ઇન"], ["Get started", "शुरू करें", "શરૂ કરો"], ["My chart", "मेरा चार्ट", "મારો ચાર્ટ"], ["Profile", "प्रोफ़ाइल", "પ્રોફાઇલ"], ["Log out", "लॉग आउट", "લૉગ આઉટ"],
    ["Skip for now", "अभी छोड़ें", "હમણાં છોડો"], ["Cancel", "रद्द करें", "રદ કરો"], ["Yes", "हाँ", "હા"], ["No", "नहीं", "ના"], ["Please wait…", "कृपया रुकें…", "કૃપા કરી રાહ જુઓ…"],
    ["Make My Meal · Built by", "Make My Meal · निर्माता", "Make My Meal · નિર્માતા"],
    ["Make My Meal gives general nutrition guidance, not medical advice. If you are pregnant, breastfeeding, under 18 or managing a medical condition, check your plan with your doctor or a registered dietitian.",
      "Make My Meal सामान्य पोषण मार्गदर्शन देता है, चिकित्सा सलाह नहीं। अगर आप गर्भवती हैं, स्तनपान करा रही हैं, 18 से कम उम्र के हैं या किसी बीमारी का इलाज चल रहा है, तो अपना प्लान डॉक्टर या डाइटीशियन को ज़रूर दिखाएँ।",
      "Make My Meal સામાન્ય પોષણ માર્ગદર્શન આપે છે, તબીબી સલાહ નહીં. જો તમે ગર્ભવતી હો, સ્તનપાન કરાવતા હો, 18 વર્ષથી નાના હો અથવા કોઈ બીમારીની સારવાર ચાલતી હોય, તો તમારો પ્લાન ડૉક્ટર અથવા ડાયેટિશિયનને જરૂર બતાવો."],
    // home
    ["Your personal diet coach", "आपका पर्सनल डाइट कोच", "તમારો પર્સનલ ડાયેટ કોચ"], ["Eat right for", "सही खाइए", "યોગ્ય ખાઓ"], ["your", "अपने", "તમારા"], ["body, not someone else's.", "शरीर के हिसाब से, किसी और के नहीं।", "શરીર પ્રમાણે, બીજાના નહીં."],
    ["Tell us your height, weight and goal. We'll build a 7-day Indian diet chart with the right calories, protein and portions for you.", "अपनी लंबाई, वज़न और लक्ष्य बताइए। हम आपके लिए सही कैलोरी, प्रोटीन और मात्रा वाला 7 दिन का भारतीय डाइट चार्ट बनाएँगे।", "તમારી ઊંચાઈ, વજન અને લક્ષ્ય જણાવો. અમે તમારા માટે યોગ્ય કેલરી, પ્રોટીન અને માત્રા સાથે 7 દિવસનો ભારતીય ડાયેટ ચાર્ટ બનાવીશું."],
    ["Get my free diet chart →", "मेरा मुफ़्त डाइट चार्ट पाएँ →", "મારો મફત ડાયેટ ચાર્ટ મેળવો →"], ["I already have an account", "मेरा पहले से अकाउंट है", "મારું ખાતું પહેલેથી છે"],
    ["Takes 2 minutes", "सिर्फ़ 2 मिनट", "ફક્ત 2 મિનિટ"], ["5 diet types", "5 तरह की डाइट", "5 પ્રકારના ડાયેટ"], ["Pregnancy-safe options", "गर्भावस्था के लिए सुरक्षित", "ગર્ભાવસ્થા માટે સુરક્ષિત"],
    ["7-day", "7 दिन", "7 દિવસ"], ["diet chart", "डाइट चार्ट", "ડાયેટ ચાર્ટ"], ["½ plate veggies", "½ थाली सब्ज़ियाँ", "½ થાળી શાકભાજી"], ["¼ whole grains", "¼ साबुत अनाज", "¼ આખા અનાજ"], ["¼ protein", "¼ प्रोटीन", "¼ પ્રોટીન"],
    ["Everything a good coach would check", "वो सब जो एक अच्छा कोच देखता है", "એક સારો કોચ જે બધું તપાસે"], ["BMI, BMR & calories", "BMI, BMR और कैलोरी", "BMI, BMR અને કેલરી"],
    ["Science-based numbers (Mifflin-St Jeor / Katch-McArdle) for your exact body.", "आपके शरीर के लिए वैज्ञानिक गणना (Mifflin-St Jeor / Katch-McArdle)।", "તમારા શરીર માટે વૈજ્ઞાનિક ગણતરી (Mifflin-St Jeor / Katch-McArdle)."],
    ["Your food style", "आपका खाने का तरीका", "તમારી ખાવાની રીત"], ["Veg, Jain, vegan, eggetarian or non-veg — plus North, South Indian, Gujarati or continental.", "वेज, जैन, वीगन, एगेटेरियन या नॉन-वेज — साथ में उत्तर भारतीय, दक्षिण भारतीय, गुजराती या कॉन्टिनेंटल।", "વેજ, જૈન, વીગન, એગેટેરિયન કે નોન-વેજ — સાથે ઉત્તર ભારતીય, દક્ષિણ ભારતીય, ગુજરાતી કે કોન્ટિનેન્ટલ."],
    ["Life-stage aware", "जीवन के हर पड़ाव के लिए", "જીવનના દરેક તબક્કા માટે"], ["Pregnancy by trimester and breastfeeding plans that never cut calories unsafely.", "तिमाही के हिसाब से गर्भावस्था और स्तनपान प्लान, जिनमें कैलोरी कभी असुरक्षित रूप से कम नहीं होती।", "ત્રિમાસિક પ્રમાણે ગર્ભાવસ્થા અને સ્તનપાન પ્લાન, જેમાં કેલરી ક્યારેય અસુરક્ષિત રીતે ઘટતી નથી."],
    ["Health friendly", "सेहत का ध्यान", "તંદુરસ્તીનું ધ્યાન"], ["Adjusts for diabetes, BP, thyroid, PCOS, cholesterol and food allergies.", "डायबिटीज़, बीपी, थायरॉइड, PCOS, कोलेस्ट्रॉल और फ़ूड एलर्जी के हिसाब से बदलता है।", "ડાયાબિટીસ, બીપી, થાઇરોઇડ, PCOS, કોલેસ્ટ્રોલ અને ફૂડ એલર્જી પ્રમાણે બદલાય છે."],
    ["How it works", "यह कैसे काम करता है", "આ કેવી રીતે કામ કરે છે"], ["Register", "रजिस्टर करें", "નોંધણી કરો"], ["Name, age, height, weight, goal and your diet type.", "नाम, उम्र, लंबाई, वज़न, लक्ष्य और आपकी डाइट का प्रकार।", "નામ, ઉંમર, ઊંચાઈ, વજન, લક્ષ્ય અને તમારા ડાયેટનો પ્રકાર."],
    ["Personalise", "अपने हिसाब से बनाएँ", "તમારા પ્રમાણે બનાવો"], ["Pregnancy, health conditions, allergies, cuisine and how many meals you like.", "गर्भावस्था, बीमारियाँ, एलर्जी, पसंदीदा खाना और दिन में कितनी बार खाना।", "ગર્ભાવસ્થા, બીમારીઓ, એલર્જી, મનપસંદ ભોજન અને દિવસમાં કેટલી વાર ખાવું."],
    ["Eat & track", "खाइए और ट्रैक कीजिए", "ખાઓ અને ટ્રેક કરો"], ["Get your 7-day chart with portions and calories. Print it, or shuffle meals anytime.", "मात्रा और कैलोरी के साथ 7 दिन का चार्ट पाएँ। प्रिंट करें या कभी भी नए खाने के आइडिया लें।", "માત્રા અને કેલરી સાથે 7 દિવસનો ચાર્ટ મેળવો. પ્રિન્ટ કરો અથવા ગમે ત્યારે નવા ભોજનના આઇડિયા લો."],
    ["Coach says:", "कोच कहते हैं:", "કોચ કહે છે:"], ["There's no \"perfect diet\" — there's the one you can stick to. That's why every chart here uses everyday Indian food you already like, in the right amounts.", "कोई \"परफ़ेक्ट डाइट\" नहीं होती — सही डाइट वो है जिसे आप निभा सकें। इसीलिए यहाँ हर चार्ट में रोज़ का भारतीय खाना है, जो आपको पहले से पसंद है, बस सही मात्रा में।", "કોઈ \"પરફેક્ટ ડાયેટ\" નથી — સાચો ડાયેટ એ છે જે તમે નિભાવી શકો. એટલે અહીં દરેક ચાર્ટમાં રોજનું ભારતીય ભોજન છે, જે તમને પહેલેથી ગમે છે, બસ યોગ્ય માત્રામાં."],
    // register / login
    ["Let's build your plan", "चलिए आपका प्लान बनाते हैं", "ચાલો તમારો પ્લાન બનાવીએ"], ["Step 1 of 3 — the basics. Be honest with the numbers, coach can't help what he can't see 😉", "चरण 1/3 — बुनियादी जानकारी। नंबर सच-सच भरिए, जो कोच देख नहीं सकता, उसमें मदद भी नहीं कर सकता 😉", "પગલું 1/3 — મૂળભૂત માહિતી. આંકડા સાચા ભરો, જે કોચ જોઈ ન શકે તેમાં મદદ પણ ન કરી શકે 😉"],
    ["Full name", "पूरा नाम", "પૂરું નામ"], ["Email", "ईमेल", "ઈમેલ"], ["Password", "पासवर्ड", "પાસવર્ડ"], ["(min 6)", "(कम से कम 6)", "(ઓછામાં ઓછા 6)"], ["I am", "मैं हूँ", "હું છું"], ["Male", "पुरुष", "પુરુષ"], ["Female", "महिला", "સ્ત્રી"],
    ["Age", "उम्र", "ઉંમર"], ["yrs", "साल", "વર્ષ"], ["Height", "लंबाई", "ઊંચાઈ"], ["Weight", "वज़न", "વજન"], ["My goal", "मेरा लक्ष्य", "મારું લક્ષ્ય"], ["Lose fat", "चर्बी घटाना", "ચરબી ઘટાડવી"], ["Stay fit", "फ़िट रहना", "ફિટ રહેવું"], ["Gain muscle", "मसल बढ़ाना", "સ્નાયુ વધારવા"],
    ["Activity level", "आप कितने सक्रिय हैं", "તમે કેટલા સક્રિય છો"], ["Choose one…", "एक चुनें…", "એક પસંદ કરો…"],
    ["Sedentary — desk job, little exercise", "बैठे रहना — डेस्क जॉब, कम व्यायाम", "બેઠાડુ — ડેસ્ક જોબ, ઓછી કસરત"], ["Lightly active — 1–3 workouts/week", "थोड़ा सक्रिय — हफ़्ते में 1–3 बार व्यायाम", "થોડા સક્રિય — અઠવાડિયે 1–3 વાર કસરત"],
    ["Moderately active — 3–5 workouts/week", "मध्यम सक्रिय — हफ़्ते में 3–5 बार", "મધ્યમ સક્રિય — અઠવાડિયે 3–5 વાર"], ["Very active — 6–7 workouts/week", "बहुत सक्रिय — हफ़्ते में 6–7 बार", "ખૂબ સક્રિય — અઠવાડિયે 6–7 વાર"], ["Athlete / physical job", "खिलाड़ी / मेहनत वाला काम", "ખેલાડી / મહેનતનું કામ"],
    ["Diet type", "डाइट का प्रकार", "ડાયેટનો પ્રકાર"], ["Vegetarian", "शाकाहारी", "શાકાહારી"], ["Dairy OK, no egg/meat", "दूध-दही ठीक, अंडा/मांस नहीं", "દૂધ-દહીં ચાલે, ઈંડા/માંસ નહીં"], ["Eggetarian", "एगेटेरियन", "એગેટેરિયન"], ["Veg + eggs", "शाकाहारी + अंडे", "શાકાહારી + ઈંડા"],
    ["Non-veg", "मांसाहारी", "માંસાહારી"], ["Chicken, fish, eggs", "चिकन, मछली, अंडे", "ચિકન, માછલી, ઈંડા"], ["Vegan", "वीगन", "વીગન"], ["Fully plant-based", "पूरी तरह पौधों से", "સંપૂર્ણ વનસ્પતિ આધારિત"], ["Jain", "जैन", "જૈન"], ["No root veg, onion, garlic", "कंदमूल, प्याज़, लहसुन नहीं", "કંદમૂળ, ડુંગળી, લસણ નહીં"],
    ["Your data stays private to your account.", "आपकी जानकारी सिर्फ़ आपके अकाउंट में सुरक्षित रहती है।", "તમારી માહિતી ફક્ત તમારા ખાતામાં સુરક્ષિત રહે છે."], ["Create account →", "अकाउंट बनाएँ →", "ખાતું બનાવો →"],
    ["Already registered?", "पहले से रजिस्टर्ड हैं?", "પહેલેથી નોંધાયેલા છો?"], ["Welcome back", "फिर से स्वागत है", "ફરી સ્વાગત છે"], ["Log in to see your diet chart.", "अपना डाइट चार्ट देखने के लिए लॉग इन करें।", "તમારો ડાયેટ ચાર્ટ જોવા લૉગ ઇન કરો."],
    ["New here?", "नए हैं?", "નવા છો?"], ["Create your free chart", "अपना मुफ़्त चार्ट बनाएँ", "તમારો મફત ચાર્ટ બનાવો"],
    // step 2
    ["Step 2 of 3 — these unlock a safer, more personal plan.", "चरण 2/3 — इनसे आपका प्लान ज़्यादा सुरक्षित और व्यक्तिगत बनता है।", "પગલું 2/3 — આનાથી તમારો પ્લાન વધુ સુરક્ષિત અને વ્યક્તિગત બને છે."],
    ["Are you currently pregnant or breastfeeding?", "क्या आप अभी गर्भवती हैं या स्तनपान करा रही हैं?", "શું તમે હાલ ગર્ભવતી છો કે સ્તનપાન કરાવો છો?"], ["Pregnant", "गर्भवती", "ગર્ભવતી"], ["Breastfeeding", "स्तनपान", "સ્તનપાન"], ["Which trimester?", "कौन-सी तिमाही?", "કયો ત્રિમાસિક?"],
    ["We'll keep you at healthy, steady nourishment — no weight-loss deficit during pregnancy. Please share this chart with your gynaecologist.", "हम आपको सेहतमंद और नियमित पोषण देंगे — गर्भावस्था में वज़न घटाने के लिए कैलोरी कम नहीं करेंगे। यह चार्ट अपनी गायनेकोलॉजिस्ट को ज़रूर दिखाएँ।", "અમે તમને તંદુરસ્ત અને નિયમિત પોષણ આપીશું — ગર્ભાવસ્થામાં વજન ઘટાડવા કેલરી ઓછી નહીં કરીએ. આ ચાર્ટ તમારા ગાયનેકોલોજિસ્ટને જરૂર બતાવો."],
    ["Body fat %", "बॉडी फ़ैट %", "બોડી ફેટ %"], ["(optional — skip if you don't know, we'll calculate without it)", "(वैकल्पिक — पता न हो तो छोड़ दें, हम इसके बिना गणना करेंगे)", "(વૈકલ્પિક — ખબર ન હોય તો છોડી દો, અમે તેના વગર ગણતરી કરીશું)"],
    ["Leave blank if unsure", "पता न हो तो खाली छोड़ें", "ખબર ન હોય તો ખાલી રાખો"], ["📏 Don't know? Estimate it with a measuring tape", "📏 नहीं पता? इंची टेप से अंदाज़ा लगाएँ", "📏 ખબર નથી? માપપટ્ટીથી અંદાજ કાઢો"],
    ["Use a soft tape, measure on bare skin, relaxed (don't suck in!). This is the US Navy method — usually within 3–4%.", "नरम टेप से, सीधे त्वचा पर, आराम से नापें (पेट अंदर न खींचें!)। यह US Navy तरीका है — आमतौर पर 3–4% तक सही।", "નરમ ટેપથી, સીધા ચામડી પર, આરામથી માપો (પેટ અંદર ન ખેંચો!). આ US Navy પદ્ધતિ છે — સામાન્ય રીતે 3–4% સુધી સાચી."],
    ["Neck", "गर्दन", "ગરદન"], ["Waist", "कमर", "કમર"], ["Hips", "कूल्हे", "નિતંબ"], ["just below Adam's apple", "गले की गाँठ के ठीक नीचे", "ગળાની ગાંઠની બરાબર નીચે"], ["narrowest point", "सबसे पतली जगह", "સૌથી પાતળી જગ્યા"], ["at belly button", "नाभि पर", "નાભિ પર"], ["widest point", "सबसे चौड़ी जगह", "સૌથી પહોળી જગ્યા"],
    ["Enter your measurements", "अपने माप भरें", "તમારા માપ ભરો"], ["Use this", "यह इस्तेमाल करें", "આ વાપરો"],
    ["Any health conditions?", "कोई बीमारी?", "કોઈ બીમારી?"], ["(select all that apply)", "(जो लागू हों सब चुनें)", "(લાગુ પડે તે બધું પસંદ કરો)"],
    ["Diabetes / pre-diabetes", "डायबिटीज़ / प्री-डायबिटीज़", "ડાયાબિટીસ / પ્રી-ડાયાબિટીસ"], ["High BP", "हाई बीपी", "હાઈ બીપી"], ["Thyroid", "थायरॉइड", "થાઇરોઇડ"], ["PCOS / PCOD", "PCOS / PCOD", "PCOS / PCOD"], ["High cholesterol", "हाई कोलेस्ट्रॉल", "હાઈ કોલેસ્ટ્રોલ"],
    ["Acidity / IBS", "एसिडिटी / IBS", "એસિડિટી / IBS"], ["Fatty liver", "फ़ैटी लिवर", "ફેટી લિવર"], ["High uric acid / gout", "हाई यूरिक एसिड / गठिया", "હાઈ યુરિક એસિડ / સંધિવા"], ["Anaemia (low iron)", "खून की कमी (आयरन कम)", "લોહીની ઉણપ (આયર્ન ઓછું)"], ["Kidney problem", "किडनी की समस्या", "કિડનીની સમસ્યા"], ["Menopause", "मेनोपॉज़", "મેનોપોઝ"],
    ["Do you take regular medicines?", "क्या आप रोज़ कोई दवा लेते हैं?", "શું તમે રોજ કોઈ દવા લો છો?"], ["Food allergies / intolerances", "खाने से एलर्जी", "ખોરાકની એલર્જી"], ["Lactose / dairy", "लैक्टोज़ / दूध", "લેક્ટોઝ / દૂધ"], ["Gluten", "ग्लूटेन", "ગ્લુટેન"], ["Nuts / peanuts", "मेवे / मूँगफली", "સૂકો મેવો / મગફળી"], ["Soy", "सोया", "સોયા"],
    ["Favourite cuisine", "पसंदीदा खाना", "મનપસંદ ભોજન"], ["Mix it up", "सब कुछ", "બધું જ"], ["North Indian", "उत्तर भारतीय", "ઉત્તર ભારતીય"], ["South Indian", "दक्षिण भारतीय", "દક્ષિણ ભારતીય"], ["Gujarati", "गुजराती", "ગુજરાતી"], ["Continental", "कॉन्टिनेंटल", "કોન્ટિનેન્ટલ"],
    ["Meals per day", "दिन में कितनी बार खाना", "દિવસમાં કેટલી વાર ભોજન"], ["3 meals", "3 बार", "3 વાર"], ["4 meals", "4 बार", "4 વાર"], ["5 meals", "5 बार", "5 વાર"], ["6 meals", "6 बार", "6 વાર"], ["Next: your routine →", "आगे: आपकी दिनचर्या →", "આગળ: તમારી દિનચર્યા →"],
    // step 3
    ["Last step: your routine", "आख़िरी चरण: आपकी दिनचर्या", "છેલ્લું પગલું: તમારી દિનચર્યા"], ["Step 3 of 3 — so meal times, foods and portions fit your real life.", "चरण 3/3 — ताकि खाने का समय, खाना और मात्रा आपकी असली ज़िंदगी से मेल खाए।", "પગલું 3/3 — જેથી ભોજનનો સમય, ખોરાક અને માત્રા તમારા રોજિંદા જીવન સાથે મેળ ખાય."],
    ["🎯 Your target", "🎯 आपका लक्ष्य", "🎯 તમારું લક્ષ્ય"], ["Target weight", "लक्ष्य वज़न", "લક્ષ્ય વજન"], ["(optional)", "(वैकल्पिक)", "(વૈકલ્પિક)"], ["By when?", "कब तक?", "ક્યાં સુધીમાં?"],
    ["🏋️ Workout", "🏋️ व्यायाम", "🏋️ કસરત"], ["When do you usually work out?", "आप आमतौर पर व्यायाम कब करते हैं?", "તમે સામાન્ય રીતે કસરત ક્યારે કરો છો?"], ["I don't work out", "मैं व्यायाम नहीं करता/करती", "હું કસરત નથી કરતો/કરતી"], ["Morning", "सुबह", "સવાર"], ["Evening", "शाम", "સાંજ"], ["Night", "रात", "રાત"],
    ["What kind?", "किस तरह का?", "કયા પ્રકારની?"], ["Gym / weights", "जिम / वेट", "જિમ / વેઇટ"], ["Walking / running", "चलना / दौड़ना", "ચાલવું / દોડવું"], ["Yoga", "योग", "યોગ"], ["Sports", "खेल", "રમતગમત"],
    ["⏰ Your day", "⏰ आपका दिन", "⏰ તમારો દિવસ"], ["Wake-up time", "उठने का समय", "ઉઠવાનો સમય"], ["Bedtime", "सोने का समय", "સૂવાનો સમય"], ["🌙 I work night shifts", "🌙 मैं नाइट शिफ़्ट करता/करती हूँ", "🌙 હું નાઇટ શિફ્ટ કરું છું"],
    ["Meal times will follow your own day — even if you sleep in the daytime.", "खाने का समय आपके दिन के हिसाब से होगा — चाहे आप दिन में सोते हों।", "ભોજનનો સમય તમારા દિવસ પ્રમાણે રહેશે — ભલે તમે દિવસે સૂતા હો."],
    ["🍽️ Food preferences", "🍽️ खाने की पसंद", "🍽️ ખાવાની પસંદ"], ["Foods you don't eat or dislike", "जो खाना आप नहीं खाते या पसंद नहीं", "જે ખોરાક તમે નથી ખાતા કે નથી ગમતો"],
    ["Anything else?", "और कुछ?", "બીજું કંઈ?"], ["(comma separated, e.g. mushroom, brinjal)", "(कॉमा लगाकर, जैसे mushroom, brinjal)", "(અલ્પવિરામથી, જેમ કે mushroom, brinjal)"],
    ["Food budget", "खाने का बजट", "ભોજનનું બજેટ"], ["Low", "कम", "ઓછું"], ["Simple, affordable foods", "सादा, सस्ता खाना", "સાદું, સસ્તું ભોજન"], ["Medium", "मध्यम", "મધ્યમ"], ["Everyday mix", "रोज़ का मिक्स", "રોજનું મિશ્રણ"], ["No limit", "कोई सीमा नहीं", "કોઈ મર્યાદા નહીં"], ["Include quinoa, nuts, berries", "क्विनोआ, मेवे, बेरी शामिल", "ક્વિનોઆ, સૂકો મેવો, બેરી સાથે"],
    ["Where do you usually eat?", "आप आमतौर पर कहाँ खाते हैं?", "તમે સામાન્ય રીતે ક્યાં જમો છો?"], ["Home-cooked", "घर का खाना", "ઘરનું ભોજન"], ["Office tiffin", "ऑफ़िस टिफ़िन", "ઓફિસ ટિફિન"], ["Hostel / PG mess", "हॉस्टल / PG मेस", "હોસ્ટેલ / PG મેસ"], ["Eating out", "बाहर का खाना", "બહારનું ભોજન"],
    ["☕ Tea & coffee", "☕ चाय और कॉफ़ी", "☕ ચા અને કોફી"], ["Cups a day (with milk)", "दिन में कितने कप (दूध वाली)", "દિવસમાં કેટલા કપ (દૂધવાળી)"], ["Sugar per cup", "हर कप में चीनी", "દરેક કપમાં ખાંડ"],
    ["🙏 Fasting", "🙏 व्रत / उपवास", "🙏 વ્રત / ઉપવાસ"], ["Do you keep any fasts?", "क्या आप कोई व्रत रखते हैं?", "શું તમે કોઈ વ્રત રાખો છો?"], ["No fasting", "कोई व्रत नहीं", "કોઈ વ્રત નહીં"], ["Navratri", "नवरात्रि", "નવરાત્રી"], ["Ekadashi", "एकादशी", "એકાદશી"], ["Jain tithi / upvas", "जैन तिथि / उपवास", "જૈન તિથિ / ઉપવાસ"], ["Ramzan (roza)", "रमज़ान (रोज़ा)", "રમઝાન (રોઝા)"], ["Intermittent fasting 16:8", "इंटरमिटेंट फ़ास्टिंग 16:8", "ઇન્ટરમિટન્ટ ફાસ્ટિંગ 16:8"],
    ["💧 Lifestyle", "💧 जीवनशैली", "💧 જીવનશૈલી"], ["Glasses of water you drink now", "अभी आप कितने गिलास पानी पीते हैं", "હાલ તમે કેટલા ગ્લાસ પાણી પીઓ છો"], ["Hours of sleep", "कितने घंटे सोते हैं", "કેટલા કલાક ઊંઘો છો"], ["Do you smoke?", "क्या आप धूम्रपान करते हैं?", "શું તમે ધૂમ્રપાન કરો છો?"],
    ["Alcohol", "शराब", "દારૂ"], ["Never", "कभी नहीं", "ક્યારેય નહીં"], ["Sometimes", "कभी-कभी", "ક્યારેક"], ["Weekly+", "हर हफ़्ते", "દર અઠવાડિયે"], ["Show my diet chart →", "मेरा डाइट चार्ट दिखाएँ →", "મારો ડાયેટ ચાર્ટ બતાવો →"],
    // dislikes chips
    ["Paneer", "पनीर", "પનીર"], ["Eggs", "अंडे", "ઈંડા"], ["Chicken", "चिकन", "ચિકન"], ["Fish", "मछली", "માછલી"], ["Tofu", "टोफ़ू", "ટોફુ"], ["Soya", "सोया", "સોયા"], ["Oats", "ओट्स", "ઓટ્સ"], ["Curd / raita", "दही / रायता", "દહીં / રાયતું"], ["Milk", "दूध", "દૂધ"],
    ["Bhindi", "भिंडी", "ભીંડા"], ["Lauki", "लौकी", "દૂધી"], ["Cabbage", "पत्ता गोभी", "કોબીજ"], ["Spinach", "पालक", "પાલક"], ["Rajma", "राजमा", "રાજમા"], ["Chole", "छोले", "છોલે"], ["Peanuts", "मूँगफली", "મગફળી"], ["Quinoa", "क्विनोआ", "ક્વિનોઆ"], ["Banana", "केला", "કેળું"], ["Dates", "खजूर", "ખજૂર"], ["Coconut", "नारियल", "નાળિયેર"], ["Sprouts", "अंकुरित", "ફણગાવેલા"], ["Besan", "बेसन", "બેસન"],
    // dashboard
    ["🔄 New meal ideas", "🔄 नए खाने के आइडिया", "🔄 નવા ભોજનના આઇડિયા"], ["✏️ Edit details", "✏️ जानकारी बदलें", "✏️ માહિતી બદલો"], ["⬇️ Print / PDF", "⬇️ प्रिंट / PDF", "⬇️ પ્રિન્ટ / PDF"],
    ["Answer a few more questions", "कुछ और सवालों के जवाब दें", "થોડા વધુ પ્રશ્નોના જવાબ આપો"], ["(health, routine, food likes, fasting) to make this plan fit you better.", "(सेहत, दिनचर्या, पसंद, व्रत) ताकि यह प्लान आपके लिए और सही बने।", "(તંદુરસ્તી, દિનચર્યા, પસંદ, વ્રત) જેથી આ પ્લાન તમારા માટે વધુ યોગ્ય બને."],
    ["Daily calories", "रोज़ की कैलोरी", "રોજની કેલરી"], ["Macros / day", "मैक्रो / दिन", "મેક્રો / દિવસ"], ["Water", "पानी", "પાણી"], ["L/day", "लीटर/दिन", "લિટર/દિવસ"],
    ["Healthy", "स्वस्थ", "તંદુરસ્ત"], ["Underweight", "कम वज़न", "ઓછું વજન"], ["Overweight", "ज़्यादा वज़न", "વધુ વજન"], ["Obese", "मोटापा", "સ્થૂળતા"],
    ["📈 Your progress", "📈 आपकी प्रगति", "📈 તમારી પ્રગતિ"], ["Started", "शुरुआत", "શરૂઆત"], ["Now", "अभी", "હવે"], ["Change", "बदलाव", "ફેરફાર"], ["Set a target weight in", "अपना लक्ष्य वज़न", "તમારું લક્ષ્ય વજન"], ["your details", "अपनी जानकारी में भरें", "તમારી માહિતીમાં ભરો"], ["to see your finish date.", "ताकि आपको पूरा होने की तारीख़ दिखे।", "જેથી પૂરું થવાની તારીખ દેખાય."],
    ["Log weight", "वज़न दर्ज करें", "વજન નોંધો"], ["Today's weight", "आज का वज़न", "આજનું વજન"], ["✅ Logged today.", "✅ आज दर्ज हो गया।", "✅ આજે નોંધાઈ ગયું."], ["Weigh once a week, same day, in the morning before breakfast.", "हफ़्ते में एक बार, एक ही दिन, सुबह नाश्ते से पहले वज़न लें।", "અઠવાડિયે એકવાર, એક જ દિવસે, સવારે નાસ્તા પહેલાં વજન કરો."],
    ["✅ Today's check-in", "✅ आज का चेक-इन", "✅ આજનું ચેક-ઇન"], ["Start your streak today", "आज से अपनी लय शुरू करें", "આજથી તમારી સળંગ શરૂઆત કરો"], ["Did you follow today's plan?", "क्या आपने आज का प्लान फ़ॉलो किया?", "શું તમે આજનો પ્લાન અનુસર્યો?"],
    ["💪 Yes", "💪 हाँ", "💪 હા"], ["👍 Partly", "👍 थोड़ा", "👍 થોડું"], ["😅 Not today", "😅 आज नहीं", "😅 આજે નહીં"], ["Water today:", "आज पानी:", "આજે પાણી:"],
    ["Mon", "सोम", "સોમ"], ["Tue", "मंगल", "મંગળ"], ["Wed", "बुध", "બુધ"], ["Thu", "गुरु", "ગુરુ"], ["Fri", "शुक्र", "શુક્ર"], ["Sat", "शनि", "શનિ"], ["Sun", "रवि", "રવિ"],
    ["Monday", "सोमवार", "સોમવાર"], ["Tuesday", "मंगलवार", "મંગળવાર"], ["Wednesday", "बुधवार", "બુધવાર"], ["Thursday", "गुरुवार", "ગુરુવાર"], ["Friday", "शुक्रवार", "શુક્રવાર"], ["Saturday", "शनिवार", "શનિવાર"], ["Sunday", "रविवार", "રવિવાર"],
    ["Breakfast", "नाश्ता", "નાસ્તો"], ["Mid-morning", "दोपहर से पहले", "બપોર પહેલાં"], ["Lunch", "दोपहर का खाना", "બપોરનું ભોજન"], ["Evening snack", "शाम का नाश्ता", "સાંજનો નાસ્તો"], ["Dinner", "रात का खाना", "રાત્રિભોજન"], ["Bedtime", "सोने से पहले", "સૂતા પહેલાં"],
    ["Pre-workout", "व्यायाम से पहले", "કસરત પહેલાં"], ["Dinner (post-workout)", "रात का खाना (व्यायाम के बाद)", "રાત્રિભોજન (કસરત પછી)"], ["Breakfast (post-workout)", "नाश्ता (व्यायाम के बाद)", "નાસ્તો (કસરત પછી)"], ["Sehri", "सहरी", "સહેરી"], ["Iftar", "इफ़्तार", "ઇફ્તાર"], ["Late snack", "देर रात का नाश्ता", "મોડી રાતનો નાસ્તો"],
    ["📖 Recipe", "📖 रेसिपी", "📖 રેસીપી"], ["🔄 Swap", "🔄 बदलें", "🔄 બદલો"], ["You'll need:", "आपको चाहिए:", "તમારે જોઈશે:"], ["Pick one (similar calories):", "एक चुनें (लगभग उतनी ही कैलोरी):", "એક પસંદ કરો (લગભગ સરખી કેલરી):"], ["Finding options…", "विकल्प ढूँढ रहे हैं…", "વિકલ્પો શોધી રહ્યા છીએ…"],
    ["☕ Tea/coffee", "☕ चाय/कॉफ़ी", "☕ ચા/કોફી"], ["through the day", "दिन भर में", "આખા દિવસમાં"], ["already counted in your calories", "आपकी कैलोरी में पहले से गिनी गई", "તમારી કેલરીમાં પહેલેથી ગણાઈ ગઈ"],
    ["Use this on your fasting days instead of the regular plan", "व्रत के दिन सामान्य प्लान की जगह इसे अपनाएँ", "વ્રતના દિવસે સામાન્ય પ્લાનને બદલે આ અપનાવો"],
    ["🛒 Grocery list for the week", "🛒 हफ़्ते की किराना सूची", "🛒 અઠવાડિયાની કરિયાણા યાદી"], ["tick what you have", "जो है उस पर ✓ लगाएँ", "જે છે તેના પર ✓ કરો"],
    ["Plus pantry basics: oil, ghee, salt, spices, ginger-garlic, green chillies.", "साथ में रसोई की बुनियादी चीज़ें: तेल, घी, नमक, मसाले, अदरक-लहसुन, हरी मिर्च।", "સાથે રસોડાની મૂળભૂત વસ્તુઓ: તેલ, ઘી, મીઠું, મસાલા, આદુ-લસણ, લીલા મરચાં."],
    ["📲 Share on WhatsApp", "📲 WhatsApp पर भेजें", "📲 WhatsApp પર મોકલો"], ["📋 Copy list", "📋 सूची कॉपी करें", "📋 યાદી કૉપિ કરો"],
    ["🔔 Daily plan reminder", "🔔 रोज़ का प्लान रिमाइंडर", "🔔 રોજનો પ્લાન રિમાઇન્ડર"], ["Get each morning's meals sent to you. We're switching sending on soon — save your choice now and you'll start receiving them automatically.", "हर सुबह का खाना आपको भेजा जाएगा। भेजना जल्द शुरू होगा — अभी अपनी पसंद सेव करें, फिर अपने आप मिलने लगेगा।", "દરરોજ સવારનું ભોજન તમને મોકલાશે. મોકલવાનું જલ્દી શરૂ થશે — હમણાં તમારી પસંદ સેવ કરો, પછી આપમેળે મળવા લાગશે."],
    ["Off", "बंद", "બંધ"], ["📧 Email", "📧 ईमेल", "📧 ઈમેલ"], ["💬 WhatsApp", "💬 WhatsApp", "💬 WhatsApp"], ["WhatsApp number", "WhatsApp नंबर", "WhatsApp નંબર"], ["Send at", "भेजने का समय", "મોકલવાનો સમય"], ["Save reminder", "रिमाइंडर सेव करें", "રિમાઇન્ડર સેવ કરો"],
    ["Coach's tips for you", "आपके लिए कोच की सलाह", "તમારા માટે કોચની સલાહ"],
    ["🍱 Packing your tiffin", "🍱 टिफ़िन पैक करना", "🍱 ટિફિન પેક કરવું"], ["🏫 Eating smart at the hostel / PG mess", "🏫 हॉस्टल / PG मेस में समझदारी से खाना", "🏫 હોસ્ટેલ / PG મેસમાં સમજદારીથી જમવું"], ["🍽️ How to order when eating out", "🍽️ बाहर खाते समय क्या ऑर्डर करें", "🍽️ બહાર જમતી વખતે શું ઓર્ડર કરવું"],
    // profile
    ["Update your details", "अपनी जानकारी बदलें", "તમારી માહિતી બદલો"], ["Change anything — your chart recalculates instantly.", "कुछ भी बदलें — आपका चार्ट तुरंत फिर से बन जाएगा।", "કંઈ પણ બદલો — તમારો ચાર્ટ તરત ફરી બની જશે."],
    ["👤 Basics", "👤 बुनियादी जानकारी", "👤 મૂળભૂત માહિતી"], ["🩺 Health", "🩺 सेहत", "🩺 તંદુરસ્તી"], ["⏰ Routine, food & lifestyle", "⏰ दिनचर्या, खाना और जीवनशैली", "⏰ દિનચર્યા, ભોજન અને જીવનશૈલી"], ["Save & update chart", "सेव करें और चार्ट अपडेट करें", "સેવ કરો અને ચાર્ટ અપડેટ કરો"],
    // grocery categories + items
    ["Vegetables", "सब्ज़ियाँ", "શાકભાજી"], ["Fruit", "फल", "ફળ"], ["Dal & pulses", "दाल और दलहन", "દાળ અને કઠોળ"], ["Grains & flours", "अनाज और आटा", "અનાજ અને લોટ"], ["Dairy", "दूध-दही", "દૂધ-દહીં"], ["Eggs, meat & fish", "अंडे, मांस और मछली", "ઈંડા, માંસ અને માછલી"], ["Nuts & seeds", "मेवे और बीज", "સૂકો મેવો અને બીજ"], ["Other", "अन्य", "અન્ય"],
    ["Onion", "प्याज़", "ડુંગળી"], ["Tomato", "टमाटर", "ટામેટાં"], ["Mixed vegetables", "मिक्स सब्ज़ियाँ", "મિક્સ શાકભાજી"], ["Spinach (palak)", "पालक", "પાલક"], ["Cucumber", "खीरा", "કાકડી"], ["Capsicum", "शिमला मिर्च", "સિમલા મરચાં"], ["Carrot", "गाजर", "ગાજર"], ["French beans", "फ्रेंच बीन्स", "ફણસી"], ["Methi leaves", "मेथी", "મેથી"], ["Sweet corn", "स्वीट कॉर्न", "મકાઈ"],
    ["Lemon", "नींबू", "લીંબુ"], ["Coriander & mint", "धनिया और पुदीना", "કોથમીર અને ફુદીનો"], ["Potato", "आलू", "બટાકા"], ["Sweet potato", "शकरकंद", "શક્કરિયાં"], ["Apple", "सेब", "સફરજન"], ["Seasonal fruit", "मौसमी फल", "મોસમી ફળ"], ["Berries", "बेरी", "બેરી"], ["Coconut water", "नारियल पानी", "નાળિયેર પાણી"], ["Coconut (fresh / desiccated)", "नारियल (ताज़ा / सूखा)", "નાળિયેર (તાજું / સૂકું)"],
    ["Moong dal", "मूँग दाल", "મગની દાળ"], ["Toor dal", "तूर दाल", "તુવેર દાળ"], ["Chana dal", "चना दाल", "ચણા દાળ"], ["Kabuli chana", "काबुली चना", "કાબુલી ચણા"], ["Roasted chana", "भुने चने", "શેકેલા ચણા"], ["Moong sprouts", "अंकुरित मूँग", "ફણગાવેલા મગ"],
    ["Poha (flattened rice)", "पोहा", "પૌંઆ"], ["Rava / sooji", "रवा / सूजी", "રવો / સોજી"], ["Whole-wheat atta", "गेहूँ का आटा", "ઘઉંનો લોટ"], ["Multigrain / brown bread", "मल्टीग्रेन / ब्राउन ब्रेड", "મલ્ટીગ્રેન / બ્રાઉન બ્રેડ"], ["Rice", "चावल", "ચોખા"], ["Brown rice", "ब्राउन राइस", "બ્રાઉન રાઇસ"], ["Jowar atta", "ज्वार का आटा", "જુવારનો લોટ"], ["Ragi flour", "रागी आटा", "રાગીનો લોટ"],
    ["Daliya (broken wheat)", "दलिया", "ફાડા (દલિયા)"], ["Idli / dosa batter", "इडली / डोसा घोल", "ઇડલી / ઢોસાનું ખીરું"], ["Sabudana", "साबूदाना", "સાબુદાણા"], ["Samak rice (barnyard millet)", "समा के चावल", "સામો"], ["Rajgira atta", "राजगिरा आटा", "રાજગરાનો લોટ"], ["Kuttu atta", "कुट्टू आटा", "કુટ્ટુનો લોટ"],
    ["Curd / dahi", "दही", "દહીં"], ["Greek yogurt / hung curd", "ग्रीक योगर्ट / टंगा दही", "ગ્રીક યોગર્ટ / મસ્કો દહીં"], ["Chicken (boneless)", "चिकन (बोनलेस)", "ચિકન (બોનલેસ)"], ["Fish (rohu / salmon)", "मछली (रोहू / सैल्मन)", "માછલી (રોહુ / સૅલ્મન)"],
    ["Soya chunks", "सोया चंक्स", "સોયા ચંક્સ"], ["Soy milk", "सोया दूध", "સોયા દૂધ"], ["Roasted soya nuts", "भुने सोया नट्स", "શેકેલા સોયા નટ્સ"], ["Almonds", "बादाम", "બદામ"], ["Walnuts", "अखरोट", "અખરોટ"], ["Chia seeds", "चिया बीज", "ચિયા બીજ"], ["Peanut butter", "पीनट बटर", "પીનટ બટર"], ["Mixed nuts", "मिक्स मेवे", "મિક્સ સૂકો મેવો"], ["Makhana", "मखाना", "મખાણા"],
    ["Hummus", "हमस", "હમસ"], ["Green tea", "ग्रीन टी", "ગ્રીન ટી"], ["Coffee", "कॉफ़ी", "કોફી"], ["Turmeric", "हल्दी", "હળદર"],
    // calorie pace chart
    ["How fast?", "कितनी तेज़ी से?", "કેટલી ઝડપથી?"], ["(daily calories for each pace)", "(हर रफ़्तार के लिए रोज़ की कैलोरी)", "(દરેક ઝડપ માટે રોજની કેલરી)"],
    ["Maintain weight", "वज़न बनाए रखें", "વજન જાળવો"], ["Mild weight loss", "हल्का वज़न घटाना", "હળવું વજન ઘટાડવું"], ["Weight loss", "वज़न घटाना", "વજન ઘટાડવું"], ["Extreme weight loss", "तेज़ी से वज़न घटाना", "ઝડપથી વજન ઘટાડવું"],
    ["Mild weight gain", "हल्का वज़न बढ़ाना", "હળવું વજન વધારવું"], ["Weight gain", "वज़न बढ़ाना", "વજન વધારવું"], ["Fast weight gain", "तेज़ी से वज़न बढ़ाना", "ઝડપથી વજન વધારવું"],
    ["Calories/day", "कैलोरी/दिन", "કેલરી/દિવસ"], ["Short-term only", "सिर्फ़ थोड़े समय के लिए", "ફક્ત થોડા સમય માટે"], ["minimum safe level", "न्यूनतम सुरक्षित स्तर", "લઘુત્તમ સુરક્ષિત સ્તર"],
    ["Only offered when BMI is 25 or above", "सिर्फ़ BMI 25 या उससे ज़्यादा होने पर", "ફક્ત BMI 25 કે તેથી વધુ હોય ત્યારે"], ["Not during pregnancy or breastfeeding", "गर्भावस्था या स्तनपान में नहीं", "ગર્ભાવસ્થા કે સ્તનપાન દરમિયાન નહીં"],
    ["Not under 18 — you're still growing", "18 से कम उम्र में नहीं — शरीर अभी बढ़ रहा है", "18થી ઓછી ઉંમરે નહીં — શરીર હજી વધી રહ્યું છે"], ["Your BMI is already below the healthy range", "आपका BMI पहले से स्वस्थ सीमा से कम है", "તમારું BMI પહેલેથી તંદુરસ્ત મર્યાદાથી ઓછું છે"],
    ["Not with a kidney problem", "किडनी की समस्या में नहीं", "કિડનીની સમસ્યામાં નહીં"], ["Your plan follows pregnancy / breastfeeding needs", "आपका प्लान गर्भावस्था / स्तनपान की ज़रूरतों के हिसाब से है", "તમારો પ્લાન ગર્ભાવસ્થા / સ્તનપાનની જરૂરિયાત પ્રમાણે છે"],
    ["🔀 Zigzag calorie cycling", "🔀 ज़िगज़ैग कैलोरी साइकलिंग", "🔀 ઝિગઝેગ કેલરી સાયકલિંગ"],
    ["Eat less on weekdays and at maintenance on the weekend — same weekly calories, easier to stick to and helps avoid plateaus.", "हफ़्ते के दिनों में कम और वीकेंड पर सामान्य खाएँ — हफ़्ते की कुल कैलोरी वही, निभाना आसान और वज़न अटकने से बचाव।", "અઠવાડિયાના દિવસોમાં ઓછું અને વીકએન્ડમાં સામાન્ય ખાઓ — અઠવાડિયાની કુલ કેલરી એટલી જ, નિભાવવું સરળ અને વજન અટકતું અટકાવે."],
    ["Zigzag would take your weekdays below the minimum safe calories, so it isn't available at this pace.", "ज़िगज़ैग से हफ़्ते के दिनों की कैलोरी सुरक्षित सीमा से कम हो जाएगी, इसलिए इस रफ़्तार पर यह उपलब्ध नहीं है।", "ઝિગઝેગથી અઠવાડિયાના દિવસોની કેલરી સુરક્ષિત મર્યાદાથી ઓછી થઈ જશે, એટલે આ ઝડપે તે ઉપલબ્ધ નથી."],
    ["Fill in gender, age, height, weight and activity to see your daily calories.", "अपनी रोज़ की कैलोरी देखने के लिए लिंग, उम्र, लंबाई, वज़न और सक्रियता भरें।", "તમારી રોજની કેલરી જોવા માટે જાતિ, ઉંમર, ઊંચાઈ, વજન અને સક્રિયતા ભરો."],
    ["🎯 Your calorie plan", "🎯 आपका कैलोरी प्लान", "🎯 તમારો કેલરી પ્લાન"], ["tap a row to switch", "बदलने के लिए किसी पंक्ति पर टैप करें", "બદલવા માટે કોઈ પંક્તિ પર ટેપ કરો"], ["Zigzag off", "ज़िगज़ैग बंद", "ઝિગઝેગ બંધ"], ["Zigzag on 🔀", "ज़िगज़ैग चालू 🔀", "ઝિગઝેગ ચાલુ 🔀"],
    // home overview
    ["Home", "होम", "હોમ"], ["Grocery", "किराना", "કરિયાણું"], ["📅 Full 7-day chart", "📅 पूरा 7 दिन का चार्ट", "📅 આખો 7 દિવસનો ચાર્ટ"], ["🔥 Today's calories", "🔥 आज की कैलोरी", "🔥 આજની કેલરી"], ["kcal target", "kcal लक्ष्य", "kcal લક્ષ્ય"],
    ["Your first meal is coming up", "आपका पहला खाना आने वाला है", "તમારું પહેલું ભોજન આવી રહ્યું છે"], ["🍽️ Next meal", "🍽️ अगला खाना", "🍽️ આગળનું ભોજન"], ["🍽️ Tomorrow first", "🍽️ कल का पहला खाना", "🍽️ કાલનું પહેલું ભોજન"],
    ["💧 Water", "💧 पानी", "💧 પાણી"], ["glasses", "गिलास", "ગ્લાસ"], ["+ 1 glass", "+ 1 गिलास", "+ 1 ગ્લાસ"], ["✅ Daily check-in", "✅ रोज़ का चेक-इन", "✅ રોજનું ચેક-ઇન"],
    ["⚖️ Weight", "⚖️ वज़न", "⚖️ વજન"], ["Log weight →", "वज़न दर्ज करें →", "વજન નોંધો →"], ["Set a target weight", "लक्ष्य वज़न तय करें", "લક્ષ્ય વજન નક્કી કરો"], ["📏 BMI", "📏 BMI", "📏 BMI"],
    ["🥗 Daily macros", "🥗 रोज़ के मैक्रो", "🥗 રોજના મેક્રો"], ["Protein", "प्रोटीन", "પ્રોટીન"], ["Carbs", "कार्ब्स", "કાર્બ્સ"], ["Fat", "फ़ैट", "ફેટ"],
    ["👤 My details", "👤 मेरी जानकारी", "👤 મારી માહિતી"], ["Edit →", "बदलें →", "બદલો →"], ["Body", "शरीर", "શરીર"], ["Diet", "डाइट", "ડાયેટ"], ["Plan", "प्लान", "પ્લાન"], ["Workout", "व्यायाम", "કસરત"], ["Health", "सेहत", "તંદુરસ્તી"], ["Fasting", "व्रत", "વ્રત"], ["None", "कोई नहीं", "કોઈ નહીં"],
    ["Swap or see recipes →", "बदलें या रेसिपी देखें →", "બદલો કે રેસીપી જુઓ →"], ["Coach's tip of the day:", "आज की कोच सलाह:", "આજની કોચ સલાહ:"],
    ["7-day chart", "7 दिन का चार्ट", "7 દિવસનો ચાર્ટ"], ["Grocery list", "किराना सूची", "કરિયાણા યાદી"], ["Edit details", "जानकारी बदलें", "માહિતી બદલો"], ["Share today", "आज का प्लान भेजें", "આજનો પ્લાન મોકલો"],
    // DOB & password
    ["Date of birth", "जन्म तिथि", "જન્મ તારીખ"], ["Please enter your date of birth.", "कृपया अपनी जन्म तिथि डालें।", "કૃપા કરી તમારી જન્મ તારીખ લખો."],
    ["Date of birth must be a real date and you must be 13–100 years old.", "जन्म तिथि सही होनी चाहिए और उम्र 13–100 साल के बीच होनी चाहिए।", "જન્મ તારીખ સાચી હોવી જોઈએ અને ઉંમર 13–100 વર્ષ વચ્ચે હોવી જોઈએ."],
    ["Fill in gender, date of birth, height, weight and activity to see your daily calories.", "अपनी रोज़ की कैलोरी देखने के लिए लिंग, जन्म तिथि, लंबाई, वज़न और सक्रियता भरें।", "તમારી રોજની કેલરી જોવા માટે જાતિ, જન્મ તારીખ, ઊંચાઈ, વજન અને સક્રિયતા ભરો."],
    ["Set a new password", "नया पासवर्ड बनाएँ", "નવો પાસવર્ડ બનાવો"], ["Security", "सुरक्षा", "સુરક્ષા"],
    ["Your password was reset to your date of birth by our team. Please choose a new one to keep your account safe.", "हमारी टीम ने आपका पासवर्ड आपकी जन्म तिथि पर रीसेट किया है। अपना अकाउंट सुरक्षित रखने के लिए नया पासवर्ड चुनें।", "અમારી ટીમે તમારો પાસવર્ડ તમારી જન્મ તારીખ પર રીસેટ કર્યો છે. તમારું ખાતું સુરક્ષિત રાખવા નવો પાસવર્ડ પસંદ કરો."],
    ["Current password (your date of birth as DDMMYYYY)", "मौजूदा पासवर्ड (जन्म तिथि DDMMYYYY में)", "હાલનો પાસવર્ડ (જન્મ તારીખ DDMMYYYY માં)"], ["Current password", "मौजूदा पासवर्ड", "હાલનો પાસવર્ડ"],
    ["New password", "नया पासवर्ड", "નવો પાસવર્ડ"], ["(min 6, not your date of birth)", "(कम से कम 6, जन्म तिथि नहीं)", "(ઓછામાં ઓછા 6, જન્મ તારીખ નહીં)"], ["Confirm new password", "नया पासवर्ड दोबारा", "નવો પાસવર્ડ ફરીથી"],
    ["Save new password", "नया पासवर्ड सेव करें", "નવો પાસવર્ડ સેવ કરો"], ["🔒 Change password", "🔒 पासवर्ड बदलें", "🔒 પાસવર્ડ બદલો"], ["Password changed 🔒", "पासवर्ड बदल गया 🔒", "પાસવર્ડ બદલાઈ ગયો 🔒"],
    ["Current password is wrong.", "मौजूदा पासवर्ड गलत है।", "હાલનો પાસવર્ડ ખોટો છે."], ["New passwords don't match.", "नए पासवर्ड मेल नहीं खाते।", "નવા પાસવર્ડ મેળ ખાતા નથી."], ["Don't use your date of birth as your password.", "जन्म तिथि को पासवर्ड न बनाएँ।", "જન્મ તારીખને પાસવર્ડ ન બનાવો."],
    ["Your account has been deactivated. Please contact Make My Meal support.", "आपका अकाउंट निष्क्रिय कर दिया गया है। कृपया Make My Meal सपोर्ट से संपर्क करें।", "તમારું ખાતું નિષ્ક્રિય કરાયું છે. કૃપા કરી Make My Meal સપોર્ટનો સંપર્ક કરો."],
    // toasts & common errors
    ["Your chart is ready 🎉", "आपका चार्ट तैयार है 🎉", "તમારો ચાર્ટ તૈયાર છે 🎉"], ["Saved — chart updated 💪", "सेव हो गया — चार्ट अपडेट 💪", "સેવ થયું — ચાર્ટ અપડેટ 💪"], ["Fresh meal ideas loaded 🥗", "नए खाने के आइडिया आ गए 🥗", "નવા ભોજનના આઇડિયા આવી ગયા 🥗"],
    ["Meal swapped 👍", "खाना बदल दिया 👍", "ભોજન બદલાઈ ગયું 👍"], ["Weight logged — plan updated 📈", "वज़न दर्ज — प्लान अपडेट 📈", "વજન નોંધાયું — પ્લાન અપડેટ 📈"], ["Great work! 💪", "शाबाश! 💪", "શાબાશ! 💪"], ["Every bit counts 👍", "हर छोटा कदम मायने रखता है 👍", "દરેક નાનું પગલું મહત્વનું છે 👍"],
    ["Tomorrow's a new day 🌱", "कल नया दिन है 🌱", "કાલે નવો દિવસ છે 🌱"], ["Water goal done 💧", "पानी का लक्ष्य पूरा 💧", "પાણીનું લક્ષ્ય પૂરું 💧"], ["Reminder saved 🔔", "रिमाइंडर सेव हो गया 🔔", "રિમાઇન્ડર સેવ થયું 🔔"], ["Reminders off", "रिमाइंडर बंद", "રિમાઇન્ડર બંધ"], ["List copied 📋", "सूची कॉपी हो गई 📋", "યાદી કૉપિ થઈ 📋"],
    ["Logged out. See you at the next meal!", "लॉग आउट हो गया। अगले खाने पर मिलते हैं!", "લૉગ આઉટ થયું. આગલા ભોજને મળીએ!"], ["Wrong email or password.", "ईमेल या पासवर्ड गलत है।", "ઈમેલ અથવા પાસવર્ડ ખોટો છે."], ["Please log in again.", "कृपया फिर से लॉग इन करें।", "કૃપા કરી ફરી લૉગ ઇન કરો."],
    ["An account with this email already exists. Please log in.", "इस ईमेल से अकाउंट पहले से है। कृपया लॉग इन करें।", "આ ઈમેલથી ખાતું પહેલેથી છે. કૃપા કરી લૉગ ઇન કરો."], ["Please enter a valid email.", "कृपया सही ईमेल डालें।", "કૃપા કરી સાચો ઈમેલ લખો."], ["Password must be at least 6 characters.", "पासवर्ड कम से कम 6 अक्षर का होना चाहिए।", "પાસવર્ડ ઓછામાં ઓછા 6 અક્ષરનો હોવો જોઈએ."],
    ["Please choose male or female.", "कृपया पुरुष या महिला चुनें।", "કૃપા કરી પુરુષ કે સ્ત્રી પસંદ કરો."], ["Please choose your goal.", "कृपया अपना लक्ष्य चुनें।", "કૃપા કરી તમારું લક્ષ્ય પસંદ કરો."], ["Please choose a diet type.", "कृपया डाइट का प्रकार चुनें।", "કૃપા કરી ડાયેટનો પ્રકાર પસંદ કરો."],
  ];
  const IDX = { hi: 1, gu: 2 };
  const DICT = { hi: new Map(), gu: new Map() };
  for (const r of ROWS) { DICT.hi.set(r[0], r[1]); DICT.gu.set(r[0], r[2]); }

  // text that contains numbers or names
  const W = { hi: { meals: "बार", meal: "बार", weighins: "बार वज़न", glasses: "गिलास" }, gu: { meals: "વાર", meal: "વાર", weighins: "વાર વજન", glasses: "ગ્લાસ" } };
  const PLAN = { hi: { "Fat loss": "फ़ैट लॉस", Maintenance: "मेंटेनेंस", "Muscle gain": "मसल गेन" }, gu: { "Fat loss": "ફેટ લોસ", Maintenance: "મેન્ટેનન્સ", "Muscle gain": "મસલ ગેન" } };
  const PATTERNS = [
    [/^Nice, (.+)! A few health questions$/, (l, m) => (l === "hi" ? `बढ़िया, ${m[1]}! सेहत से जुड़े कुछ सवाल` : `સરસ, ${m[1]}! તંદુરસ્તી વિશે થોડા પ્રશ્નો`)],
    [/^(.+)'s diet chart$/, (l, m) => (l === "hi" ? `${m[1]} का डाइट चार्ट` : `${m[1]}નો ડાયેટ ચાર્ટ`)],
    [/^(Fat loss|Maintenance|Muscle gain) plan · (\d+) kcal\/day(.*)$/, (l, m) => `${PLAN[l][m[1]]} ${l === "hi" ? "प्लान" : "પ્લાન"} · ${m[2]} kcal/${l === "hi" ? "दिन" : "દિવસ"}${m[3]}`],
    [/^(\d+) meals?$/, (l, m) => `${m[1]} ${W[l].meals}`],
    [/^(\d+) weigh-ins?$/, (l, m) => `${m[1]} ${W[l].weighins}`],
    [/^🔥 (\d+)-day streak$/, (l, m) => (l === "hi" ? `🔥 लगातार ${m[1]} दिन` : `🔥 સળંગ ${m[1]} દિવસ`)],
    [/^(\d+) \/ (\d+) glasses$/, (l, m) => `${m[1]} / ${m[2]} ${W[l].glasses}`],
    [/^≈ (\d+) glasses$/, (l, m) => `≈ ${m[1]} ${W[l].glasses}`],
    [/^Healthy weight for you: (.+) kg$/, (l, m) => (l === "hi" ? `आपके लिए स्वस्थ वज़न: ${m[1]} kg` : `તમારા માટે તંદુરસ્ત વજન: ${m[1]} kg`)],
    [/^📲 Share (\w+)'s plan on WhatsApp$/, (l, m) => (l === "hi" ? `📲 ${DICT.hi.get(m[1]) || m[1]} का प्लान WhatsApp पर भेजें` : `📲 ${DICT.gu.get(m[1]) || m[1]}નો પ્લાન WhatsApp પર મોકલો`)],
    [/^(\d+) cups? with ([\d.]+) tsp sugar each$/, (l, m) => (l === "hi" ? `${m[1]} कप, हर कप में ${m[2]} चम्मच चीनी` : `${m[1]} કપ, દરેક કપમાં ${m[2]} ચમચી ખાંડ`)],
    [/^Welcome, (.+)! Let's personalise more\.$/, (l, m) => (l === "hi" ? `स्वागत है, ${m[1]}! चलिए और जानकारी भरते हैं।` : `સ્વાગત છે, ${m[1]}! ચાલો વધુ માહિતી ભરીએ.`)],
    [/^(Protein|Carbs|Fat) (\d+)g$/, (l, m) => `${{ hi: { Protein: "प्रोटीन", Carbs: "कार्ब्स", Fat: "फ़ैट" }, gu: { Protein: "પ્રોટીન", Carbs: "કાર્બ્સ", Fat: "ફેટ" } }[l][m[1]]} ${m[2]}g`],
    [/^Fibre: (\d+)g\+$/, (l, m) => (l === "hi" ? `फ़ाइबर: ${m[1]}g+` : `ફાઇબર: ${m[1]}g+`)],
    [/^BMR (\d+) · Maintenance (\d+)(?: · incl\. (\d+) from tea)?$/, (l, m) => (l === "hi" ? `BMR ${m[1]} · मेंटेनेंस ${m[2]}${m[3] ? ` · ${m[3]} चाय से` : ""}` : `BMR ${m[1]} · મેન્ટેનન્સ ${m[2]}${m[3] ? ` · ${m[3]} ચામાંથી` : ""}`)],
    [/^([\d.]+) kg\/week$/, (l, m) => (l === "hi" ? `${m[1]} kg/हफ़्ता` : `${m[1]} kg/અઠવાડિયું`)],
    [/^(⬆️ Higher day|⬇️ Lower day) · target (\d+) kcal$/, (l, m) => `${m[1].startsWith("⬆️") ? (l === "hi" ? "⬆️ ज़्यादा वाला दिन" : "⬆️ વધુ વાળો દિવસ") : (l === "hi" ? "⬇️ कम वाला दिन" : "⬇️ ઓછો વાળો દિવસ")} · ${l === "hi" ? "लक्ष्य" : "લક્ષ્ય"} ${m[2]} kcal`],
    [/^Same weekly total as eating ([\d,]+) every day — the 2 higher days help you stick with it\.$/, (l, m) => (l === "hi" ? `रोज़ ${m[1]} खाने जितनी ही हफ़्ते की कुल कैलोरी — 2 ज़्यादा वाले दिन निभाने में मदद करते हैं।` : `રોજ ${m[1]} ખાવા જેટલી જ અઠવાડિયાની કુલ કેલરી — 2 વધુ વાળા દિવસ નિભાવવામાં મદદ કરે છે.`)],
    [/^(Good morning|Good afternoon|Good evening), (.+) 👋$/, (l, m) => `${{ hi: { "Good morning": "सुप्रभात", "Good afternoon": "नमस्ते", "Good evening": "शुभ संध्या" }, gu: { "Good morning": "સુપ્રભાત", "Good afternoon": "નમસ્તે", "Good evening": "શુભ સાંજ" } }[l][m[1]]}, ${m[2]} 👋`],
    [/^(\d+)-day streak$/, (l, m) => (l === "hi" ? `लगातार ${m[1]} दिन` : `સળંગ ${m[1]} દિવસ`)],
    [/^📅 Today · (\w+)$/, (l, m) => `📅 ${l === "hi" ? "आज" : "આજે"} · ${DICT[l].get(m[1]) || m[1]}`],
    [/^1 standard serving(.*)$/, (l, m) => (l === "hi" ? `1 सामान्य हिस्सा${m[1]}` : `1 સામાન્ય ભાગ${m[1]}`)],
    [/^([\d.]+)× standard serving(.*)$/, (l, m) => (l === "hi" ? `${m[1]}× सामान्य हिस्सा${m[2]}` : `${m[1]}× સામાન્ય ભાગ${m[2]}`)],
  ];

  const LS = "mmm_lang";
  let lang = "en";
  try { lang = localStorage.getItem(LS) || "en"; } catch {}
  if (!IDX[lang]) lang = "en";

  const orig = new WeakMap(); // text node → English
  const SKIP = "script,style,textarea,.brand,[data-noi18n]";
  const isAdmin = () => document.body.classList.contains("is-admin");

  function tr(en) {
    if (lang === "en") return en;
    const d = DICT[lang].get(en);
    if (d) return d;
    for (const [re, fn] of PATTERNS) { const m = re.exec(en); if (m) return fn(lang, m); }
    return null;
  }
  function doText(node) {
    const p = node.parentElement;
    if (!p || p.closest(SKIP)) return;
    let en = orig.get(node);
    const cur = node.nodeValue;
    if (en === undefined || (cur !== en && cur !== node.__mmmLast)) { en = cur; orig.set(node, en); } // app changed the text
    const core = en.trim();
    if (!core) return;
    const t = tr(core);
    const next = t ? en.replace(core, t) : en;
    if (node.nodeValue !== next) { node.__mmmLast = next; node.nodeValue = next; }
  }
  function doAttr(el) {
    if (el.closest(SKIP)) return;
    if (!el.dataset.i18nPh) el.dataset.i18nPh = el.getAttribute("placeholder");
    const en = el.dataset.i18nPh;
    const t = tr(en.trim());
    el.setAttribute("placeholder", t || en);
  }
  function run(root = document.body) {
    if (isAdmin()) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) doText(n);
    (root.querySelectorAll ? root : document).querySelectorAll("[placeholder]").forEach(doAttr);
  }

  let queued = false;
  const obs = new MutationObserver(() => {
    if (queued || lang === "en") return;
    queued = true;
    requestAnimationFrame(() => { queued = false; obs.disconnect(); run(); start(); });
  });
  const start = () => obs.observe(document.body, { childList: true, subtree: true, characterData: true });

  function switcher() {
    if (document.getElementById("langSw")) return;
    const sel = document.createElement("select");
    sel.id = "langSw"; sel.className = "lang-sw"; sel.setAttribute("data-noi18n", ""); sel.setAttribute("aria-label", "Language / भाषा / ભાષા");
    sel.innerHTML = [["en", "EN"], ["hi", "हिंदी"], ["gu", "ગુજરાતી"]].map(([k, t]) => `<option value="${k}" ${k === lang ? "selected" : ""}>${t}</option>`).join("");
    sel.addEventListener("change", () => setLang(sel.value));
    const nav = document.getElementById("nav");
    nav.parentNode.insertBefore(sel, nav);
  }
  function setLang(l) {
    lang = IDX[l] ? l : "en";
    try { localStorage.setItem(LS, lang); } catch {}
    document.documentElement.lang = lang;
    const sel = document.getElementById("langSw"); if (sel) sel.value = lang;
    obs.disconnect(); run(); start();
  }
  function init() { switcher(); document.documentElement.lang = lang; if (lang !== "en") { run(); } start(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.MMM_I18N = { setLang, get lang() { return lang; } };
})();
