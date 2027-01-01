import type { Locale } from "@/i18n";
type Doc = { title: string; lead: string; sections: { t: string; p: string[] }[] };
export type LegalSlug = "privacy" | "terms" | "rights" | "cancellation";
const x = (t: string, ...p: string[]) => ({ t, p });
const docs: Record<LegalSlug, Record<Locale, Doc>> = {
  privacy: {
    en: { title: "Privacy policy", lead: "What we collect, why, and what you can ask us to do.", sections: [
      x("Who is responsible", "Smile Plus Dental Clinic & Implant Center, 1st Floor, Raheman Plaza, Bhalej Road, Anand 388001. Call +91 97249 76002 for any privacy question."),
      x("What we collect", "For a booking: your name, mobile number, email if you give it, the visit type and any note you write.", "For your care: medical and dental history, examination notes, X-rays, photographs, prescriptions, consents and bills."),
      x("Why we use it", "To arrange appointments, treat you, keep the records the law requires and send the messages you have agreed to. We do not sell your data or use it for advertising."),
      x("Who can see it", "Access depends on a staff member’s role. Reception cannot open clinical notes. Access to records is logged.", "Companies that host this system or deliver messages handle data for us under contract. Messages never contain clinical details."),
      x("How long we keep it", "Dental records are kept for at least three years from the start of treatment, and longer where the law or a legal case requires it. Enquiries are deleted when no longer needed."),
      x("Your choices", "You can ask for a copy of your data, a correction, erasure where the law permits it, or withdrawal of a consent. You can also name someone to act for you. Use the patient portal or speak to reception."),
      x("Children", "A parent or guardian must book for and give consent for anyone under 18."),
      x("Cookies and maps", "We use only cookies needed for sign-in and language. The map on the contact page is supplied by Google, which receives your IP address when it loads."),
      x("Complaints", "Tell the clinic first, using the contact page. You may also approach the Data Protection Board of India once its complaint provisions apply.")] },
    gu: { title: "ગોપનીયતા નીતિ", lead: "અમે શું લઈએ છીએ, શા માટે, અને તમે અમને શું કહી શકો.", sections: [
      x("કોણ જવાબદાર છે", "સ્માઇલ પ્લસ ડેન્ટલ ક્લિનિક એન્ડ ઇમ્પ્લાન્ટ સેન્ટર, પહેલો માળ, રહેમાન પ્લાઝા, ભાલેજ રોડ, આણંદ 388001. ગોપનીયતાના પ્રશ્નો માટે +91 97249 76002 પર ફોન કરો."),
      x("અમે શું લઈએ છીએ", "બુકિંગ માટે: નામ, મોબાઇલ નંબર, આપો તો ઈમેલ, મુલાકાતનો પ્રકાર અને તમે લખેલી નોંધ.", "સારવાર માટે: તબીબી અને દાંતનો ઇતિહાસ, તપાસની નોંધ, એક્સ-રે, ફોટા, પ્રિસ્ક્રિપ્શન, સંમતિ અને બિલ."),
      x("શા માટે વાપરીએ છીએ", "એપોઇન્ટમેન્ટ ગોઠવવા, સારવાર કરવા, કાયદા મુજબના રેકોર્ડ રાખવા અને તમે સંમતિ આપેલા સંદેશા મોકલવા. અમે તમારી માહિતી વેચતા નથી કે જાહેરાત માટે વાપરતા નથી."),
      x("કોણ જોઈ શકે", "સ્ટાફની ભૂમિકા પ્રમાણે પ્રવેશ મળે છે. રિસેપ્શન તબીબી નોંધ ખોલી શકતું નથી. રેકોર્ડ જોયાની નોંધ રખાય છે.", "સિસ્ટમ હોસ્ટ કરતી કે સંદેશા પહોંચાડતી કંપનીઓ કરાર હેઠળ કામ કરે છે. સંદેશામાં તબીબી વિગતો હોતી નથી."),
      x("કેટલો સમય રાખીએ છીએ", "દાંતના રેકોર્ડ સારવાર શરૂ થયાથી ઓછામાં ઓછા ત્રણ વર્ષ રખાય છે, અને કાયદો કે કેસ માંગે તો વધુ. જરૂર પૂરી થતાં પૂછપરછ કાઢી નખાય છે."),
      x("તમારી પસંદગી", "તમે માહિતીની નકલ, સુધારો, કાયદો પરવાનગી આપે ત્યાં કાઢી નાખવું કે સંમતિ પાછી ખેંચવી માગી શકો છો. તમારા વતી કોઈને નિયુક્ત પણ કરી શકો છો. પોર્ટલ વાપરો કે રિસેપ્શન સાથે વાત કરો."),
      x("બાળકો", "18 વર્ષથી નાની વ્યક્તિ માટે માતા-પિતા કે વાલીએ બુકિંગ અને સંમતિ આપવી જરૂરી છે."),
      x("કૂકીઝ અને નકશો", "અમે ફક્ત સાઇન ઇન અને ભાષા માટે જરૂરી કૂકીઝ વાપરીએ છીએ. સંપર્ક પાના પરનો નકશો Google આપે છે અને તે લોડ થાય ત્યારે તેને તમારું IP સરનામું મળે છે."),
      x("ફરિયાદ", "પહેલાં સંપર્ક પાના દ્વારા ક્લિનિકને જણાવો. ફરિયાદની જોગવાઈ લાગુ થયા પછી તમે ડેટા પ્રોટેક્શન બોર્ડ ઓફ ઇન્ડિયાનો સંપર્ક પણ કરી શકો છો.")] },
    hi: { title: "गोपनीयता नीति", lead: "हम क्या लेते हैं, क्यों, और आप हमसे क्या कह सकते हैं।", sections: [
      x("कौन ज़िम्मेदार है", "स्माइल प्लस डेंटल क्लिनिक एंड इम्प्लांट सेंटर, पहली मंज़िल, रहेमान प्लाज़ा, भालेज रोड, आणंद 388001। गोपनीयता के सवालों के लिए +91 97249 76002 पर फ़ोन करें।"),
      x("हम क्या लेते हैं", "बुकिंग के लिए: नाम, मोबाइल नंबर, दें तो ईमेल, मुलाकात का प्रकार और आपकी लिखी टिप्पणी।", "उपचार के लिए: मेडिकल और दाँतों का इतिहास, जाँच के नोट, एक्स-रे, तस्वीरें, प्रिस्क्रिप्शन, सहमति और बिल।"),
      x("क्यों उपयोग करते हैं", "अपॉइंटमेंट तय करने, उपचार करने, कानून के अनुसार रिकॉर्ड रखने और आपकी सहमति वाले संदेश भेजने के लिए। हम आपका डेटा नहीं बेचते और विज्ञापन के लिए उपयोग नहीं करते।"),
      x("कौन देख सकता है", "पहुँच स्टाफ़ की भूमिका पर निर्भर है। रिसेप्शन क्लिनिकल नोट नहीं खोल सकता। रिकॉर्ड देखने का हिसाब रखा जाता है।", "सिस्टम होस्ट करने या संदेश पहुँचाने वाली कंपनियाँ अनुबंध के तहत काम करती हैं। संदेशों में मेडिकल जानकारी नहीं होती।"),
      x("कितने समय रखते हैं", "दाँतों के रिकॉर्ड उपचार शुरू होने से कम से कम तीन साल रखे जाते हैं, और कानून या केस की ज़रूरत हो तो ज़्यादा। ज़रूरत ख़त्म होने पर पूछताछ मिटा दी जाती है।"),
      x("आपके विकल्प", "आप डेटा की कॉपी, सुधार, कानून की अनुमति होने पर मिटाना या सहमति वापस लेना माँग सकते हैं। अपनी ओर से किसी को नामित भी कर सकते हैं। पोर्टल का उपयोग करें या रिसेप्शन से बात करें।"),
      x("बच्चे", "18 साल से कम उम्र के लिए माता-पिता या अभिभावक को बुकिंग करनी और सहमति देनी होगी।"),
      x("कुकीज़ और नक्शा", "हम केवल साइन इन और भाषा के लिए ज़रूरी कुकीज़ का उपयोग करते हैं। संपर्क पेज का नक्शा Google देता है और लोड होने पर उसे आपका IP पता मिलता है।"),
      x("शिकायत", "पहले संपर्क पेज से क्लिनिक को बताएँ। शिकायत के प्रावधान लागू होने के बाद आप डेटा प्रोटेक्शन बोर्ड ऑफ़ इंडिया से भी संपर्क कर सकते हैं।")] },
  },
  terms: {
    en: { title: "Terms and conditions", lead: "The rules for using this website and its booking service.", sections: [
      x("Information, not advice", "This site gives general information. It cannot diagnose you and does not replace an examination. In an emergency, go to the nearest hospital."),
      x("Appointments", "A request becomes an appointment only when its status is “Confirmed”. The clinic may need to change a time and will tell you if so."),
      x("Accurate details", "Please give correct contact details and book only for yourself or someone you are allowed to act for."),
      x("Estimates and payment", "An estimate is based on what is known at that time. If it changes, the clinic will explain before continuing. Payment terms are given on your invoice."),
      x("Portal accounts", "Keep your password private and tell the clinic if you think someone else has used your account."),
      x("Governing law", "Indian law applies. Courts with jurisdiction over Anand, Gujarat may hear disputes.")] },
    gu: { title: "નિયમો અને શરતો", lead: "આ વેબસાઇટ અને બુકિંગ સેવા વાપરવાના નિયમો.", sections: [
      x("માહિતી, સલાહ નહીં", "આ સાઇટ સામાન્ય માહિતી આપે છે. તે નિદાન કરી શકતી નથી અને તપાસનો વિકલ્પ નથી. ઇમરજન્સીમાં નજીકની હોસ્પિટલમાં જાઓ."),
      x("એપોઇન્ટમેન્ટ", "સ્થિતિ “કન્ફર્મ” થાય ત્યારે જ વિનંતી એપોઇન્ટમેન્ટ બને છે. ક્લિનિકને સમય બદલવો પડે તો તમને જણાવશે."),
      x("સાચી વિગતો", "સાચી સંપર્ક વિગતો આપો અને ફક્ત તમારા માટે અથવા જેના વતી તમને અધિકાર હોય તેના માટે બુક કરો."),
      x("અંદાજ અને ચુકવણી", "અંદાજ તે સમયે જાણેલી માહિતી પર આધારિત છે. બદલાય તો આગળ વધતાં પહેલાં ક્લિનિક સમજાવશે. ચુકવણીની શરતો બિલ પર હોય છે."),
      x("પોર્ટલ ખાતું", "પાસવર્ડ ખાનગી રાખો. બીજા કોઈએ તમારું ખાતું વાપર્યું હોય તેમ લાગે તો ક્લિનિકને જણાવો."),
      x("લાગુ કાયદો", "ભારતીય કાયદો લાગુ પડે છે. આણંદ, ગુજરાતનું અધિકારક્ષેત્ર ધરાવતી અદાલતો વિવાદ સાંભળી શકે.")] },
    hi: { title: "नियम और शर्तें", lead: "इस वेबसाइट और बुकिंग सेवा के उपयोग के नियम।", sections: [
      x("जानकारी, सलाह नहीं", "यह साइट सामान्य जानकारी देती है। यह निदान नहीं कर सकती और जाँच का विकल्प नहीं है। इमरजेंसी में नज़दीकी अस्पताल जाएँ।"),
      x("अपॉइंटमेंट", "स्थिति “पक्का” होने पर ही अनुरोध अपॉइंटमेंट बनता है। क्लिनिक को समय बदलना पड़े तो आपको बताया जाएगा।"),
      x("सही जानकारी", "सही संपर्क जानकारी दें और केवल अपने लिए या जिसकी ओर से आपको अधिकार हो उसके लिए बुक करें।"),
      x("अनुमान और भुगतान", "अनुमान उस समय की जानकारी पर आधारित होता है। बदले तो आगे बढ़ने से पहले क्लिनिक समझाएगा। भुगतान की शर्तें बिल पर होती हैं।"),
      x("पोर्टल खाता", "पासवर्ड निजी रखें। लगे कि किसी और ने आपका खाता इस्तेमाल किया है तो क्लिनिक को बताएँ।"),
      x("लागू कानून", "भारतीय कानून लागू होता है। आणंद, गुजरात के क्षेत्राधिकार वाली अदालतें विवाद सुन सकती हैं।")] },
  },
  rights: {
    en: { title: "Patient rights and responsibilities", lead: "What you can expect from us, and what helps us care for you.", sections: [
      x("You have the right to", "Know who is treating you and their qualification and registration number.", "Hear your diagnosis, the options, the likely risks and the cost in a language you understand.", "Give or refuse consent, and change your mind. Written consent is taken before any operation or procedure.", "Receive copies of your reports, diagnosis and prescription without a separate charge for the papers.", "Privacy, respect and a second opinion.", "Complain and get an answer."),
      x("Please help us by", "Telling us fully about your health, medicines and allergies.", "Following aftercare instructions and asking if anything is unclear.", "Coming on time, or telling us early if you cannot.", "Treating staff and other patients with respect.", "Paying the agreed charges.")] },
    gu: { title: "દર્દીના અધિકારો અને જવાબદારીઓ", lead: "તમે અમારી પાસેથી શું અપેક્ષા રાખી શકો અને અમને શું મદદ કરે.", sections: [
      x("તમને અધિકાર છે", "તમારી સારવાર કોણ કરે છે, તેમની લાયકાત અને નોંધણી નંબર જાણવાનો.", "નિદાન, વિકલ્પો, સંભવિત જોખમ અને ખર્ચ તમને સમજાય તેવી ભાષામાં જાણવાનો.", "સંમતિ આપવાનો, ના પાડવાનો અને મન બદલવાનો. કોઈ પણ ઓપરેશન કે પ્રક્રિયા પહેલાં લેખિત સંમતિ લેવાય છે.", "રિપોર્ટ, નિદાન અને પ્રિસ્ક્રિપ્શનની નકલ કાગળના અલગ ચાર્જ વિના મેળવવાનો.", "ગોપનીયતા, સન્માન અને બીજો અભિપ્રાય લેવાનો.", "ફરિયાદ કરવાનો અને જવાબ મેળવવાનો."),
      x("અમને આ રીતે મદદ કરો", "તમારા આરોગ્ય, દવાઓ અને એલર્જી વિશે પૂરું જણાવો.", "સારવાર પછીની સૂચનાઓ પાળો અને સમજ ન પડે તો પૂછો.", "સમયસર આવો અથવા ન આવી શકો તો વહેલું જણાવો.", "સ્ટાફ અને બીજા દર્દીઓ સાથે સન્માનથી વર્તો.", "નક્કી થયેલો ખર્ચ ચૂકવો.")] },
    hi: { title: "मरीज़ के अधिकार और ज़िम्मेदारियाँ", lead: "आप हमसे क्या उम्मीद रख सकते हैं और किससे हमें मदद मिलती है।", sections: [
      x("आपका अधिकार है", "यह जानना कि आपका उपचार कौन कर रहा है, उनकी योग्यता और पंजीकरण संख्या।", "निदान, विकल्प, संभावित जोखिम और खर्च अपनी समझ की भाषा में जानना।", "सहमति देना, मना करना और मन बदलना। किसी भी ऑपरेशन या प्रक्रिया से पहले लिखित सहमति ली जाती है।", "रिपोर्ट, निदान और प्रिस्क्रिप्शन की कॉपी काग़ज़ों के अलग शुल्क के बिना पाना।", "गोपनीयता, सम्मान और दूसरी राय।", "शिकायत करना और जवाब पाना।"),
      x("कृपया इस तरह मदद करें", "अपनी सेहत, दवाओं और एलर्जी के बारे में पूरा बताएँ।", "उपचार के बाद के निर्देश मानें और समझ न आए तो पूछें।", "समय पर आएँ या न आ सकें तो पहले बता दें।", "स्टाफ़ और दूसरे मरीज़ों से सम्मान से पेश आएँ।", "तय खर्च का भुगतान करें।")] },
  },
  cancellation: {
    en: { title: "Cancellation policy", lead: "Plans change. Here is how to tell us.", sections: [
      x("Changing or cancelling", "Use “Find my appointment” with your reference and mobile number, or call +91 97249 76002. Online changes close {hours} hours before the appointment."),
      x("Cost", "This website takes no payment for booking and there is no charge for cancelling online."),
      x("If you miss a visit", "We mark it as missed and you can book again. After repeated missed visits, the clinic may ask you to book by phone."),
      x("If we have to cancel", "We will contact you and offer the next suitable time."),
      x("Refunds", "If you have paid in advance for treatment that has not started, ask reception. The clinic will review the request with your invoice.")] },
    gu: { title: "રદ કરવાની નીતિ", lead: "યોજના બદલાઈ શકે. અમને કેવી રીતે જણાવવું તે અહીં છે.", sections: [
      x("બદલવું કે રદ કરવું", "રેફરન્સ અને મોબાઇલ નંબર સાથે “મારી એપોઇન્ટમેન્ટ શોધો” વાપરો અથવા +91 97249 76002 પર ફોન કરો. એપોઇન્ટમેન્ટના {hours} કલાક પહેલાં ઓનલાઇન ફેરફાર બંધ થાય છે."),
      x("ખર્ચ", "આ વેબસાઇટ બુકિંગ માટે કોઈ ચુકવણી લેતી નથી અને ઓનલાઇન રદ કરવાનો કોઈ ચાર્જ નથી."),
      x("મુલાકાત ચૂકી જાઓ તો", "અમે તેને ચૂકેલી તરીકે નોંધીએ છીએ અને તમે ફરી બુક કરી શકો છો. વારંવાર ચૂકાય તો ક્લિનિક ફોનથી બુક કરવા કહી શકે."),
      x("અમારે રદ કરવી પડે તો", "અમે તમારો સંપર્ક કરીને આગલો અનુકૂળ સમય આપીશું."),
      x("રિફંડ", "શરૂ ન થયેલી સારવાર માટે અગાઉથી ચુકવણી કરી હોય તો રિસેપ્શનને પૂછો. ક્લિનિક તમારા બિલ સાથે વિનંતી તપાસશે.")] },
    hi: { title: "रद्द करने की नीति", lead: "योजनाएँ बदल जाती हैं। हमें कैसे बताएँ, यहाँ देखें।", sections: [
      x("बदलना या रद्द करना", "रेफ़रेंस और मोबाइल नंबर के साथ “मेरा अपॉइंटमेंट खोजें” का उपयोग करें या +91 97249 76002 पर फ़ोन करें। अपॉइंटमेंट से {hours} घंटे पहले ऑनलाइन बदलाव बंद हो जाते हैं।"),
      x("खर्च", "यह वेबसाइट बुकिंग के लिए कोई भुगतान नहीं लेती और ऑनलाइन रद्द करने का कोई शुल्क नहीं है।"),
      x("मुलाकात छूट जाए तो", "हम उसे छूटी हुई दर्ज करते हैं और आप फिर बुक कर सकते हैं। बार-बार छूटने पर क्लिनिक फ़ोन से बुक करने को कह सकता है।"),
      x("हमें रद्द करना पड़े तो", "हम आपसे संपर्क करके अगला ठीक समय देंगे।"),
      x("रिफ़ंड", "शुरू न हुए उपचार के लिए पहले भुगतान किया हो तो रिसेप्शन से पूछें। क्लिनिक आपके बिल के साथ अनुरोध देखेगा।")] },
  },
};
export const legalDoc = (slug: LegalSlug, l: Locale) => docs[slug][l];
