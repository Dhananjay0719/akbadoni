// Hindi for the content kept in the admin portal. `memory` holds whole phrases; `rules` cover
// the repeating forms (case numbers, sections, "State of Uttarakhand v. …"), so that new entries
// are largely translated by themselves. Names follow the spellings in the court's own judgements.
// Anything not covered here is shown in English; the admin portal also has Hindi fields.

const COURTS = {
  'Additional Sessions Judge, Vikasnagar, Dehradun': 'अपर सत्र न्यायाधीश, विकासनगर, देहरादून',
  '4th Additional Sessions Judge, Dehradun': 'चतुर्थ अपर सत्र न्यायाधीश, देहरादून',
  '6th Additional Sessions Judge, Dehradun': 'षष्ठम अपर सत्र न्यायाधीश, देहरादून',
  'Additional District & Sessions Judge / FTSC (POCSO), Dehradun': 'अपर जिला एवं सेशन जज / एफ.टी.एस.सी. (पोक्सो), देहरादून',
  'Special Judge (POCSO) / Additional District Judge, Dehradun': 'विशेष न्यायाधीश (पोक्सो) / अपर जिला जज, देहरादून',
  'Fast Track Special Court / Additional District & Sessions Judge, Dehradun': 'फास्ट ट्रैक स्पेशल कोर्ट / अपर जिला एवं सेशन जज, देहरादून',
  'Fast Track Court / Special Judge (POCSO) / Additional Sessions Judge, Dehradun': 'फास्ट ट्रैक कोर्ट / विशेष न्यायाधीश (पोक्सो) / अपर सत्र न्यायाधीश, देहरादून',
};

const PEOPLE = {
  'Ajay Kumar Badoni': 'अजय कुमार बडोनी',
  'Naseem Ahmad': 'नसीम अहमद',
  'Anjali Benjwal': 'अंजली बेंजवाल',
  Vikram: 'विक्रम',
  'Pankaj Tomar': 'पंकज तोमर',
  'Rajni Shukla': 'रजनी शुक्ला',
  'Archana Sagar': 'अर्चना सागर',
  'Ashwini Gaur': 'अश्विनी गौड़',
  'Meena Deopa': 'मीना देउपा',
  'Rajneesh Oberoi': 'रजनीश ओबराय',
  'Manoj Kumar Sharma': 'मनोज कुमार शर्मा',
  Hemraj: 'हेमराज',
  'Rahul Negi': 'राहुल नेगी',
  'Irfan Khan': 'इरफान खान',
  Sherkhan: 'शेरखान',
  'Rahul Saini': 'राहुल सैनी',
  Bhuri: 'भूरी',
  'Parmanand Puri': 'परमानन्द पुरी',
  Praveen: 'प्रवीण',
  'Krishna Bahadur': 'कृष्ण बहादुर',
  Rishabh: 'ऋषभ',
  Nasir: 'नासिर',
  Sabir: 'साबिर',
  'Amar Kumar': 'अमर कुमार',
  'Ram Thapa': 'राम थापा',
  'Vinod Kannaujiya': 'विनोद कन्नौजिया',
  Amit: 'अमित',
  Bunty: 'बंटी',
  Pankaj: 'पंकज',
  'Gurudev Singh': 'गुरूदेव सिंह',
  Sunil: 'सुनील',
  Atul: 'अतुल',
  'Netram Sharma': 'नेतराम शर्मा',
  'Gabbar Singh Rawat': 'गब्बर सिंह रावत',
  'Jeetu Yadav': 'जीतू यादव',
  Rambahadur: 'रामबहादुर',
};

const PLACES = {
  Vikasnagar: 'विकासनगर',
  Dehradun: 'देहरादून',
  Mussoorie: 'मसूरी',
  'Patel Nagar': 'पटेलनगर',
  Sahaspur: 'सहसपुर',
  Kotwali: 'कोतवाली',
  Dalanwala: 'डालनवाला',
  Raipur: 'रायपुर',
  Selaqui: 'सेलाकुई',
  Raiwala: 'रायवाला',
  'Basant Vihar': 'बसंत विहार',
  Rishikesh: 'ऋषिकेश',
  Premnagar: 'प्रेमनगर',
  Uttarakhand: 'उत्तराखण्ड',
};

