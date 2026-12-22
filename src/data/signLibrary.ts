export type AvatarId = 'male' | 'female';

export type WidgetGestureId =
  | 'greeting_wave'
  | 'gratitude_chin'
  | 'morning_rise'
  | 'meet_together'
  | 'help_support';

export interface FingerPose {
  thumb: number; // 0 = extended, 1 = curled
  index: number;
  middle: number;
  ring: number;
  pinky: number;
  spread: number; // 0 = fingers together, 1 = fanned out
}

export interface ArmPose {
  raiseForward: number; // radians, 0 = arm at side, + = raise forward/up
  abductOut: number; // radians, + = outward away from torso, - = across chest
  rollInward: number; // radians, + = rotate forearm inward toward chest
  elbowFlex: number; // radians, 0 = straight, 2.2 = bent tight
  forearmTwist: number; // radians, + = supinate palm up/toward face
  wristPitch: number; // radians, + = flex palm forward/down
  wristYaw: number; // radians, side-to-side wave
}

export interface AvatarPose {
  spineTilt: number; // forward/back lean (+ = lean slightly toward viewer)
  spineTwist: number; // torso yaw
  headPitch: number; // + = nod down
  headYaw: number; // + = turn left
  headRoll: number; // + = tilt head right
  browLift: number; // -1 furrowed to +1 raised
  smile: number; // 0 neutral to 1 warm smile
  blink: number; // 0 open to 1 closed
  leftArm: ArmPose;
  rightArm: ArmPose;
  leftHand: FingerPose;
  rightHand: FingerPose;
}

export interface SignKeyframe {
  time: number;
  glossLabel: string;
  pose: AvatarPose;
}

export type PhraseCategory = 'greeting' | 'gratitude' | 'daily' | 'help';

export type WidgetLanguageMode = 'bilingual' | 'mn' | 'en';

export interface BilingualPhrase {
  id: string;
  category: PhraseCategory;
  categoryLabelMn: string;
  english: string;
  mongolian: string;
  shortLabelMn: string;
  glossSequence: string[];
  stepsMn: string[];
  widgetGestureId: WidgetGestureId;
  widgetPostureHint: string;
  verificationStatus: 'demo_unverified' | 'verified';
  durationSec: number;
  keyframes: SignKeyframe[];
}

export interface WidgetSyncPayload {
  selectedAvatar: AvatarId;
  activePhraseId: string;
  englishText: string;
  mongolianText: string;
  widgetGestureId: WidgetGestureId;
  verificationStatus: 'demo_unverified' | 'verified';
  deepLinkUrl: string;
  updatedAtIso: string;
}

export interface EvaluatedPoseState {
  pose: AvatarPose;
  glossLabel: string;
  normalizedProgress: number;
}

export const NEUTRAL_FINGERS: FingerPose = {
  thumb: 0.18,
  index: 0.25,
  middle: 0.28,
  ring: 0.32,
  pinky: 0.35,
  spread: 0.12,
};

export const OPEN_PALM_FINGERS: FingerPose = {
  thumb: 0.08,
  index: 0.04,
  middle: 0.04,
  ring: 0.05,
  pinky: 0.06,
  spread: 0.35,
};

export const FLAT_TOGETHER_FINGERS: FingerPose = {
  thumb: 0.12,
  index: 0.04,
  middle: 0.04,
  ring: 0.04,
  pinky: 0.05,
  spread: 0.04,
};

export const POINT_INDEX_FINGERS: FingerPose = {
  thumb: 0.65,
  index: 0.03,
  middle: 0.88,
  ring: 0.9,
  pinky: 0.9,
  spread: 0.08,
};

export const THUMB_SUPPORT_FINGERS: FingerPose = {
  thumb: 0.1,
  index: 0.88,
  middle: 0.9,
  ring: 0.9,
  pinky: 0.9,
  spread: 0.05,
};

export const REST_LEFT_ARM: ArmPose = {
  raiseForward: 0.08,
  abductOut: 0.12,
  rollInward: 0.1,
  elbowFlex: 0.28,
  forearmTwist: 0.1,
  wristPitch: 0,
  wristYaw: 0,
};

