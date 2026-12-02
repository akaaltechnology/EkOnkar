/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageCode } from "../types";

/**
 * General-knowledge stories for each language.
 * Speaker numbers: Ethnologue 2026 via Wikipedia's "List of languages by total
 * number of speakers" (Punjabi: Wikipedia "Punjabi language", Western +
 * Eastern combined). Numbers are estimates and change over time.
 */

export interface LanguageStory {
  family: string;
  script: string;
  speakers: string;
  whereSpoken: string;
  origin: string;
  timeline: { when: string; what: string }[];
  facts: string[];
  hello: { text: string; roman: string };
  thanks: { text: string; roman: string };
}

export const SPEAKER_SOURCE =
  "Speaker estimates: Ethnologue 2026 via Wikipedia (List of languages by total number of speakers).";

export const LANGUAGE_STORIES: Record<LanguageCode, LanguageStory> = {
  pa: {
    family: "Indo-European › Indo-Aryan",
    script: "Gurmukhi (India) · Shahmukhi (Pakistan)",
    speakers: "About 150 million native speakers",
    whereSpoken: "Punjab in India and Pakistan, plus large communities in Canada, the UK, the USA and Australia",
    origin:
      "Punjabi grew out of the Prakrit and Apabhramsha languages of the Punjab region. Its name means the land of 'five waters' — the five rivers of Punjab.",
    timeline: [
      { when: "12th–15th c.", what: "Early Punjabi poetry, including the verses of Baba Farid" },
      { when: "16th c.", what: "Guru Angad Dev Ji standardises the Gurmukhi script" },
      { when: "1604", what: "The Adi Granth is compiled in Gurmukhi" },
      { when: "1947", what: "Partition: Gurmukhi is used mainly in India, Shahmukhi in Pakistan" },
      { when: "Today", what: "Punjabi is among the most spoken languages in Canada and the UK" },
    ],
    facts: [
      "Punjabi is a tonal language — rare in the Indo-European family. Pitch can change a word's meaning.",
      "Gurmukhi's core alphabet has 35 letters, known as the ਪੈਂਤੀ ਅੱਖਰੀ (painti akhri).",
      "The same language is written in two different scripts on either side of the border.",
    ],
    hello: { text: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ", roman: "Sat Sri Akal" },
    thanks: { text: "ਧੰਨਵਾਦ", roman: "Dhanvaad" },
  },
  en: {
    family: "Indo-European › Germanic",
    script: "Latin alphabet",
    speakers: "About 1.49 billion total speakers (372 million native)",
    whereSpoken: "UK, USA, Canada, Australia, India, Nigeria and as a global second language",
    origin:
      "English began with the Anglo-Saxon tribes who settled in Britain around the 5th century. Later waves of Norse and French added thousands of words.",
    timeline: [
      { when: "c. 450–1100", what: "Old English, the language of Beowulf" },
      { when: "1066", what: "The Norman Conquest brings French vocabulary" },
      { when: "1476", what: "William Caxton sets up England's first printing press" },
      { when: "c. 1600", what: "Shakespeare adds many new words and phrases" },
      { when: "Today", what: "The world's most widely learned second language" },
    ],
    facts: [
      "English has more speakers learning it as a second language than as a first language.",
      "Words like 'beef' and 'pork' came from French; 'cow' and 'pig' are older English words.",
      "English is one of the six official languages of the United Nations.",
    ],
    hello: { text: "Hello", roman: "Hello" },
    thanks: { text: "Thank you", roman: "Thank you" },
  },
  hi: {
    family: "Indo-European › Indo-Aryan",
    script: "Devanagari",
    speakers: "About 611 million total speakers (347 million native)",
    whereSpoken: "Northern and central India, plus Nepal, Fiji, Mauritius and the diaspora",
    origin:
      "Hindi developed from Sanskrit through the Prakrit and Apabhramsha languages. It shares its everyday spoken base with Urdu.",
    timeline: [
      { when: "c. 1000 CE", what: "Early forms of Hindi emerge from Apabhramsha" },
      { when: "15th–16th c.", what: "Poets such as Kabir and Tulsidas write in early Hindi" },
      { when: "14 Sept 1949", what: "Hindi in Devanagari is adopted as an official language of India (now Hindi Diwas)" },
      { when: "Today", what: "One of the most spoken languages in the world" },
    ],
    facts: [
      "In Devanagari, letters hang from a horizontal line called the shirorekha.",
      "Many English words came from Hindi, such as 'shampoo', 'jungle' and 'pyjamas'.",
      "Hindi and Punjabi share many words, like ਘਰ / घर (home) and ਪਾਣੀ / पानी (water).",
    ],
    hello: { text: "नमस्ते", roman: "Namaste" },
    thanks: { text: "धन्यवाद", roman: "Dhanyavaad" },
  },
  es: {
    family: "Indo-European › Romance",
    script: "Latin alphabet (with ñ)",
    speakers: "About 561 million total speakers (487 million native)",
    whereSpoken: "Spain, Mexico, most of Central and South America, and the USA",
    origin:
      "Spanish grew from the Latin spoken on the Iberian Peninsula, starting in the kingdom of Castile — which is why it is also called Castilian.",
    timeline: [
      { when: "c. 900s", what: "Earliest written traces of early Spanish" },
      { when: "1492", what: "Antonio de Nebrija publishes the first Spanish grammar" },
      { when: "1605", what: "Cervantes publishes Don Quixote" },
      { when: "1713", what: "The Royal Spanish Academy (RAE) is founded" },
      { when: "Today", what: "The second most spoken native language in the world" },
    ],
    facts: [
      "The letter ñ is a symbol of the Spanish language.",
      "Questions and exclamations start with upside-down marks: ¿ and ¡.",
      "Mexico has more Spanish speakers than any other country.",
    ],
    hello: { text: "¡Hola!", roman: "O-la" },
    thanks: { text: "Gracias", roman: "GRA-syas" },
  },
  fr: {
    family: "Indo-European › Romance",
    script: "Latin alphabet (with accents)",
    speakers: "About 334 million total speakers (75 million native)",
    whereSpoken: "France, Canada (Quebec), Belgium, Switzerland and much of Africa",
    origin:
      "French developed from the Latin spoken in Roman Gaul, mixed with words from the Germanic Franks — who gave France its name.",
    timeline: [
      { when: "842", what: "The Oaths of Strasbourg, among the oldest texts in early French" },
      { when: "1539", what: "Ordinance of Villers-Cotterêts makes French the language of law" },
      { when: "1635", what: "The Académie française is founded" },
      { when: "Today", what: "Spoken across five continents; official language of Canada" },
    ],
    facts: [
      "French is an official language in Canada alongside English.",
      "Many English words came from French: 'ballet', 'menu', 'restaurant'.",
      "Africa has more French speakers than Europe.",
    ],
    hello: { text: "Bonjour", roman: "bon-JOOR" },
    thanks: { text: "Merci", roman: "mair-SEE" },
  },
  de: {
    family: "Indo-European › Germanic",
    script: "Latin alphabet (with ä, ö, ü, ß)",
    speakers: "About 133 million total speakers (76 million native)",
    whereSpoken: "Germany, Austria, Switzerland, Liechtenstein, Luxembourg",
    origin:
      "German comes from the West Germanic dialects of central Europe. English and German are close cousins.",
    timeline: [
      { when: "8th c.", what: "Old High German texts appear" },
      { when: "1522", what: "Martin Luther's Bible translation helps shape standard German" },
      { when: "1880", what: "Konrad Duden publishes his spelling dictionary" },
      { when: "Today", what: "The most spoken native language in the European Union" },
    ],
    facts: [
      "Every German noun starts with a capital letter.",
      "German builds very long words by joining shorter ones together.",
      "English words like 'kindergarten' and 'pretzel' come from German.",
    ],
    hello: { text: "Hallo", roman: "HA-lo" },
    thanks: { text: "Danke", roman: "DAN-ke" },
  },
  it: {
    family: "Indo-European › Romance",
    script: "Latin alphabet",
    speakers: "About 66 million total speakers (60 million native)",
    whereSpoken: "Italy, San Marino, Switzerland, Vatican City",
    origin:
      "Standard Italian is based on the Florentine (Tuscan) dialect, made famous by the poet Dante.",
    timeline: [
      { when: "c. 1300s", what: "Dante writes the Divine Comedy in the Tuscan dialect" },
      { when: "1612", what: "The Accademia della Crusca publishes its Italian dictionary" },
      { when: "1861", what: "Italy unites; few people yet speak standard Italian" },
      { when: "Today", what: "The language of music, art and food around the world" },
    ],
    facts: [
      "Music words like 'piano', 'allegro' and 'soprano' are Italian.",
      "Italian is among the closest living languages to Latin.",
      "Words like 'pizza', 'pasta' and 'ciao' are used all over the world.",
    ],
    hello: { text: "Ciao", roman: "CHOW" },
    thanks: { text: "Grazie", roman: "GRA-tsye" },
  },
  pt: {
    family: "Indo-European › Romance",
    script: "Latin alphabet (with ã, õ, ç)",
    speakers: "About 269 million total speakers (252 million native)",
    whereSpoken: "Brazil, Portugal, Angola, Mozambique and more",
    origin:
      "Portuguese grew from Latin in the north-west of the Iberian Peninsula, from the Galician-Portuguese language of medieval poets.",
    timeline: [
      { when: "1143", what: "Portugal becomes an independent kingdom" },
      { when: "1572", what: "Luís de Camões publishes the epic Os Lusíadas" },
      { when: "1500s", what: "Explorers carry Portuguese to Brazil, Africa and Asia" },
      { when: "Today", what: "Brazil is home to most Portuguese speakers" },
    ],
    facts: [
      "Brazil has about 20 times more people than Portugal.",
      "Portuguese is an official language on four continents.",
      "The ã sound is nasal — air comes through your nose.",
    ],
    hello: { text: "Olá", roman: "o-LA" },
    thanks: { text: "Obrigado / Obrigada", roman: "o-bri-GA-du / o-bri-GA-da" },
  },
  ru: {
    family: "Indo-European › Slavic",
    script: "Cyrillic",
    speakers: "About 210 million total speakers (133 million native)",
    whereSpoken: "Russia, Belarus, Kazakhstan, Kyrgyzstan and beyond",
    origin:
      "Russian is an East Slavic language. Its Cyrillic alphabet is named after Saint Cyril, whose followers created it around the 9th–10th century.",
    timeline: [
      { when: "9th–10th c.", what: "The Cyrillic script is created" },
      { when: "1708", what: "Peter the Great simplifies the alphabet (the 'civil script')" },
      { when: "1820s–30s", what: "Alexander Pushkin shapes modern literary Russian" },
      { when: "1918", what: "Spelling reform gives today's 33-letter alphabet" },
      { when: "Today", what: "An official language of the United Nations" },
    ],
    facts: [
      "The Russian alphabet has 33 letters.",
      "Some Cyrillic letters look like Latin ones but sound different: Р is 'r', Н is 'n'.",
      "Russian is the most spoken native language in Europe.",
    ],
    hello: { text: "Привет", roman: "pri-VYET" },
    thanks: { text: "Спасибо", roman: "spa-SEE-ba" },
  },
  ja: {
    family: "Japonic",
    script: "Kanji + Hiragana + Katakana",
    speakers: "About 126 million total speakers (124 million native)",
    whereSpoken: "Japan, plus communities in Brazil and the USA",
    origin:
      "Japanese belongs to its own small family. Chinese characters (kanji) arrived around the 5th century and were later used to create the two kana syllabaries.",
    timeline: [
      { when: "c. 5th c.", what: "Chinese characters arrive in Japan" },
      { when: "712", what: "The Kojiki, Japan's oldest surviving book, is written" },
      { when: "c. 9th c.", what: "Hiragana and katakana develop" },
      { when: "c. 1000", what: "Murasaki Shikibu writes The Tale of Genji" },
      { when: "Today", what: "Used every day with three scripts mixed together" },
    ],
    facts: [
      "Japanese mixes three scripts in one sentence: kanji, hiragana and katakana.",
      "Katakana is mostly used for words borrowed from other languages.",
      "Words like 'emoji', 'karaoke' and 'tsunami' come from Japanese.",
    ],
    hello: { text: "こんにちは", roman: "Konnichiwa" },
    thanks: { text: "ありがとう", roman: "Arigatō" },
  },
  ko: {
    family: "Koreanic",
    script: "Hangul",
    speakers: "About 82 million speakers",
    whereSpoken: "South Korea, North Korea, and communities in China, the USA and Japan",
    origin:
      "Korean belongs to its own family. For centuries it was written with Chinese characters, until King Sejong created a new alphabet anyone could learn.",
    timeline: [
      { when: "1443", what: "King Sejong the Great creates Hangul" },
      { when: "1446", what: "Hangul is announced to the people" },
      { when: "20th c.", what: "Hangul becomes the main everyday script" },
      { when: "Today", what: "Hangul Day is celebrated on 9 October in South Korea" },
    ],
    facts: [
      "Hangul letters are grouped into square syllable blocks, like 한 and 글.",
      "Hangul is famous for being designed — it was made to be easy to learn.",
      "Korean pop culture (K-pop and dramas) has made Korean popular worldwide.",
    ],
    hello: { text: "안녕하세요", roman: "Annyeonghaseyo" },
    thanks: { text: "감사합니다", roman: "Gamsahamnida" },
  },
  zh: {
    family: "Sino-Tibetan › Sinitic",
    script: "Chinese characters (Simplified and Traditional) · Pinyin for pronunciation",
    speakers: "About 1.18 billion total speakers (988 million native)",
    whereSpoken: "China, Taiwan, Singapore and Chinese communities worldwide",
    origin:
      "Chinese has one of the longest written histories of any language. Its oldest known writing was carved on 'oracle bones' over 3,000 years ago.",
    timeline: [
      { when: "c. 1200 BCE", what: "Oracle-bone writing in the Shang dynasty" },
      { when: "221 BCE", what: "The first emperor, Qin Shi Huang, standardises the script" },
      { when: "1950s", what: "Simplified characters are introduced in mainland China" },
      { when: "1958", what: "Hanyu Pinyin is adopted to write pronunciation" },
      { when: "Today", what: "The language with the most native speakers in the world" },
    ],
    facts: [
      "Mandarin is tonal: mā, má, mǎ and mà are four different words.",
      "Each character is one syllable, and many words are built from two characters.",
      "Chinese is one of the six official languages of the United Nations.",
    ],
    hello: { text: "你好", roman: "Nǐ hǎo" },
    thanks: { text: "谢谢", roman: "Xièxie" },
  },
};
