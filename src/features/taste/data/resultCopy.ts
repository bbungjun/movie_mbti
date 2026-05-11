import { TasteResultCopy } from '../types';

export const RESULT_COPY: Record<string, TasteResultCopy> = {
  CHASER: {
    code: 'CHASER',
    title: '도파민 추격형',
    subtitle: '빠른 전개, 강한 사건, 예측 밖의 전환에 먼저 반응하는 타입',
    description:
      '작품이 초반부터 판을 흔들고 다음 장면을 궁금하게 만들 때 몰입력이 살아납니다. 긴장감, 생존감, 추격감, 반전처럼 지금 바로 다음 화를 누르게 만드는 힘에 끌립니다.',
    strengths: ['빠른 몰입', '긴장감 감지', '반전과 속도 선호'],
    watchStyle:
      '초반 1~2화 안에 사건이 크게 움직이고, 매 회차마다 다음 선택을 궁금하게 만드는 작품이 잘 맞습니다.',
  },
  WORLDBUILDER: {
    code: 'WORLDBUILDER',
    title: '세계관 탐험형',
    subtitle: '설정, 규칙, 콘셉트가 선명한 작품을 파고드는 타입',
    description:
      '인물의 감정도 중요하지만, 그 감정이 어떤 세계와 규칙 위에서 움직이는지 보는 재미가 큽니다. 장르적 약속, 세계관의 디테일, 낯선 설정이 정교하게 맞물릴 때 오래 붙잡습니다.',
    strengths: ['세계관 독해', '설정 감각', '콘셉트 탐색'],
    watchStyle:
      'SF, 판타지, 미스터리, 디스토피아처럼 작품 안의 룰을 읽고 해석할 수 있는 이야기에 강하게 반응합니다.',
  },
  EMPATH: {
    code: 'EMPATH',
    title: '감정 몰입형',
    subtitle: '인물의 마음, 관계의 온도, 오래 남는 감정선에 끌리는 타입',
    description:
      '큰 사건보다 사람이 왜 흔들리는지, 어떤 마음을 숨기고 있는지에 먼저 반응합니다. 조용한 장면이라도 감정의 밀도가 높으면 깊게 몰입하고 오래 기억합니다.',
    strengths: ['감정선 몰입', '인물 이해', '긴 여운'],
    watchStyle:
      '휴먼드라마, 로맨스, 가족극처럼 인물의 상처와 회복, 관계의 변화가 섬세하게 쌓이는 작품이 잘 맞습니다.',
  },
  OBSERVER: {
    code: 'OBSERVER',
    title: '관계 관찰형',
    subtitle: '인물 사이의 긴장, 케미, 권력 관계를 읽는 타입',
    description:
      '사건의 규모보다 그 사건 안에서 누가 누구를 믿고, 의심하고, 배신하고, 지키는지가 중요합니다. 관계의 균열과 거리감이 바뀌는 순간에 몰입도가 올라갑니다.',
    strengths: ['관계 긴장감', '케미 감지', '갈등 구조 파악'],
    watchStyle:
      '복수극, 법정극, 사회극, 관계 중심 스릴러처럼 사람 사이의 압력이 이야기의 핵심인 작품이 잘 맞습니다.',
  },
  CLOSER: {
    code: 'CLOSER',
    title: '서사 완주형',
    subtitle: '복선, 회수, 결말의 정리감에서 만족을 느끼는 타입',
    description:
      '이야기가 벌여 놓은 약속을 어떻게 끝까지 책임지는지 중요하게 봅니다. 감정이든 사건이든 마지막에 납득 가능한 모양으로 닫힐 때 만족감이 큽니다.',
    strengths: ['회수 감각', '완성도 선호', '서사 구조 파악'],
    watchStyle:
      '수사극, 복수극, 미스터리처럼 복선과 선택의 결과가 끝에서 또렷하게 맞물리는 작품이 잘 맞습니다.',
  },
  MOODIST: {
    code: 'MOODIST',
    title: '무드 수집형',
    subtitle: '속도보다 분위기, 장면의 공기, 감상 후 잔상을 중시하는 타입',
    description:
      '줄거리의 속도보다 작품이 남기는 감각을 더 오래 붙잡습니다. 대사 한 줄, 조용한 표정, 배경의 공기처럼 설명하기 어려운 무드가 오래 남는 편입니다.',
    strengths: ['분위기 감지', '장면 기억력', '감상 후 여운'],
    watchStyle:
      '슬로우번 드라마, 감성 로맨스, 잔잔한 미스터리처럼 보고 난 뒤에도 특정 장면이 계속 떠오르는 작품이 잘 맞습니다.',
  },
};

const LEGACY_CLUSTER_MAP: Record<string, keyof typeof RESULT_COPY> = {
  DCP: 'CHASER',
  DCR: 'OBSERVER',
  DEP: 'CLOSER',
  DER: 'EMPATH',
  ACP: 'WORLDBUILDER',
  ACR: 'MOODIST',
  AEP: 'CLOSER',
  AER: 'EMPATH',
  DCPN: 'CHASER',
  DCPS: 'CLOSER',
  DCRN: 'OBSERVER',
  DCRS: 'OBSERVER',
  DEPN: 'CHASER',
  DEPS: 'CLOSER',
  DERN: 'OBSERVER',
  DERS: 'EMPATH',
  ACPN: 'WORLDBUILDER',
  ACPS: 'WORLDBUILDER',
  ACRN: 'MOODIST',
  ACRS: 'MOODIST',
  AEPN: 'WORLDBUILDER',
  AEPS: 'CLOSER',
  AERN: 'MOODIST',
  AERS: 'EMPATH',
};

export const LEGACY_RESULT_COPY: Record<string, TasteResultCopy> = Object.fromEntries(
  Object.entries(LEGACY_CLUSTER_MAP).map(([legacyCode, clusterCode]) => [
    legacyCode,
    {
      ...RESULT_COPY[clusterCode],
      code: legacyCode,
    },
  ])
);

export const FALLBACK_RESULT_COPY = RESULT_COPY.EMPATH;
