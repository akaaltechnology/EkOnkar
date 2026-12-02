/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageCode } from "../types";

/**
 * Picture alphabet charts.
 * Row format: LETTER|sound|example word|romanization|meaning|emoji|flag
 *   flag "*" = the letter appears inside the word (it rarely starts words)
 *   word "-"  = no common example word
 * Every row should be checked by a native speaker before launch.
 */

export interface AlphabetEntry {
  letter: string;
  sound: string;
  word?: string;
  roman?: string;
  meaning?: string;
  emoji?: string;
  inside?: boolean;
}

export interface AlphabetSection {
  title: string;
  entries: AlphabetEntry[];
}

const RAW: Record<LanguageCode, { title: string; rows: string }[]> = {
  pa: [
    {
      title: "Gurmukhi letters · ਪੈਂਤੀ ਅੱਖਰੀ",
      rows: `
ੳ|ooṛā|ਉੱਲੂ|ullū|Owl|🦉
ਅ|aiṛā|ਅੰਬ|amb|Mango|🥭
ੲ|īṛī|ਇੱਟ|iṭṭ|Brick|🧱
ਸ|sassā|ਸੇਬ|seb|Apple|🍎
ਹ|hāhā|ਹਾਥੀ|hāthī|Elephant|🐘
ਕ|kakkā|ਕਬੂਤਰ|kabūtar|Pigeon|🕊️
ਖ|khakkhā|ਖਿਡੌਣਾ|khiḍauṇā|Toy|🧸
ਗ|gaggā|ਗਾਂ|gāṅ|Cow|🐄
ਘ|ghaggā|ਘਰ|ghar|House|🏠
ਙ|ṅaṅṅā|-|||🔤
ਚ|chachchā|ਚਿੜੀ|chiṛī|Sparrow|🐦
ਛ|chhachhā|ਛੱਤਰੀ|chhattrī|Umbrella|☂️
ਜ|jajjā|ਜਹਾਜ਼|jahāz|Aeroplane / Ship|✈️
ਝ|jhajjā|ਝੰਡਾ|jhaṇḍā|Flag|🚩
ਞ|ñaññā|-|||🔤
ਟ|ṭaiṅkā|ਟਮਾਟਰ|ṭamāṭar|Tomato|🍅
ਠ|ṭhaṭṭhā|ਠੰਢ|ṭhaṇḍh|Cold weather|🥶
ਡ|ḍaḍḍā|ਡੱਡੂ|ḍaḍḍū|Frog|🐸
ਢ|ḍhaḍḍhā|ਢੋਲ|ḍhol|Drum|🥁
ਣ|ṇāṇā|ਪਾਣੀ|pāṇī|Water|💧|*
ਤ|tattā|ਤੋਤਾ|totā|Parrot|🦜
ਥ|thatthā|ਥਾਲੀ|thālī|Plate|🍽️
ਦ|daddā|ਦੀਵਾ|dīvā|Oil lamp|🪔
ਧ|dhaddhā|ਧੁੱਪ|dhupp|Sunshine|☀️
ਨ|nannā|ਨਲਕਾ|nalkā|Hand pump / Tap|🚰
ਪ|pappā|ਪਤੰਗ|pataṅg|Kite|🪁
ਫ|phapphā|ਫੁੱਲ|phull|Flower|🌸
ਬ|babbā|ਬੱਤਖ਼|battakh|Duck|🦆
ਭ|bhabbhā|ਭਾਲੂ|bhālū|Bear|🐻
ਮ|mammā|ਮੋਰ|mor|Peacock|🦚
ਯ|yayyā|ਯੋਗ|yog|Yoga|🧘
ਰ|rārā|ਰੇਲ|rel|Train|🚆
ਲ|lallā|ਲੱਡੂ|laḍḍū|Laddoo (sweet)|🍬
ਵ|vāvā|ਵਾਜਾ|vājā|Harmonium|🎹
ੜ|ṛāṛā|ਘੋੜਾ|ghoṛā|Horse|🐎|*`,
    },
    {
      title: "Letters with a dot (pair bindi)",
      rows: `
ਸ਼|shasshā|ਸ਼ੇਰ|sher|Lion|🦁
ਖ਼|khakhkhā|ਖ਼ਰਗੋਸ਼|khargosh|Rabbit|🐰
ਗ਼|ġaġġā|ਗ਼ੁਬਾਰਾ|ġubārā|Balloon|🎈
ਜ਼|zazzā|ਜ਼ੈਬਰਾ|zaibrā|Zebra|🦓
ਫ਼|fapphā|ਫ਼ੌਜੀ|faujī|Soldier|💂
ਲ਼|ḷaḷḷā|-|||🔤`,
    },
  ],
  hi: [
    {
      title: "Vowels · स्वर",
      rows: `
अ|a|अनानास|anānās|Pineapple|🍍
आ|ā|आम|ām|Mango|🥭
इ|i|इंजन|injan|Engine|🚂
ई|ī|ईंट|īṇṭ|Brick|🧱
उ|u|उल्लू|ullū|Owl|🦉
ऊ|ū|ऊन|ūn|Wool|🧶
ए|e|एक|ek|One|1️⃣
ऐ|ai|ऐनक|ainak|Spectacles|👓
ओ|o|ओस|os|Dew|💧
औ|au|औरत|aurat|Woman|👩
अं|aṃ|अंगूर|aṅgūr|Grapes|🍇`,
    },
    {
      title: "Consonants · व्यंजन",
      rows: `
क|ka|कबूतर|kabūtar|Pigeon|🕊️
ख|kha|खरगोश|khargosh|Rabbit|🐰
ग|ga|गमला|gamlā|Flower pot|🪴
घ|gha|घड़ी|ghaṛī|Clock|⌚
ङ|ṅa|-|||🔤
च|cha|चम्मच|chammach|Spoon|🥄
छ|chha|छतरी|chhatrī|Umbrella|☂️
ज|ja|जहाज़|jahāz|Ship|🚢
झ|jha|झंडा|jhaṇḍā|Flag|🚩
ञ|ña|-|||🔤
ट|ṭa|टमाटर|ṭamāṭar|Tomato|🍅
ठ|ṭha|ठेला|ṭhelā|Handcart|🛒
ड|ḍa|डमरू|ḍamrū|Small drum|🥁
ढ|ḍha|ढोल|ḍhol|Drum|🥁
ण|ṇa|बाण|bāṇ|Arrow|🏹|*
त|ta|तितली|titlī|Butterfly|🦋
थ|tha|थाली|thālī|Plate|🍽️
द|da|दरवाज़ा|darvāzā|Door|🚪
ध|dha|धनुष|dhanush|Bow|🏹
न|na|नल|nal|Tap|🚰
प|pa|पतंग|pataṅg|Kite|🪁
फ|pha|फल|phal|Fruit|🍎
ब|ba|बकरी|bakrī|Goat|🐐
भ|bha|भालू|bhālū|Bear|🐻
म|ma|मछली|machhlī|Fish|🐟
य|ya|यात्री|yātrī|Traveller|🧳
र|ra|रस्सी|rassī|Rope|🪢
ल|la|लड्डू|laḍḍū|Laddoo (sweet)|🍬
व|va|वन|van|Forest|🌳
श|sha|शेर|sher|Lion|🦁
ष|ṣha|षट्कोण|ṣhaṭkoṇ|Hexagon|⬡
स|sa|सेब|seb|Apple|🍎
ह|ha|हाथी|hāthī|Elephant|🐘
क्ष|kṣha|क्षत्रिय|kṣhatriya|Warrior|⚔️
त्र|tra|त्रिशूल|triśhūl|Trident|🔱
ज्ञ|gya|ज्ञानी|gyānī|Wise person|🧙`,
    },
  ],
  en: [
    {
      title: "English alphabet",
      rows: `
A|ay|Apple|apple|Apple|🍎
B|bee|Ball|ball|Ball|⚽
C|see|Cat|cat|Cat|🐱
D|dee|Dog|dog|Dog|🐶
E|ee|Elephant|elephant|Elephant|🐘
F|ef|Fish|fish|Fish|🐟
G|jee|Grapes|grapes|Grapes|🍇
H|aitch|House|house|House|🏠
I|eye|Ice cream|ice cream|Ice cream|🍦
J|jay|Juice|juice|Juice|🧃
K|kay|Kite|kite|Kite|🪁
L|el|Lion|lion|Lion|🦁
M|em|Moon|moon|Moon|🌙
N|en|Nest|nest|Nest|🪺
O|oh|Orange|orange|Orange|🍊
P|pee|Penguin|penguin|Penguin|🐧
Q|kyoo|Queen|queen|Queen|👸
R|ar|Rainbow|rainbow|Rainbow|🌈
S|es|Sun|sun|Sun|☀️
T|tee|Tiger|tiger|Tiger|🐯
U|yoo|Umbrella|umbrella|Umbrella|☂️
V|vee|Violin|violin|Violin|🎻
W|double-u|Whale|whale|Whale|🐋
X|ex|X-ray|x-ray|X-ray|🩻
Y|why|Yo-yo|yo-yo|Yo-yo|🪀
Z|zee|Zebra|zebra|Zebra|🦓`,
    },
  ],
  es: [
    {
      title: "Alfabeto español",
      rows: `
A|a|Abeja|a-BE-ja|Bee|🐝
B|be|Ballena|ba-YE-na|Whale|🐋
C|ce|Casa|CA-sa|House|🏠
D|de|Dedo|DE-do|Finger|☝️
E|e|Elefante|e-le-FAN-te|Elephant|🐘
F|efe|Flor|flor|Flower|🌸
G|ge|Gato|GA-to|Cat|🐱
H|hache|Helado|e-LA-do|Ice cream|🍦
I|i|Isla|IS-la|Island|🏝️
J|jota|Jirafa|hi-RA-fa|Giraffe|🦒
K|ka|Koala|ko-A-la|Koala|🐨
L|ele|León|le-ON|Lion|🦁
M|eme|Manzana|man-ZA-na|Apple|🍎
N|ene|Nube|NU-be|Cloud|☁️
Ñ|eñe|Ñandú|ña-NDU|Rhea (bird)|🐦
O|o|Oso|O-so|Bear|🐻
P|pe|Pato|PA-to|Duck|🦆
Q|cu|Queso|KE-so|Cheese|🧀
R|erre|Ratón|ra-TON|Mouse|🐭
S|ese|Sol|sol|Sun|☀️
T|te|Tomate|to-MA-te|Tomato|🍅
U|u|Uvas|U-vas|Grapes|🍇
V|uve|Vaca|VA-ca|Cow|🐄
W|uve doble|Web|web|Web|🌐
X|equis|Xilófono|si-LO-fo-no|Xylophone|🎵
Y|ye|Yoyó|yo-YO|Yo-yo|🪀
Z|zeta|Zapato|za-PA-to|Shoe|👞`,
    },
  ],
  fr: [
    {
      title: "Alphabet français",
      rows: `
A|a|Abeille|a-bey|Bee|🐝
B|bé|Ballon|ba-lon|Balloon|🎈
C|cé|Chat|sha|Cat|🐱
D|dé|Dauphin|do-fin|Dolphin|🐬
E|e|Éléphant|é-lé-fan|Elephant|🐘
F|effe|Fleur|flœr|Flower|🌸
G|gé|Girafe|ji-raf|Giraffe|🦒
H|ache|Hibou|i-bou|Owl|🦉
I|i|Île|il|Island|🏝️
J|ji|Jus|jü|Juice|🧃
K|ka|Kiwi|ki-wi|Kiwi|🥝
L|elle|Lion|li-on|Lion|🦁
M|emme|Maison|mè-zon|House|🏠
N|enne|Nuage|nü-aj|Cloud|☁️
O|o|Orange|o-ranj|Orange|🍊
P|pé|Pomme|pom|Apple|🍎
Q|ku|Quatre|katr|Four|4️⃣
R|erre|Renard|re-nar|Fox|🦊
S|esse|Soleil|so-ley|Sun|☀️
T|té|Tortue|tor-tü|Turtle|🐢
U|u|Usine|ü-zin|Factory|🏭
V|vé|Vache|vash|Cow|🐄
W|double vé|Wagon|va-gon|Railway car|🚃
X|ixe|Xylophone|ksi-lo-fon|Xylophone|🎵
Y|i grec|Yaourt|ya-our|Yogurt|🥣
Z|zède|Zèbre|zèbr|Zebra|🦓`,
    },
  ],
  de: [
    {
      title: "Deutsches Alphabet",
      rows: `
A|ah|Apfel|AP-fel|Apple|🍎
B|beh|Ball|bal|Ball|⚽
C|tseh|Clown|klaun|Clown|🤡
D|deh|Delfin|del-FEEN|Dolphin|🐬
E|eh|Elefant|e-le-FANT|Elephant|🐘
F|eff|Fisch|fish|Fish|🐟
G|geh|Giraffe|gi-RA-fe|Giraffe|🦒
H|hah|Hund|hunt|Dog|🐶
I|ee|Igel|EE-gel|Hedgehog|🦔
J|yot|Jacke|YA-ke|Jacket|🧥
K|kah|Katze|KAT-se|Cat|🐱
L|ell|Löwe|LÖ-ve|Lion|🦁
M|emm|Maus|maus|Mouse|🐭
N|enn|Nase|NA-ze|Nose|👃
O|oh|Orange|o-RANG-zhe|Orange|🍊
P|peh|Pilz|pilts|Mushroom|🍄
Q|koo|Qualle|KVA-le|Jellyfish|🪼
R|err|Rakete|ra-KE-te|Rocket|🚀
S|ess|Sonne|ZO-ne|Sun|☀️
T|teh|Tiger|TEE-ger|Tiger|🐯
U|oo|Uhr|oor|Clock|🕰️
V|fow|Vogel|FO-gel|Bird|🐦
W|veh|Wal|val|Whale|🐋
X|iks|Xylofon|ksü-lo-FON|Xylophone|🎵
Y|üpsilon|Yak|yak|Yak|🐃
Z|tset|Zebra|TSE-bra|Zebra|🦓
Ä|ä|Äpfel|EP-fel|Apples|🍎
Ö|ö|Öl|öl|Oil|🫒
Ü|ü|Überraschung|ü-ber-RA-shung|Surprise|🎁
ß|eszett|Fuß|foos|Foot|🦶|*`,
    },
  ],
  it: [
    {
      title: "Alfabeto italiano",
      rows: `
A|a|Ape|A-pe|Bee|🐝
B|bi|Balena|ba-LE-na|Whale|🐋
C|ci|Cane|CA-ne|Dog|🐶
D|di|Delfino|del-FI-no|Dolphin|🐬
E|e|Elefante|e-le-FAN-te|Elephant|🐘
F|effe|Fiore|FIO-re|Flower|🌸
G|gi|Gatto|GAT-to|Cat|🐱
H|acca|Hotel|o-TEL|Hotel|🏨
I|i|Isola|I-so-la|Island|🏝️
L|elle|Leone|le-O-ne|Lion|🦁
M|emme|Mela|ME-la|Apple|🍎
N|enne|Nave|NA-ve|Ship|🚢
O|o|Orso|OR-so|Bear|🐻
P|pi|Pesce|PE-she|Fish|🐟
Q|cu|Quadro|KUA-dro|Painting|🖼️
R|erre|Rana|RA-na|Frog|🐸
S|esse|Sole|SO-le|Sun|☀️
T|ti|Topo|TO-po|Mouse|🐭
U|u|Uva|U-va|Grapes|🍇
V|vu|Volpe|VOL-pe|Fox|🦊
Z|zeta|Zebra|ZE-bra|Zebra|🦓`,
    },
    {
      title: "Lettere straniere",
      rows: `
J|i lunga|Jeans|jins|Jeans|👖
K|cappa|Koala|ko-A-la|Koala|🐨
W|doppia vu|Würstel|VUR-stel|Hot dog sausage|🌭
X|ics|Xilofono|ksi-LO-fo-no|Xylophone|🎵
Y|ipsilon|Yogurt|YO-gurt|Yogurt|🥣`,
    },
  ],
  pt: [
    {
      title: "Alfabeto português",
      rows: `
A|á|Abelha|a-BE-lya|Bee|🐝
B|bê|Baleia|ba-LEI-a|Whale|🐋
C|cê|Cachorro|ka-SHO-hu|Dog|🐶
D|dê|Dado|DA-du|Dice|🎲
E|é|Elefante|e-le-FAN-tchi|Elephant|🐘
F|efe|Flor|flor|Flower|🌸
G|gê|Gato|GA-tu|Cat|🐱
H|agá|Hipopótamo|i-po-PO-ta-mu|Hippo|🦛
I|i|Ilha|I-lya|Island|🏝️
J|jota|Jacaré|zha-ka-RÉ|Alligator|🐊
K|cá|Kiwi|ki-UI|Kiwi|🥝
L|ele|Leão|le-ÃW|Lion|🦁
M|eme|Maçã|ma-SÃ|Apple|🍎
N|ene|Navio|na-VI-u|Ship|🚢
O|ó|Ovo|O-vu|Egg|🥚
P|pê|Pato|PA-tu|Duck|🦆
Q|quê|Queijo|KEI-zhu|Cheese|🧀
R|erre|Rato|HA-tu|Mouse|🐭
S|esse|Sol|sol|Sun|☀️
T|tê|Tartaruga|tar-ta-RU-ga|Turtle|🐢
U|u|Uva|U-va|Grapes|🍇
V|vê|Vaca|VA-ka|Cow|🐄
W|dáblio|Waffle|UÉ-fol|Waffle|🧇
X|xis|Xícara|SHI-ka-ra|Cup|☕
Y|ípsilon|Yakisoba|ia-ki-SO-ba|Fried noodles|🍜
Z|zê|Zebra|ZE-bra|Zebra|🦓`,
    },
  ],
  ru: [
    {
      title: "Русский алфавит",
      rows: `
А|a|Арбуз|ar-BUZ|Watermelon|🍉
Б|be|Банан|ba-NAN|Banana|🍌
В|ve|Волк|volk|Wolf|🐺
Г|ge|Гриб|grib|Mushroom|🍄
Д|de|Дом|dom|House|🏠
Е|ye|Ель|yel'|Fir tree|🌲
Ё|yo|Ёжик|YO-zhik|Hedgehog|🦔
Ж|zhe|Жираф|zhi-RAF|Giraffe|🦒
З|ze|Заяц|ZA-yats|Hare|🐇
И|i|Игла|ig-LA|Needle|🪡
Й|i kratkoye|Йогурт|YO-gurt|Yogurt|🥣
К|ka|Кот|kot|Cat|🐱
Л|el|Лиса|li-SA|Fox|🦊
М|em|Мяч|myach|Ball|⚽
Н|en|Нос|nos|Nose|👃
О|o|Облако|OB-la-ko|Cloud|☁️
П|pe|Пингвин|ping-VIN|Penguin|🐧
Р|er|Рыба|RY-ba|Fish|🐟
С|es|Солнце|SON-tse|Sun|☀️
Т|te|Тигр|tigr|Tiger|🐯
У|u|Утка|UT-ka|Duck|🦆
Ф|ef|Флаг|flag|Flag|🚩
Х|kha|Хлеб|khleb|Bread|🍞
Ц|tse|Цветок|tsve-TOK|Flower|🌸
Ч|che|Чай|chay|Tea|🍵
Ш|sha|Шар|shar|Balloon|🎈
Щ|shcha|Щука|SHCHU-ka|Pike (fish)|🐟
Ъ|tvyordy znak|-|||🔤
Ы|y|Сыр|syr|Cheese|🧀|*
Ь|myagky znak|Соль|sol'|Salt|🧂|*
Э|e|Экран|ek-RAN|Screen|🖥️
Ю|yu|Юла|yu-LA|Spinning top|🪀
Я|ya|Яблоко|YAB-lo-ko|Apple|🍎`,
    },
  ],
  ja: [
    {
      title: "ひらがな · Hiragana",
      rows: `
あ|a|あひる|ahiru|Duck|🦆
い|i|いぬ|inu|Dog|🐶
う|u|うさぎ|usagi|Rabbit|🐰
え|e|えんぴつ|enpitsu|Pencil|✏️
お|o|おにぎり|onigiri|Rice ball|🍙
か|ka|かさ|kasa|Umbrella|☂️
き|ki|きつね|kitsune|Fox|🦊
く|ku|くま|kuma|Bear|🐻
け|ke|けむし|kemushi|Caterpillar|🐛
こ|ko|こあら|koara|Koala|🐨
さ|sa|さかな|sakana|Fish|🐟
し|shi|しか|shika|Deer|🦌
す|su|すいか|suika|Watermelon|🍉
せ|se|せんせい|sensei|Teacher|🧑‍🏫
そ|so|そら|sora|Sky|🌤️
た|ta|たまご|tamago|Egg|🥚
ち|chi|ちょう|chō|Butterfly|🦋
つ|tsu|つき|tsuki|Moon|🌙
て|te|てがみ|tegami|Letter|✉️
と|to|とり|tori|Bird|🐦
な|na|なす|nasu|Eggplant|🍆
に|ni|にんじん|ninjin|Carrot|🥕
ぬ|nu|ぬいぐるみ|nuigurumi|Stuffed toy|🧸
ね|ne|ねこ|neko|Cat|🐱
の|no|のこぎり|nokogiri|Saw|🪚
は|ha|はな|hana|Flower|🌸
ひ|hi|ひこうき|hikōki|Aeroplane|✈️
ふ|fu|ふね|fune|Boat|⛵
へ|he|へび|hebi|Snake|🐍
ほ|ho|ほし|hoshi|Star|⭐
ま|ma|まど|mado|Window|🪟
み|mi|みかん|mikan|Mandarin orange|🍊
む|mu|むし|mushi|Bug|🐞
め|me|めがね|megane|Glasses|👓
も|mo|もも|momo|Peach|🍑
や|ya|やま|yama|Mountain|⛰️
ゆ|yu|ゆき|yuki|Snow|❄️
よ|yo|よる|yoru|Night|🌃
ら|ra|らいおん|raion|Lion|🦁
り|ri|りんご|ringo|Apple|🍎
る|ru|くるま|kuruma|Car|🚗|*
れ|re|れもん|remon|Lemon|🍋
ろ|ro|ろうそく|rōsoku|Candle|🕯️
わ|wa|わに|wani|Crocodile|🐊
を|wo|-|||🔤
ん|n|みかん|mikan|Mandarin orange|🍊|*`,
    },
  ],
  ko: [
    {
      title: "자음 · Consonants",
      rows: `
ㄱ|giyeok (g)|기린|girin|Giraffe|🦒
ㄴ|nieun (n)|나비|nabi|Butterfly|🦋
ㄷ|digeut (d)|다리|dari|Bridge|🌉
ㄹ|rieul (r/l)|라디오|radio|Radio|📻
ㅁ|mieum (m)|모자|moja|Hat|🧢
ㅂ|bieup (b)|바나나|banana|Banana|🍌
ㅅ|siot (s)|사과|sagwa|Apple|🍎
ㅇ|ieung (silent / ng)|오리|ori|Duck|🦆
ㅈ|jieut (j)|자동차|jadongcha|Car|🚗
ㅊ|chieut (ch)|치즈|chijeu|Cheese|🧀
ㅋ|kieuk (k)|코끼리|kokkiri|Elephant|🐘
ㅌ|tieut (t)|토끼|tokki|Rabbit|🐰
ㅍ|pieup (p)|포도|podo|Grapes|🍇
ㅎ|hieut (h)|하마|hama|Hippo|🦛`,
    },
    {
      title: "모음 · Vowels",
      rows: `
ㅏ|a|아기|agi|Baby|👶
ㅑ|ya|야구|yagu|Baseball|⚾
ㅓ|eo|어머니|eomeoni|Mother|👩
ㅕ|yeo|여우|yeou|Fox|🦊
ㅗ|o|오이|oi|Cucumber|🥒
ㅛ|yo|요리|yori|Cooking|🍳
ㅜ|u|우유|uyu|Milk|🥛
ㅠ|yu|유리|yuri|Glass|🪟
ㅡ|eu|그림|geurim|Picture|🖼️|*
ㅣ|i|이|i|Tooth|🦷`,
    },
  ],
  zh: [
    {
      title: "拼音 · Pinyin sounds",
      rows: `
b|b (bo)|爸爸|bà ba|Dad|👨
p|p (po)|苹果|píng guǒ|Apple|🍎
m|m (mo)|妈妈|mā ma|Mom|👩
f|f (fo)|飞机|fēi jī|Aeroplane|✈️
d|d (de)|大象|dà xiàng|Elephant|🐘
t|t (te)|兔子|tù zi|Rabbit|🐰
n|n (ne)|牛奶|niú nǎi|Milk|🥛
l|l (le)|老虎|lǎo hǔ|Tiger|🐯
g|g (ge)|狗|gǒu|Dog|🐶
k|k (ke)|恐龙|kǒng lóng|Dinosaur|🦕
h|h (he)|花|huā|Flower|🌸
j|j (ji)|鸡|jī|Chicken|🐔
q|q (qi)|气球|qì qiú|Balloon|🎈
x|x (xi)|西瓜|xī guā|Watermelon|🍉
zh|zh (zhi)|猪|zhū|Pig|🐷
ch|ch (chi)|车|chē|Car|🚗
sh|sh (shi)|书|shū|Book|📖
r|r (ri)|日|rì|Sun|☀️
z|z (zi)|字|zì|Character / Word|🀄
c|c (ci)|草|cǎo|Grass|🌱
s|s (si)|伞|sǎn|Umbrella|☂️
y|y (yi)|鱼|yú|Fish|🐟
w|w (wu)|娃娃|wá wa|Doll|🪆
a|a|阿姨|ā yí|Auntie|👩
o|o|哦|ó|Oh!|😮
e|e|鹅|é|Goose|🪿
i|i|衣服|yī fu|Clothes|👕
u|u|乌龟|wū guī|Turtle|🐢
ü|ü|雨|yǔ|Rain|🌧️`,
    },
    {
      title: "第一批汉字 · First characters",
      rows: `
一|yī|一|yī|One|1️⃣
二|èr|二|èr|Two|2️⃣
三|sān|三|sān|Three|3️⃣
人|rén|人|rén|Person|🧑
口|kǒu|口|kǒu|Mouth|👄
日|rì|日|rì|Sun / Day|☀️
月|yuè|月|yuè|Moon / Month|🌙
山|shān|山|shān|Mountain|⛰️
水|shuǐ|水|shuǐ|Water|💧
火|huǒ|火|huǒ|Fire|🔥
木|mù|木|mù|Tree / Wood|🌳
大|dà|大|dà|Big|🐘
小|xiǎo|小|xiǎo|Small|🐭
中|zhōng|中|zhōng|Middle|🎯
上|shàng|上|shàng|Up|⬆️
下|xià|下|xià|Down|⬇️
天|tiān|天|tiān|Sky|🌤️
女|nǚ|女|nǚ|Woman / Girl|👧
子|zǐ|子|zǐ|Child|🧒
门|mén|门|mén|Door|🚪
马|mǎ|马|mǎ|Horse|🐎
鸟|niǎo|鸟|niǎo|Bird|🐦
雨|yǔ|雨|yǔ|Rain|🌧️
花|huā|花|huā|Flower|🌸`,
    },
  ],
};

const parsed = new Map<LanguageCode, AlphabetSection[]>();

export function getAlphabet(lang: LanguageCode): AlphabetSection[] {
  const hit = parsed.get(lang);
  if (hit) return hit;
  const sections = (RAW[lang] || []).map((sec) => ({
    title: sec.title,
    entries: sec.rows
      .trim()
      .split("\n")
      .map((line) => {
        const [letter, sound, word, roman, meaning, emoji, flag] = line.split("|");
        return {
          letter,
          sound,
          word: word && word !== "-" ? word : undefined,
          roman: roman || undefined,
          meaning: meaning || undefined,
          emoji: emoji || undefined,
          inside: flag === "*",
        } as AlphabetEntry;
      }),
  }));
  parsed.set(lang, sections);
  return sections;
}