export const REST_RIGHT_ARM: ArmPose = {
  raiseForward: 0.08,
  abductOut: 0.12,
  rollInward: 0.1,
  elbowFlex: 0.28,
  forearmTwist: 0.1,
  wristPitch: 0,
  wristYaw: 0,
};

export const NEUTRAL_POSE: AvatarPose = {
  spineTilt: 0,
  spineTwist: 0,
  headPitch: 0,
  headYaw: 0,
  headRoll: 0,
  browLift: 0.08,
  smile: 0.35,
  blink: 0,
  leftArm: REST_LEFT_ARM,
  rightArm: REST_RIGHT_ARM,
  leftHand: NEUTRAL_FINGERS,
  rightHand: NEUTRAL_FINGERS,
};

export const PHRASE_CATEGORIES: Array<{ id: 'all' | PhraseCategory; labelMn: string }> = [
  { id: 'all', labelMn: 'Бүгд' },
  { id: 'greeting', labelMn: 'Мэндчилгээ' },
  { id: 'gratitude', labelMn: 'Талархал' },
  { id: 'daily', labelMn: 'Өдөр тутам' },
  { id: 'help', labelMn: 'Тусламж' },
];

export const DATASET_DISCLAIMER =
  'Одоогоор туршилтын дохионы хөдөлгөөн ашиглаж байна. Сургалт болон албан ёсны хэрэглээнд баталгаажсан Монгол дохионы хэлний санг холбоно.';