export const memory = {
  ...COURTS,
  ...PEOPLE,
  ...PLACES,

  // ── Settings ──
  Advocate: 'अधिवक्ता',
  'Adv.': 'अधिवक्ता',
  'Vikasnagar & Dehradun, Uttarakhand': 'विकासनगर एवं देहरादून, उत्तराखण्ड',
  'Over thirty-five years at the Bar in Vikasnagar and Dehradun: criminal trials and appeals, family court, land and IT matters.':
    'विकासनगर एवं देहरादून में पैंतीस वर्षों से अधिक की वकालत: फौजदारी विचारण एवं अपील, पारिवारिक न्यायालय, भूमि तथा आईटी मामले।',
  'The law presumes innocence. The prosecution must prove its case beyond reasonable doubt — and the defence exists to hold it to that standard.':
    'विधि अभियुक्त को निर्दोष मानकर चलती है। अभियोजन को अपना मामला युक्तियुक्त संदेह से परे सिद्ध करना होता है — और बचाव पक्ष का दायित्व है कि उसे इसी कसौटी पर परखे।',
  'Years of legal practice': 'वर्षों की वकालत',
  Hundreds: 'सैकड़ों',
  'Criminal matters conducted': 'फौजदारी मामलों की पैरवी',
  'and Dehradun courts — trial and appellate practice': 'एवं देहरादून के न्यायालय — विचारण एवं अपील',
  'Criminal, Family, Land & IT Matters': 'फौजदारी, पारिवारिक, भूमि एवं आईटी मामले',
  'Trial & appellate practice': 'विचारण एवं अपील',
  'Criminal Defence': 'फौजदारी बचाव',
  'Ex Chief Legal Aid Defence Counsel, Dehradun': 'पूर्व चीफ लीगल एड डिफेन्स काउन्सिल, देहरादून',
  'Ajay Kumar Badoni is an advocate from Vikasnagar, Dehradun, with more than thirty-five years of legal practice before the courts at Vikasnagar and Dehradun, Uttarakhand. Criminal trials and appeals are at the centre of his work, including cases before the Special and Fast Track Courts that try offences under the Protection of Children from Sexual Offences (POCSO) Act. He also appears in family court, land and property, information technology and other civil matters.':
    'अजय कुमार बडोनी विकासनगर, देहरादून के अधिवक्ता हैं और उत्तराखण्ड के विकासनगर एवं देहरादून न्यायालयों में पैंतीस वर्षों से अधिक समय से वकालत कर रहे हैं। फौजदारी विचारण एवं अपीलें उनके कार्य का केंद्र हैं, जिनमें लैंगिक अपराधों से बालकों का संरक्षण (पोक्सो) अधिनियम के अपराधों का विचारण करने वाले विशेष एवं फास्ट ट्रैक न्यायालयों के मामले भी सम्मिलित हैं। वे पारिवारिक न्यायालय, भूमि एवं संपत्ति, सूचना प्रौद्योगिकी तथा अन्य दीवानी मामलों में भी पैरवी करते हैं।',
  'He is Ex Chief Legal Aid Defence Counsel, Dehradun. Judgements of the Dehradun courts record his appearance in that office, defending accused persons entitled to representation through the legal aid defence counsel system.':
    'वे पूर्व चीफ लीगल एड डिफेन्स काउन्सिल, देहरादून हैं। देहरादून के न्यायालयों के निर्णयों में इस पद पर उनकी उपस्थिति अंकित है, जिसमें उन्होंने विधिक सहायता बचाव अधिवक्ता प्रणाली के अंतर्गत प्रतिनिधित्व के हकदार अभियुक्तों की पैरवी की।',
  'The judgements published on this website span charges under the Indian Penal Code and the POCSO Act, as well as a criminal appeal under the Wildlife (Protection) Act, 1972. Each concluded in an acquittal or in a conviction being set aside on appeal.':
    'इस वेबसाइट पर प्रकाशित निर्णयों में भारतीय दंड संहिता एवं पोक्सो अधिनियम के आरोप, तथा वन्य जीव (संरक्षण) अधिनियम, 1972 के अंतर्गत एक फौजदारी अपील सम्मिलित है। इनमें से प्रत्येक का परिणाम दोषमुक्ति, अथवा अपील में दोषसिद्धि का अपास्त होना रहा।',
  'Courts at Vikasnagar, including the Court of the Additional Sessions Judge, Vikasnagar': 'विकासनगर के न्यायालय, जिनमें अपर सत्र न्यायाधीश, विकासनगर का न्यायालय सम्मिलित है',
  'Sessions Courts, Dehradun': 'सत्र न्यायालय, देहरादून',
  'Special Courts (POCSO) and Fast Track Special Courts, Dehradun': 'विशेष न्यायालय (पोक्सो) एवं फास्ट ट्रैक स्पेशल कोर्ट, देहरादून',
  'Family, civil and revenue courts at Vikasnagar and Dehradun': 'विकासनगर एवं देहरादून के पारिवारिक, दीवानी एवं राजस्व न्यायालय',

  // ── Practice areas ──
  'Defence of the accused before the Magistrates’ and Sessions Courts — from the framing of charges, through the examination and cross-examination of witnesses, to final arguments and judgement.':
    'मजिस्ट्रेट एवं सत्र न्यायालयों में अभियुक्त का बचाव — आरोप विरचित होने से लेकर साक्षियों के परीक्षण एवं प्रतिपरीक्षण, अंतिम बहस तथा निर्णय तक।',
  'Family Court Matters': 'पारिवारिक न्यायालय के मामले',
  'Divorce and judicial separation, maintenance, custody and guardianship of children, restitution of conjugal rights, and proceedings under the Protection of Women from Domestic Violence Act, 2005.':
    'विवाह-विच्छेद एवं न्यायिक पृथक्करण, भरण-पोषण, बच्चों की अभिरक्षा एवं संरक्षकता, दाम्पत्य अधिकारों का प्रत्यास्थापन, तथा घरेलू हिंसा से महिलाओं का संरक्षण अधिनियम, 2005 के अंतर्गत कार्यवाहियाँ।',
  'Land & Property Matters': 'भूमि एवं संपत्ति के मामले',
  'Title, possession and boundary disputes, partition suits, declarations and injunctions, and mutation and demarcation proceedings before the revenue authorities.':
    'स्वामित्व, कब्ज़ा एवं सीमा विवाद, बँटवारे के वाद, घोषणा एवं निषेधाज्ञा, तथा राजस्व अधिकारियों के समक्ष दाखिल-खारिज एवं सीमांकन की कार्यवाहियाँ।',
  'IT & Cyber Matters': 'आईटी एवं साइबर मामले',
  'Matters under the Information Technology Act, 2000 — online fraud, identity theft, unauthorised access, and offences involving social media, electronic communication and digital evidence.':
    'सूचना प्रौद्योगिकी अधिनियम, 2000 के मामले — ऑनलाइन धोखाधड़ी, पहचान की चोरी, अनधिकृत पहुँच, तथा सोशल मीडिया, इलेक्ट्रॉनिक संचार एवं डिजिटल साक्ष्य से जुड़े अपराध।',
  'POCSO & Sexual Offences': 'पोक्सो एवं लैंगिक अपराध',
  'Defence in trials before the Special and Fast Track Courts under the Protection of Children from Sexual Offences Act, 2012 and the corresponding provisions of the Indian Penal Code.':
    'लैंगिक अपराधों से बालकों का संरक्षण अधिनियम, 2012 तथा भारतीय दंड संहिता के संबंधित प्रावधानों के अंतर्गत विशेष एवं फास्ट ट्रैक न्यायालयों के विचारण में बचाव।',
  'Serious Offences under the IPC': 'भारतीय दंड संहिता के गंभीर अपराध',
  'Trials involving grave charges under the Indian Penal Code, including attempt to murder and mischief by fire.':
    'भारतीय दंड संहिता के गंभीर आरोपों वाले विचारण, जिनमें हत्या का प्रयास एवं अग्नि द्वारा रिष्टि सम्मिलित हैं।',
  'Criminal Appeals': 'फौजदारी अपीलें',
  'Appeals against conviction and sentence, including appeals arising under special statutes such as the Wildlife (Protection) Act, 1972.':
    'दोषसिद्धि एवं दंडादेश के विरुद्ध अपीलें, जिनमें वन्य जीव (संरक्षण) अधिनियम, 1972 जैसे विशेष अधिनियमों की अपीलें भी सम्मिलित हैं।',
  'Bail & Anticipatory Bail': 'जमानत एवं अग्रिम जमानत',
  'Applications for regular and anticipatory bail before the courts at Vikasnagar and Dehradun.': 'विकासनगर एवं देहरादून के न्यायालयों में नियमित एवं अग्रिम जमानत के प्रार्थना-पत्र।',
  'NDPS Act Cases': 'एन.डी.पी.एस. अधिनियम के मामले',
  'Defence in cases under the Narcotic Drugs and Psychotropic Substances Act.': 'स्वापक औषधि एवं मनःप्रभावी पदार्थ अधिनियम के मामलों में बचाव।',
  'Economic & White-Collar Offences': 'आर्थिक एवं सफेदपोश अपराध',
  'Defence in cases of cheating, fraud, criminal breach of trust and economic offences.': 'छल, धोखाधड़ी, आपराधिक न्यासभंग एवं आर्थिक अपराधों के मामलों में बचाव।',
  'Civil & Other Matters': 'दीवानी एवं अन्य मामले',
  'Civil suits and injunctions, cheque dishonour under Section 138 of the Negotiable Instruments Act, motor accident claims, consumer disputes, legal notices and drafting.':
    'दीवानी वाद एवं निषेधाज्ञा, परक्राम्य लिखत अधिनियम की धारा 138 के अंतर्गत चेक अनादरण, मोटर दुर्घटना दावे, उपभोक्ता विवाद, विधिक नोटिस एवं प्रारूपण।',
  'Legal Aid Defence': 'विधिक सहायता बचाव',
  'Experience as Ex Chief Legal Aid Defence Counsel, Dehradun, of defending accused persons entitled to legal aid — so that the right to a defence does not depend on the ability to pay.':
    'पूर्व चीफ लीगल एड डिफेन्स काउन्सिल, देहरादून के रूप में विधिक सहायता के हकदार अभियुक्तों के बचाव का अनुभव — ताकि बचाव का अधिकार भुगतान की क्षमता पर निर्भर न रहे।',
  'Domestic & Matrimonial Matters': 'घरेलू एवं वैवाहिक मामले',
  'Criminal proceedings arising from matrimonial disputes, including cases under Section 498A IPC and the Protection of Women from Domestic Violence Act.':
    'वैवाहिक विवादों से उत्पन्न फौजदारी कार्यवाहियाँ, जिनमें धारा 498ए भा.दं.सं. तथा घरेलू हिंसा से महिलाओं का संरक्षण अधिनियम के मामले सम्मिलित हैं।',
  'Gangster Act': 'गैंगस्टर अधिनियम',
  'Gangster Act cases involve prosecutions, gang-chart approvals, property attachments, and court challenges under laws like the Uttar Pradesh Gangsters and Anti-Social Activities (Prevention) Act, 1986 and its 2021 Rules, which target organized crime and anti-social activities for temporary gain or public disturbance.':
    'गैंगस्टर अधिनियम के मामलों में अभियोजन, गैंग चार्ट का अनुमोदन, संपत्ति की कुर्की तथा न्यायालय में चुनौतियाँ सम्मिलित हैं — उत्तर प्रदेश गिरोहबन्द और समाज विरोधी क्रियाकलाप (निवारण) अधिनियम, 1986 एवं उसकी 2021 की नियमावली जैसे कानूनों के अंतर्गत, जो अस्थायी लाभ या सार्वजनिक अशांति के लिए किए जाने वाले संगठित अपराध एवं समाज विरोधी गतिविधियों को लक्षित करते हैं।',
  'Constitutional & Writ Petitions': 'संवैधानिक एवं रिट याचिकाएँ',
  'Writ petitions for the protection of fundamental rights.': 'मौलिक अधिकारों की रक्षा हेतु रिट याचिकाएँ।',

  // ── Judgements ──
  'Criminal Appeal': 'फौजदारी अपील',
  'Offences Against the Body': 'मानव शरीर के विरुद्ध अपराध',
  'Offences Against Property': 'संपत्ति के विरुद्ध अपराध',
  'Sexual Offences': 'लैंगिक अपराध',
  Hindi: 'हिन्दी',
  English: 'अंग्रेज़ी',
  'Appeal allowed — conviction set aside, appellant acquitted': 'अपील स्वीकार — दोषसिद्धि अपास्त, अपीलार्थी दोषमुक्त',
  'Acquitted — benefit of doubt': 'दोषमुक्त — संदेह का लाभ',
  Acquitted: 'दोषमुक्त',
  'All three accused acquitted': 'तीनों अभियुक्त दोषमुक्त',
  'Both accused acquitted': 'दोनों अभियुक्त दोषमुक्त',
  'Acquitted — release from custody directed': 'दोषमुक्त — अभिरक्षा से रिहाई का आदेश',
  'Arising from Criminal Complaint No. 626/2015 (Court of the Additional Chief Judicial Magistrate, Vikasnagar)': 'फौजदारी परिवाद संख्या 626/2015 से उत्पन्न (न्यायालय अपर मुख्य न्यायिक मजिस्ट्रेट, विकासनगर)',
  'Section 51, Wildlife (Protection) Act, 1972': 'धारा 51, वन्य जीव (संरक्षण) अधिनियम, 1972',
  'The court held that the prosecution had not proved the charges beyond reasonable doubt, and the accused was acquitted of all charges.':
    'न्यायालय ने अवधारित किया कि अभियोजन आरोपों को युक्तियुक्त संदेह से परे सिद्ध नहीं कर सका, और अभियुक्त को समस्त आरोपों से दोषमुक्त किया गया।',
  'Criminal appeal against a judgment of the Additional Chief Judicial Magistrate, Vikasnagar, dated 28.03.2019, which had convicted the appellant under Section 51 of the Wildlife (Protection) Act, 1972 and sentenced him to three years’ rigorous imprisonment and a fine of ₹10,000. The appellate court allowed the appeal, set aside the conviction and sentence, acquitted the appellant, and held him entitled to a refund of the fine deposited.':
    'अपर मुख्य न्यायिक मजिस्ट्रेट, विकासनगर के दिनांक 28.03.2019 के उस निर्णय के विरुद्ध फौजदारी अपील, जिसके द्वारा अपीलार्थी को वन्य जीव (संरक्षण) अधिनियम, 1972 की धारा 51 के अंतर्गत दोषसिद्ध कर तीन वर्ष के सश्रम कारावास एवं ₹10,000 के अर्थदंड से दंडित किया गया था। अपीलीय न्यायालय ने अपील स्वीकार की, दोषसिद्धि एवं दंडादेश अपास्त किया, अपीलार्थी को दोषमुक्त किया तथा उसे जमा अर्थदंड की वापसी का हकदार माना।',
  'Sessions trial on a charge of attempt to murder (Section 307 IPC) and intentional insult (Section 504 IPC). Extending the benefit of doubt, the court acquitted the accused of both charges and directed his release from district jail.':
    'हत्या के प्रयास (धारा 307 भा.दं.सं.) एवं साशय अपमान (धारा 504 भा.दं.सं.) के आरोप में सत्र परीक्षण। संदेह का लाभ देते हुए न्यायालय ने अभियुक्त को दोनों आरोपों से दोषमुक्त किया तथा जिला कारागार से उसकी रिहाई का आदेश दिया।',
  'Sessions trial on a charge of mischief by fire (Section 436 IPC). The court found that the prosecution had wholly failed to prove the charge beyond reasonable doubt and acquitted the accused.':
    'अग्नि द्वारा रिष्टि (धारा 436 भा.दं.सं.) के आरोप में सत्र परीक्षण। न्यायालय ने पाया कि अभियोजन आरोप को युक्तियुक्त संदेह से परे सिद्ध करने में पूर्णतः विफल रहा, और अभियुक्त को दोषमुक्त किया।',
  'Special sessions trial of three accused on charges including attempt, criminal conspiracy and abetment under the IPC and the POCSO Act. The court acquitted all three accused of every charge framed against them.':
    'भा.दं.सं. एवं पोक्सो अधिनियम के अंतर्गत प्रयास, आपराधिक षड्यंत्र एवं दुष्प्रेरण सहित आरोपों में तीन अभियुक्तों का विशेष सत्र परीक्षण। न्यायालय ने तीनों अभियुक्तों को उनके विरुद्ध विरचित प्रत्येक आरोप से दोषमुक्त किया।',
  'Sessions trial on a charge of attempt to murder (Section 307 IPC). The court held that the prosecution had failed to establish the guilt of the accused and, extending the benefit of doubt, acquitted him.':
    'हत्या के प्रयास (धारा 307 भा.दं.सं.) के आरोप में सत्र परीक्षण। न्यायालय ने अवधारित किया कि अभियोजन अभियुक्त का दोष सिद्ध करने में विफल रहा, और संदेह का लाभ देते हुए उसे दोषमुक्त किया।',
  'Special sessions trial of two accused under the IPC and the POCSO Act. The court acquitted the first accused of all charges under Sections 376, 354, 323 and 506 IPC and Sections 7/8 of the POCSO Act, and the second accused of the charge under Section 506 IPC.':
    'भा.दं.सं. एवं पोक्सो अधिनियम के अंतर्गत दो अभियुक्तों का विशेष सत्र परीक्षण। न्यायालय ने प्रथम अभियुक्त को धारा 376, 354, 323 एवं 506 भा.दं.सं. तथा पोक्सो अधिनियम की धारा 7/8 के समस्त आरोपों से, और द्वितीय अभियुक्त को धारा 506 भा.दं.सं. के आरोप से दोषमुक्त किया।',
  'Special sessions trial under the IPC and the POCSO Act. The court held that the prosecution had not proved its case beyond reasonable doubt and acquitted the accused, who had been in judicial custody, of all charges.':
    'भा.दं.सं. एवं पोक्सो अधिनियम के अंतर्गत विशेष सत्र परीक्षण। न्यायालय ने अवधारित किया कि अभियोजन अपना मामला युक्तियुक्त संदेह से परे सिद्ध नहीं कर सका, और न्यायिक अभिरक्षा में रहे अभियुक्त को समस्त आरोपों से दोषमुक्त किया।',
  'Special sessions trial under Section 376(3) IPC and Sections 5/6 of the POCSO Act. The court found the prosecution’s account unreliable and noted that the medical report did not support it; the charges were held not proved beyond doubt. The accused, who was in judicial custody, was acquitted and his release directed.':
    'धारा 376(3) भा.दं.सं. एवं पोक्सो अधिनियम की धारा 5/6 के अंतर्गत विशेष सत्र परीक्षण। न्यायालय ने अभियोजन के कथन को अविश्वसनीय पाया तथा यह उल्लेख किया कि चिकित्सीय आख्या उसका समर्थन नहीं करती; आरोप संदेह से परे सिद्ध नहीं माने गए। न्यायिक अभिरक्षा में निरुद्ध अभियुक्त को दोषमुक्त कर उसकी रिहाई का आदेश दिया गया।',
  'Special sessions trial under the IPC and the POCSO Act, in which the complainant was also represented by private counsel. The court acquitted the accused, who was in judicial custody, of all charges and directed his release.':
    'भा.दं.सं. एवं पोक्सो अधिनियम के अंतर्गत विशेष सत्र परीक्षण, जिसमें वादी की ओर से निजी अधिवक्ता भी उपस्थित रहे। न्यायालय ने न्यायिक अभिरक्षा में निरुद्ध अभियुक्त को समस्त आरोपों से दोषमुक्त किया तथा उसकी रिहाई का आदेश दिया।',
  'Special sessions trial under Section 376 IPC and Sections 3/4 of the POCSO Act. The court acquitted the accused, who was confined in district jail, and directed that his release order be sent to the jail.':
    'धारा 376 भा.दं.सं. एवं पोक्सो अधिनियम की धारा 3/4 के अंतर्गत विशेष सत्र परीक्षण। न्यायालय ने जिला कारागार में निरुद्ध अभियुक्त को दोषमुक्त किया तथा उसका रिहाई आदेश कारागार भेजने का निर्देश दिया।',
  'Special sessions trial under Sections 354 and 506 IPC and Sections 7/8 of the POCSO Act. The principal prosecution witnesses did not support the prosecution case and the medical evidence lent it no support; the court held the charges not proved and acquitted the accused.':
    'धारा 354 एवं 506 भा.दं.सं. तथा पोक्सो अधिनियम की धारा 7/8 के अंतर्गत विशेष सत्र परीक्षण। अभियोजन के मुख्य साक्षियों ने अभियोजन कथानक का समर्थन नहीं किया और चिकित्सीय साक्ष्य से भी उसे बल नहीं मिला; न्यायालय ने आरोप सिद्ध न मानते हुए अभियुक्त को दोषमुक्त किया।',

  // ── Gallery ──
  'Legal Services': 'विधिक सेवा',
  Conferences: 'सम्मेलन',
  'Professional Events': 'व्यावसायिक आयोजन',
  'Addressing a programme of the District Legal Services Authority, Dehradun': 'जिला विधिक सेवा प्राधिकरण, देहरादून के कार्यक्रम को संबोधित करते हुए',
  'On the dais at the District Legal Services Authority, Dehradun': 'जिला विधिक सेवा प्राधिकरण, देहरादून में मंच पर',
  'Participants of a District Legal Services Authority programme, Dehradun': 'जिला विधिक सेवा प्राधिकरण, देहरादून के कार्यक्रम के प्रतिभागी',
  'Session of a District Legal Services Authority programme': 'जिला विधिक सेवा प्राधिकरण के कार्यक्रम का सत्र',
  'Proceedings in session, District Legal Services Authority, Dehradun': 'जिला विधिक सेवा प्राधिकरण, देहरादून में चलता हुआ सत्र',
  'North Zone Regional Conference on “Enhancing Access to Justice”, Dehradun, April 2026': '“न्याय तक पहुँच सुदृढ़ करना” विषयक उत्तर क्षेत्रीय सम्मेलन, देहरादून, अप्रैल 2026',
  'At the North Zone Regional Conference on “Enhancing Access to Justice”': '“न्याय तक पहुँच सुदृढ़ करना” विषयक उत्तर क्षेत्रीय सम्मेलन में',
  'In attendance at the conference sessions': 'सम्मेलन के सत्रों में उपस्थिति',
  'In conversation at the North Zone Regional Conference': 'उत्तर क्षेत्रीय सम्मेलन में संवाद करते हुए',
  'With colleagues at a professional gathering': 'एक व्यावसायिक समारोह में सहकर्मियों के साथ',
  'At a professional gathering': 'एक व्यावसायिक समारोह में',
  'Arriving at a professional gathering': 'एक व्यावसायिक समारोह में आगमन',
  'Among attendees at a professional gathering': 'एक व्यावसायिक समारोह में उपस्थित जनों के बीच',
};

