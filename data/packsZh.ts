/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Puzzle } from "../types";

/** Hand-picked starter puzzles for Mandarin Chinese (Simplified). */
export const CHINESE_PUZZLES: Puzzle[] = [
  {
    "id": "zh-l1-dajia",
    "difficulty": 1,
    "themeLocal": "家和人",
    "themeEn": "Home & People",
    "letters": [
      "大",
      "家",
      "人",
      "国"
    ],
    "words": [
      {
        "word": "大家",
        "x": 0,
        "y": 0,
        "direction": "h",
        "translit": "dà jiā",
        "meaningEn": "Everyone",
        "emoji": "👥"
      },
      {
        "word": "家人",
        "x": 1,
        "y": 0,
        "direction": "v",
        "translit": "jiā rén",
        "meaningEn": "Family",
        "emoji": "👪"
      }
    ],
    "bonusWords": [
      {
        "word": "大人",
        "translit": "dà rén",
        "meaningEn": "Adult",
        "emoji": "🧑"
      },
      {
        "word": "国家",
        "translit": "guó jiā",
        "meaningEn": "Country",
        "emoji": "🗺️"
      },
      {
        "word": "人",
        "translit": "rén",
        "meaningEn": "Person",
        "emoji": "🧑"
      }
    ]
  },
  {
    "id": "zh-l1-xuesheng",
    "difficulty": 1,
    "themeLocal": "上学",
    "themeEn": "School Days",
    "letters": [
      "学",
      "生",
      "大",
      "小"
    ],
    "words": [
      {
        "word": "学生",
        "x": 0,
        "y": 0,
        "direction": "h",
        "translit": "xué shēng",
        "meaningEn": "Student",
        "emoji": "🧑‍🎓"
      },
      {
        "word": "大学",
        "x": 0,
        "y": -1,
        "direction": "v",
        "translit": "dà xué",
        "meaningEn": "University",
        "emoji": "🎓"
      }
    ],
    "bonusWords": [
      {
        "word": "小学",
        "translit": "xiǎo xué",
        "meaningEn": "Primary school",
        "emoji": "🏫"
      },
      {
        "word": "大小",
        "translit": "dà xiǎo",
        "meaningEn": "Size",
        "emoji": "📏"
      }
    ]
  },
  {
    "id": "zh-l2-zhongguo",
    "difficulty": 2,
    "themeLocal": "中国",
    "themeEn": "China",
    "letters": [
      "中",
      "国",
      "家",
      "人",
      "学"
    ],
    "words": [
      {
        "word": "中国人",
        "x": 0,
        "y": 0,
        "direction": "h",
        "translit": "Zhōngguó rén",
        "meaningEn": "Chinese person"
      },
      {
        "word": "中国",
        "x": 0,
        "y": 0,
        "direction": "v",
        "translit": "Zhōngguó",
        "meaningEn": "China",
        "emoji": "🇨🇳"
      },
      {
        "word": "家人",
        "x": 2,
        "y": -1,
        "direction": "v",
        "translit": "jiā rén",
        "meaningEn": "Family",
        "emoji": "👪"
      }
    ],
    "bonusWords": [
      {
        "word": "国家",
        "translit": "guó jiā",
        "meaningEn": "Country",
        "emoji": "🗺️"
      },
      {
        "word": "中学",
        "translit": "zhōng xué",
        "meaningEn": "Middle school",
        "emoji": "🏫"
      },
      {
        "word": "人",
        "translit": "rén",
        "meaningEn": "Person",
        "emoji": "🧑"
      }
    ]
  },
  {
    "id": "zh-l2-kaixin",
    "difficulty": 2,
    "themeLocal": "开心",
    "themeEn": "Happy Heart",
    "letters": [
      "开",
      "心",
      "门",
      "小",
      "车"
    ],
    "words": [
      {
        "word": "开心",
        "x": 0,
        "y": 0,
        "direction": "h",
        "translit": "kāi xīn",
        "meaningEn": "Happy",
        "emoji": "😊"
      },
      {
        "word": "开门",
        "x": 0,
        "y": 0,
        "direction": "v",
        "translit": "kāi mén",
        "meaningEn": "Open the door",
        "emoji": "🚪"
      },
      {
        "word": "小心",
        "x": 1,
        "y": -1,
        "direction": "v",
        "translit": "xiǎo xīn",
        "meaningEn": "Be careful",
        "emoji": "⚠️"
      },
      {
        "word": "车门",
        "x": -1,
        "y": 1,
        "direction": "h",
        "translit": "chē mén",
        "meaningEn": "Car door",
        "emoji": "🚗"
      }
    ],
    "bonusWords": [
      {
        "word": "开车",
        "translit": "kāi chē",
        "meaningEn": "Drive a car",
        "emoji": "🚗"
      }
    ]
  },
  {
    "id": "zh-l3-tianshang",
    "difficulty": 3,
    "themeLocal": "天空",
    "themeEn": "Up in the Sky",
    "letters": [
      "天",
      "上",
      "下",
      "雨",
      "白",
      "马"
    ],
    "words": [
      {
        "word": "天上",
        "x": 0,
        "y": 0,
        "direction": "h",
        "translit": "tiān shàng",
        "meaningEn": "In the sky",
        "emoji": "☁️"
      },
      {
        "word": "上下",
        "x": 1,
        "y": 0,
        "direction": "v",
        "translit": "shàng xià",
        "meaningEn": "Up and down",
        "emoji": "↕️"
      },
      {
        "word": "下雨",
        "x": 1,
        "y": 1,
        "direction": "h",
        "translit": "xià yǔ",
        "meaningEn": "To rain",
        "emoji": "🌧️"
      },
      {
        "word": "白天",
        "x": 0,
        "y": -1,
        "direction": "v",
        "translit": "bái tiān",
        "meaningEn": "Daytime",
        "emoji": "🌞"
      },
      {
        "word": "雨天",
        "x": 2,
        "y": 1,
        "direction": "v",
        "translit": "yǔ tiān",
        "meaningEn": "Rainy day",
        "emoji": "☔"
      },
      {
        "word": "天下",
        "x": 2,
        "y": 2,
        "direction": "h",
        "translit": "tiān xià",
        "meaningEn": "The whole world",
        "emoji": "🌍"
      }
    ],
    "bonusWords": [
      {
        "word": "白马",
        "translit": "bái mǎ",
        "meaningEn": "White horse",
        "emoji": "🐎"
      },
      {
        "word": "马上",
        "translit": "mǎ shàng",
        "meaningEn": "Right away",
        "emoji": "⏱️"
      }
    ]
  },
  {
    "id": "zh-l3-huoshan",
    "difficulty": 3,
    "themeLocal": "山和水",
    "themeEn": "Mountains & Water",
    "letters": [
      "火",
      "山",
      "水",
      "车",
      "花",
      "果"
    ],
    "words": [
      {
        "word": "火山",
        "x": 0,
        "y": 0,
        "direction": "h",
        "translit": "huǒ shān",
        "meaningEn": "Volcano",
        "emoji": "🌋"
      },
      {
        "word": "山水",
        "x": 1,
        "y": 0,
        "direction": "v",
        "translit": "shān shuǐ",
        "meaningEn": "Landscape",
        "emoji": "🏞️"
      },
      {
        "word": "水果",
        "x": 1,
        "y": 1,
        "direction": "h",
        "translit": "shuǐ guǒ",
        "meaningEn": "Fruit",
        "emoji": "🍎"
      }
    ],
    "bonusWords": [
      {
        "word": "火车",
        "translit": "huǒ chē",
        "meaningEn": "Train",
        "emoji": "🚆"
      },
      {
        "word": "火花",
        "translit": "huǒ huā",
        "meaningEn": "Spark",
        "emoji": "✨"
      }
    ]
  }
];