export const BILINGUAL_PHRASES: BilingualPhrase[] = [
  {
    id: 'hello_how_are_you',
    category: 'greeting',
    categoryLabelMn: 'Мэндчилгээ',
    english: 'Hello! How are you?',
    mongolian: 'Сайн байна уу? Та сайн байна уу?',
    shortLabelMn: 'Сайн байна уу?',
    glossSequence: ['САЙН БАЙНА УУ', 'ТА', 'САЙН', 'АСУУЛТ'],
    stepsMn: [
      'Баруун алгаа мөрний орчим өргөн найрсаг инээмсэглэж зөөлөн даллана.',
      'Долоовор хуруугаараа харилцагч руугаа зөөлөн зааж “Та” гэсэн утгыг илэрхийлнэ.',
      'Хөмсгөө бага зэрэг өргөж, хоёр алгаа дээш харуулан асуултын өнгө аяс гаргана.',
    ],
    widgetGestureId: 'greeting_wave',
    widgetPostureHint: 'Баруун алга мөрний хажууд, найрсаг инээмсэглэл',
    verificationStatus: 'demo_unverified',
    durationSec: 4.4,
    keyframes: [
      {
        time: 0,
        glossLabel: 'Бэлэн',
        pose: NEUTRAL_POSE,
      },
      {
        time: 0.55,
        glossLabel: 'Сайн байна уу · Hello',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.03,
          headRoll: 0.06,
          browLift: 0.45,
          smile: 0.85,
          rightArm: {
            raiseForward: 0.82,
            abductOut: 0.52,
            rollInward: -0.15,
            elbowFlex: 1.68,
            forearmTwist: -0.2,
            wristPitch: 0.05,
            wristYaw: -0.22,
          },
          rightHand: OPEN_PALM_FINGERS,
        },
      },
      {
        time: 0.95,
        glossLabel: 'Сайн байна уу · Hello',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.03,
          headRoll: 0.08,
          browLift: 0.45,
          smile: 0.88,
          rightArm: {
            raiseForward: 0.85,
            abductOut: 0.58,
            rollInward: -0.1,
            elbowFlex: 1.65,
            forearmTwist: -0.18,
            wristPitch: 0.05,
            wristYaw: 0.24,
          },
          rightHand: OPEN_PALM_FINGERS,
        },
      },
      {
        time: 1.35,
        glossLabel: 'Сайн байна уу · Hello',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.03,
          headRoll: 0.05,
          browLift: 0.4,
          smile: 0.82,
          rightArm: {
            raiseForward: 0.82,
            abductOut: 0.52,
            rollInward: -0.15,
            elbowFlex: 1.68,
            forearmTwist: -0.2,
            wristPitch: 0.05,
            wristYaw: -0.16,
          },
          rightHand: OPEN_PALM_FINGERS,
        },
      },
      {
        time: 2.05,
        glossLabel: 'Та · You',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.05,
          headPitch: 0.03,
          browLift: 0.3,
          smile: 0.65,
          rightArm: {
            raiseForward: 1.18,
            abductOut: 0.05,
            rollInward: 0.12,
            elbowFlex: 0.45,
            forearmTwist: 0.25,
            wristPitch: -0.08,
            wristYaw: 0,
          },
          rightHand: POINT_INDEX_FINGERS,
        },
      },
      {
        time: 2.85,
        glossLabel: 'Сайн уу · Well?',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.04,
          headPitch: -0.02,
          browLift: 0.55,
          smile: 0.72,
          leftArm: {
            raiseForward: 0.52,
            abductOut: -0.15,
            rollInward: 0.35,
            elbowFlex: 1.25,
            forearmTwist: 0.6,
            wristPitch: 0,
            wristYaw: 0,
          },
          rightArm: {
            raiseForward: 0.92,
            abductOut: -0.18,
            rollInward: 0.32,
            elbowFlex: 1.85,
            forearmTwist: 0.55,
            wristPitch: 0.12,
            wristYaw: 0,
          },
          leftHand: OPEN_PALM_FINGERS,
          rightHand: FLAT_TOGETHER_FINGERS,
        },
      },
      {
        time: 3.65,
        glossLabel: 'Асуулт · How are you?',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.08,
          headPitch: 0.04,
          headRoll: -0.06,
          browLift: 0.9,
          smile: 0.6,
          leftArm: {
            raiseForward: 0.78,
            abductOut: 0.28,
            rollInward: 0.1,
            elbowFlex: 1.28,
            forearmTwist: 0.85,
            wristPitch: -0.12,
            wristYaw: 0,
          },
          rightArm: {
            raiseForward: 0.84,
            abductOut: 0.28,
            rollInward: 0.1,
            elbowFlex: 1.28,
            forearmTwist: 0.85,
            wristPitch: -0.12,
            wristYaw: 0,
          },
          leftHand: OPEN_PALM_FINGERS,
          rightHand: OPEN_PALM_FINGERS,
        },
      },
      {
        time: 4.4,
        glossLabel: 'Бэлэн',
        pose: NEUTRAL_POSE,
      },
    ],
  },
  {
    id: 'thank_you',
    category: 'gratitude',
    categoryLabelMn: 'Талархал',
    english: 'Thank you very much.',
    mongolian: 'Маш их баярлалаа.',
    shortLabelMn: 'Маш их баярлалаа',
    glossSequence: ['БАЯРЛАЛАА', 'МАШ ИХ'],
    stepsMn: [
      'Баруун гарын тэгш алгаа эрүүний орчим зөөлөн ойртуулна.',
      'Инээмсэглэн алгаа урагш, харилцагч руугаа зөөлөн сунгана.',
      'Хоёр гараа цээжний өмнө нээж чин сэтгэлийн талархлаа илэрхийлнэ.',
    ],
    widgetGestureId: 'gratitude_chin',
    widgetPostureHint: 'Тэгш алгаа эрүүнээс урагш зөөлөн сунгана',
    verificationStatus: 'demo_unverified',
    durationSec: 3.6,
    keyframes: [
      { time: 0, glossLabel: 'Бэлэн', pose: NEUTRAL_POSE },
      {
        time: 0.75,
        glossLabel: 'Баярлалаа · Thank you',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.04,
          headPitch: 0.06,
          browLift: 0.35,
          smile: 0.92,
          rightArm: {
            raiseForward: 1.05,
            abductOut: -0.22,
            rollInward: 0.42,
            elbowFlex: 1.98,
            forearmTwist: 0.55,
            wristPitch: 0.1,
            wristYaw: 0,
          },
          rightHand: FLAT_TOGETHER_FINGERS,
        },
      },
      {
        time: 1.65,
        glossLabel: 'Баярлалаа · Thank you',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.09,
          headPitch: 0.13,
          browLift: 0.3,
          smile: 0.95,
          rightArm: {
            raiseForward: 1.02,
            abductOut: 0.04,
            rollInward: 0.12,
            elbowFlex: 0.75,
            forearmTwist: 0.78,
            wristPitch: -0.22,
            wristYaw: 0,
          },
          rightHand: FLAT_TOGETHER_FINGERS,
        },
      },
      {
        time: 2.55,
        glossLabel: 'Маш их · Very much',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.06,
          headPitch: 0.05,
          browLift: 0.55,
          smile: 0.9,
          leftArm: {
            raiseForward: 0.92,
            abductOut: 0.35,
            rollInward: 0.08,
            elbowFlex: 1.05,
            forearmTwist: 0.65,
            wristPitch: -0.1,
            wristYaw: 0,
          },
          rightArm: {
            raiseForward: 0.92,
            abductOut: 0.35,
            rollInward: 0.08,
            elbowFlex: 1.05,
            forearmTwist: 0.65,
            wristPitch: -0.1,
            wristYaw: 0,
          },
          leftHand: OPEN_PALM_FINGERS,
          rightHand: OPEN_PALM_FINGERS,
        },
      },
      { time: 3.6, glossLabel: 'Бэлэн', pose: NEUTRAL_POSE },
    ],
  },
  {
    id: 'good_morning',
    category: 'daily',
    categoryLabelMn: 'Өдөр тутам',
    english: 'Good morning! Have a bright day.',
    mongolian: 'Өглөөний мэнд! Өдрийг сайхан өнгөрүүлээрэй.',
    shortLabelMn: 'Өглөөний мэнд!',
    glossSequence: ['ӨГЛӨӨ', 'НАР МАНДАХ', 'САЙХАН ӨДӨР'],
    stepsMn: [
      'Зүүн шуугаа хэвтээ байрлуулж тэнгэрийн хаяаг төлөөлнө.',
      'Баруун гараа зүүн шууны дээгүүр зөөлөн өргөн нар мандах хөдөлгөөн хийнэ.',
      'Хоёр алгаа нээн өөдрөг инээмсэглэлээр өдрийн мэнд хүргэнэ.',
    ],
    widgetGestureId: 'morning_rise',
    widgetPostureHint: 'Баруун гар зөөлөн дээшлэн нар мандах хөдөлгөөн',
    verificationStatus: 'demo_unverified',
    durationSec: 3.8,
    keyframes: [
      { time: 0, glossLabel: 'Бэлэн', pose: NEUTRAL_POSE },
      {
        time: 0.85,
        glossLabel: 'Өглөө · Morning',
        pose: {
          ...NEUTRAL_POSE,
          browLift: 0.4,
          smile: 0.78,
          leftArm: {
            raiseForward: 0.72,
            abductOut: -0.38,
            rollInward: 0.55,
            elbowFlex: 1.5,
            forearmTwist: 0.1,
            wristPitch: 0,
            wristYaw: 0,
          },
          rightArm: {
            raiseForward: 0.62,
            abductOut: -0.15,
            rollInward: 0.25,
            elbowFlex: 1.25,
            forearmTwist: 0.5,
            wristPitch: 0.08,
            wristYaw: 0,
          },
          leftHand: FLAT_TOGETHER_FINGERS,
          rightHand: OPEN_PALM_FINGERS,
        },
      },
      {
        time: 1.95,
        glossLabel: 'Өглөөний мэнд · Sunrise',
        pose: {
          ...NEUTRAL_POSE,
          headPitch: -0.05,
          browLift: 0.65,
          smile: 0.9,
          leftArm: {
            raiseForward: 0.74,
            abductOut: -0.36,
            rollInward: 0.55,
            elbowFlex: 1.52,
            forearmTwist: 0.1,
            wristPitch: 0,
            wristYaw: 0,
          },
          rightArm: {
            raiseForward: 1.48,
            abductOut: 0.15,
            rollInward: 0.1,
            elbowFlex: 0.92,
            forearmTwist: 0.3,
            wristPitch: -0.1,
            wristYaw: 0,
          },
          leftHand: FLAT_TOGETHER_FINGERS,
          rightHand: OPEN_PALM_FINGERS,
        },
      },
      {
        time: 2.85,
        glossLabel: 'Сайхан өдөр · Bright day',
        pose: {
          ...NEUTRAL_POSE,
          browLift: 0.5,
          smile: 0.88,
          leftArm: {
            raiseForward: 0.88,
            abductOut: 0.38,
            rollInward: 0.05,
            elbowFlex: 0.9,
            forearmTwist: 0.55,
            wristPitch: -0.1,
            wristYaw: 0,
          },
          rightArm: {
            raiseForward: 0.88,
            abductOut: 0.38,
            rollInward: 0.05,
            elbowFlex: 0.9,
            forearmTwist: 0.55,
            wristPitch: -0.1,
            wristYaw: 0,
          },
          leftHand: OPEN_PALM_FINGERS,
          rightHand: OPEN_PALM_FINGERS,
        },
      },
      { time: 3.8, glossLabel: 'Бэлэн', pose: NEUTRAL_POSE },
    ],
  },
  {
    id: 'nice_to_meet_you',
    category: 'greeting',
    categoryLabelMn: 'Мэндчилгээ',
    english: 'Nice to meet you.',
    mongolian: 'Тантай танилцсандаа таатай байна.',
    shortLabelMn: 'Танилцсандаа таатай',
    glossSequence: ['ТААТАЙ', 'ТАНИЛЦАХ', 'ТАНТАЙ'],
    stepsMn: [
      'Баруун алгаа цээжиндээ зөөлөн ойртуулан таатай мэдрэмж илэрхийлнэ.',
      'Хоёр долоовор хуруугаа цээжний өмнө ойртуулж уулзах утгыг харуулна.',
      'Баруун алгаа харилцагч руугаа дээш харуулан нээж дуусгана.',
    ],
    widgetGestureId: 'meet_together',
    widgetPostureHint: 'Хоёр долоовор хуруу цээжний өмнө зөөлөн нийлнэ',
    verificationStatus: 'demo_unverified',
    durationSec: 4.0,
    keyframes: [
      { time: 0, glossLabel: 'Бэлэн', pose: NEUTRAL_POSE },
      {
        time: 0.8,
        glossLabel: 'Таатай · Pleased',
        pose: {
          ...NEUTRAL_POSE,
          smile: 0.85,
          browLift: 0.35,
          rightArm: {
            raiseForward: 0.72,
            abductOut: -0.35,
            rollInward: 0.55,
            elbowFlex: 1.78,
            forearmTwist: 0.25,
            wristPitch: 0.1,
            wristYaw: 0,
          },
          rightHand: FLAT_TOGETHER_FINGERS,
        },
      },
      {
        time: 1.6,
        glossLabel: 'Танилцах · Meet',
        pose: {
          ...NEUTRAL_POSE,
          smile: 0.82,
          leftArm: {
            raiseForward: 0.88,
            abductOut: 0.24,
            rollInward: 0.15,
            elbowFlex: 1.35,
            forearmTwist: 0.2,
            wristPitch: 0,
            wristYaw: 0,
          },
          rightArm: {
            raiseForward: 0.88,
            abductOut: 0.24,
            rollInward: 0.15,
            elbowFlex: 1.35,
            forearmTwist: 0.2,
            wristPitch: 0,
            wristYaw: 0,
          },
          leftHand: POINT_INDEX_FINGERS,
          rightHand: POINT_INDEX_FINGERS,
        },
      },
      {
        time: 2.35,
        glossLabel: 'Танилцах · Meet',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.04,
          headPitch: 0.05,
          smile: 0.9,
          leftArm: {
            raiseForward: 0.92,
            abductOut: -0.18,
            rollInward: 0.42,
            elbowFlex: 1.4,
            forearmTwist: 0.25,
            wristPitch: 0,
            wristYaw: 0,
          },
          rightArm: {
            raiseForward: 0.92,
            abductOut: -0.18,
            rollInward: 0.42,
            elbowFlex: 1.4,
            forearmTwist: 0.25,
            wristPitch: 0,
            wristYaw: 0,
          },
          leftHand: POINT_INDEX_FINGERS,
          rightHand: POINT_INDEX_FINGERS,
        },
      },
      {
        time: 3.15,
        glossLabel: 'Тантай · You',
        pose: {
          ...NEUTRAL_POSE,
          smile: 0.78,
          rightArm: {
            raiseForward: 1.15,
            abductOut: 0.06,
            rollInward: 0.1,
            elbowFlex: 0.45,
            forearmTwist: 0.65,
            wristPitch: -0.1,
            wristYaw: 0,
          },
          rightHand: OPEN_PALM_FINGERS,
        },
      },
      { time: 4.0, glossLabel: 'Бэлэн', pose: NEUTRAL_POSE },
    ],
  },
  {
    id: 'please_help',
    category: 'help',
    categoryLabelMn: 'Тусламж',
    english: 'Can you help me, please?',
    mongolian: 'Надад туслаач, гуйж байна?',
    shortLabelMn: 'Надад туслаач?',
    glossSequence: ['ТУСЛАХ', 'НАДАД', 'АСУУЛТ'],
    stepsMn: [
      'Зүүн алгаа тэгш нээн тулгуур болгож байрлуулна.',
      'Баруун гарын хуруунуудаа хумиад зүүн алган дээрээс хамтдаа дээш өргөнө.',
      'Өөр рүүгээ заан хөмсгөө өргөж хүсэлтээ эелдэг илэрхийлнэ.',
    ],
    widgetGestureId: 'help_support',
    widgetPostureHint: 'Зүүн алган дээр баруун гараа түшин дээш өргөнө',
    verificationStatus: 'demo_unverified',
    durationSec: 3.8,
    keyframes: [
      { time: 0, glossLabel: 'Бэлэн', pose: NEUTRAL_POSE },
      {
        time: 0.85,
        glossLabel: 'Туслах · Help',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.04,
          browLift: 0.55,
          smile: 0.45,
          leftArm: {
            raiseForward: 0.76,
            abductOut: -0.14,
            rollInward: 0.35,
            elbowFlex: 1.42,
            forearmTwist: 0.95,
            wristPitch: 0,
            wristYaw: 0,
          },
          rightArm: {
            raiseForward: 0.84,
            abductOut: -0.12,
            rollInward: 0.32,
            elbowFlex: 1.38,
            forearmTwist: 0.25,
            wristPitch: 0,
            wristYaw: 0,
          },
          leftHand: FLAT_TOGETHER_FINGERS,
          rightHand: THUMB_SUPPORT_FINGERS,
        },
      },
      {
        time: 1.75,
        glossLabel: 'Туслах · Help',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.06,
          browLift: 0.65,
          smile: 0.48,
          leftArm: {
            raiseForward: 1.02,
            abductOut: -0.12,
            rollInward: 0.32,
            elbowFlex: 1.48,
            forearmTwist: 0.95,
            wristPitch: 0,
            wristYaw: 0,
          },
          rightArm: {
            raiseForward: 1.1,
            abductOut: -0.1,
            rollInward: 0.3,
            elbowFlex: 1.44,
            forearmTwist: 0.25,
            wristPitch: 0,
            wristYaw: 0,
          },
          leftHand: FLAT_TOGETHER_FINGERS,
          rightHand: THUMB_SUPPORT_FINGERS,
        },
      },
      {
        time: 2.8,
        glossLabel: 'Надад · Me?',
        pose: {
          ...NEUTRAL_POSE,
          spineTilt: 0.05,
          headRoll: 0.05,
          browLift: 0.85,
          smile: 0.52,
          rightArm: {
            raiseForward: 0.72,
            abductOut: -0.35,
            rollInward: 0.58,
            elbowFlex: 1.95,
            forearmTwist: 0.35,
            wristPitch: 0.12,
            wristYaw: 0,
          },
          rightHand: POINT_INDEX_FINGERS,
        },
      },
      { time: 3.8, glossLabel: 'Бэлэн', pose: NEUTRAL_POSE },
    ],
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function interpolateArmPose(a: ArmPose, b: ArmPose, t: number): ArmPose {
  return {
    raiseForward: lerp(a.raiseForward, b.raiseForward, t),
    abductOut: lerp(a.abductOut, b.abductOut, t),
    rollInward: lerp(a.rollInward, b.rollInward, t),
    elbowFlex: lerp(a.elbowFlex, b.elbowFlex, t),
    forearmTwist: lerp(a.forearmTwist, b.forearmTwist, t),
    wristPitch: lerp(a.wristPitch, b.wristPitch, t),
    wristYaw: lerp(a.wristYaw, b.wristYaw, t),
  };
}