const person = (s) =>
  s
    .split(/\s+alias\s+/)
    .map((p) => PEOPLE[p.trim()] || p.trim())
    .join(' उर्फ ');

const LETTERS = { A: 'ए', B: 'बी', C: 'सी', D: 'डी', E: 'ई', F: 'एफ', l: 'एल', m: 'एम', n: 'एन', a: 'ए', b: 'बी', c: 'सी', g: 'जी', i: 'आई', j: 'जे', k: 'के' };

/** "Sections 363, 366A, 376 IPC; Sections 3/4, POCSO Act" → Hindi */
function sections(s) {
  return s
    .replace(/Sections?\s+/g, 'धारा ')
    .replace(/\bread with\b/g, 'सपठित')
    .replace(/,?\s+and\s+/g, ' एवं ')
    .replace(/Indian Penal Code/g, 'भारतीय दंड संहिता')
    .replace(/Bharatiya Nyaya Sanhita/g, 'भारतीय न्याय संहिता')
    .replace(/\bIPC\b/g, 'भा.दं.सं.')
    .replace(/\bBNS\b/g, 'भा.न्या.सं.')
    .replace(/POCSO Act/g, 'पोक्सो अधिनियम')
    .replace(/NDPS Act/g, 'एन.डी.पी.एस. अधिनियम')
    .replace(/Arms Act/g, 'आयुध अधिनियम')
    .replace(/(\d)([A-F]{1,2})\b/g, (_, d, l) => d + [...l].map((x) => LETTERS[x]).join(''))
    .replace(/\(([a-n])\)/g, (m, l) => (LETTERS[l] ? `(${LETTERS[l]})` : m));
}