export function interpolateFingerPose(a: FingerPose, b: FingerPose, t: number): FingerPose {
  return {
    thumb: clamp01(lerp(a.thumb, b.thumb, t)),
    index: clamp01(lerp(a.index, b.index, t)),
    middle: clamp01(lerp(a.middle, b.middle, t)),
    ring: clamp01(lerp(a.ring, b.ring, t)),
    pinky: clamp01(lerp(a.pinky, b.pinky, t)),
    spread: clamp01(lerp(a.spread, b.spread, t)),
  };
}

export function interpolatePose(a: AvatarPose, b: AvatarPose, rawT: number): AvatarPose {
  const t = smoothstep01(rawT);
  return {
    spineTilt: lerp(a.spineTilt, b.spineTilt, t),
    spineTwist: lerp(a.spineTwist, b.spineTwist, t),
    headPitch: lerp(a.headPitch, b.headPitch, t),
    headYaw: lerp(a.headYaw, b.headYaw, t),
    headRoll: lerp(a.headRoll, b.headRoll, t),
    browLift: lerp(a.browLift, b.browLift, t),
    smile: clamp01(lerp(a.smile, b.smile, t)),
    blink: clamp01(lerp(a.blink, b.blink, t)),
    leftArm: interpolateArmPose(a.leftArm, b.leftArm, t),
    rightArm: interpolateArmPose(a.rightArm, b.rightArm, t),
    leftHand: interpolateFingerPose(a.leftHand, b.leftHand, t),
    rightHand: interpolateFingerPose(a.rightHand, b.rightHand, t),
  };
}

export function evaluateSignPoseAtTime(
  phrase: BilingualPhrase,
  elapsedSeconds: number
): EvaluatedPoseState {
  const duration = Math.max(0.1, phrase.durationSec);
  const localTime = ((elapsedSeconds % duration) + duration) % duration;
  const keyframes = phrase.keyframes;

  if (keyframes.length === 0) {
    return { pose: NEUTRAL_POSE, glossLabel: '', normalizedProgress: 0 };
  }

  if (keyframes.length === 1 || localTime <= keyframes[0].time) {
    return {
      pose: keyframes[0].pose,
      glossLabel: keyframes[0].glossLabel,
      normalizedProgress: localTime / duration,
    };
  }

  for (let i = 0; i < keyframes.length - 1; i++) {
    const k0 = keyframes[i];
    const k1 = keyframes[i + 1];
    if (localTime >= k0.time && localTime <= k1.time) {
      const span = Math.max(0.0001, k1.time - k0.time);
      const ratio = (localTime - k0.time) / span;
      const activeGloss = ratio < 0.35 ? k0.glossLabel : k1.glossLabel;
      return {
        pose: interpolatePose(k0.pose, k1.pose, ratio),
        glossLabel: activeGloss,
        normalizedProgress: localTime / duration,
      };
    }
  }

  const last = keyframes[keyframes.length - 1];
  return {
    pose: last.pose,
    glossLabel: last.glossLabel,
    normalizedProgress: localTime / duration,
  };
}