/** Each rule: [pattern, replacer]. The first that matches wins. */
export const rules = [
  [/^State of Uttarakhand v\. (.+?)( & Ors\.| & Anr\.)?$/, (m, p, tail) => `उत्तराखण्ड राज्य बनाम ${person(p)}${tail === ' & Ors.' ? ' व अन्य' : tail ? ' व एक अन्य' : ''}`],
  [/^(.+?) v\. State of Uttarakhand$/, (m, p) => `${person(p)} बनाम उत्तराखण्ड राज्य`],
  [/^Criminal Appeal No\. (.+)$/, (m, n) => `फौजदारी अपील संख्या ${n}`],
  [/^Special Sessions Trial No\. (.+)$/, (m, n) => `विशेष सत्र परीक्षण संख्या ${n}`],
  [/^Sessions Trial No\. (.+)$/, (m, n) => `सत्र परीक्षण संख्या ${n}`],
  [/^Criminal Case No\. (.+)$/, (m, n) => `फौजदारी वाद संख्या ${n}`],
  [/^(?:Crime|FIR) No\. (.+)$/, (m, n) => `${m.startsWith('FIR') ? 'एफ.आई.आर. सं.' : 'मु.अ.सं.'} ${n.replace(/\bCNR\b/, 'सी.एन.आर.')}`],
  [/^Sections? \d/, (m, ...a) => sections(a[a.length - 1])],
  [/^Shri (.+?), with Shri (.+)$/, (m, a, b) => `श्री ${person(a)}, साथ में श्री ${person(b)}`],
  [/^Shri (.+)$/, (m, a) => `श्री ${person(a)}`],
  [/^([A-Z][A-Za-z ]+), Dehradun$/, (m, p) => (PLACES[p] ? `${PLACES[p]}, देहरादून` : m)],
  [/^Ajay Kumar Badoni — (.+)$/, (m, c) => `अजय कुमार बडोनी — ${memory[c] || c}`],
];

/** Hindi for an English string, or the string itself when there is none. */
export function hindi(s) {
  if (typeof s !== 'string' || !s) return s;
  if (memory[s]) return memory[s];
  for (const [re, fn] of rules) {
    if (re.test(s)) return re.source.startsWith('^Sections?') ? sections(s) : s.replace(re, fn);
  }
  return s;
}