export function getPhraseById(id: string): BilingualPhrase {
  return BILINGUAL_PHRASES.find((p) => p.id === id) ?? BILINGUAL_PHRASES[0];
}

export function filterPhrases(
  query: string,
  category: 'all' | PhraseCategory = 'all',
  phrases: BilingualPhrase[] = BILINGUAL_PHRASES
): BilingualPhrase[] {
  const normalized = query.trim().toLowerCase();
  return phrases.filter((phrase) => {
    const matchesCategory = category === 'all' || phrase.category === category;
    if (!matchesCategory) return false;
    if (!normalized) return true;
    return (
      phrase.mongolian.toLowerCase().includes(normalized) ||
      phrase.english.toLowerCase().includes(normalized) ||
      phrase.categoryLabelMn.toLowerCase().includes(normalized) ||
      phrase.shortLabelMn.toLowerCase().includes(normalized)
    );
  });
}

export function createWidgetSyncPayload(
  selectedAvatar: AvatarId,
  phraseId: string,
  nowIso: string = new Date().toISOString()
): WidgetSyncPayload {
  const phrase = getPhraseById(phraseId);
  return {
    selectedAvatar,
    activePhraseId: phrase.id,
    englishText: phrase.english,
    mongolianText: phrase.mongolian,
    widgetGestureId: phrase.widgetGestureId,
    verificationStatus: phrase.verificationStatus,
    deepLinkUrl: `tlanguage://avatar?phrase=${phrase.id}`,
    updatedAtIso: nowIso,
  };
}
