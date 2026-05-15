# 본 콘텐츠 선택형 취향 테스트 구현 계획

> **에이전트 작업자용 필수 안내:** 이 계획을 구현할 때는 `superpowers:subagent-driven-development`를 추천합니다. 또는 `superpowers:executing-plans`로 순서대로 진행할 수 있습니다. 각 단계는 체크박스(`- [ ]`)로 추적합니다.

**목표:** 기존의 랜덤 작품 평점 방식 대신, 사용자가 먼저 본 콘텐츠를 고르고, 선택한 콘텐츠만 평점으로 평가한 뒤, 평가 품질에 따라 결과 신뢰도를 보여주는 흐름을 만든다.

**구조:** 기존 분석 엔진과 제출 API는 그대로 유지한다. 선택/신뢰도 계산용 작은 helper를 추가하고, `useTasteTestSession`에 `selecting`과 `rating` 단계를 넣는다. 이후 포스터 그리드 선택 화면을 만들고, `TasteTestFlow`와 결과 화면에 연결한다.

**기술 스택:** Next.js 14 App Router, React 18 client components, TypeScript, Tailwind CSS, Vitest.

---

## 파일 구조

- 새 파일 `src/features/taste/lib/tasteTestSelection.ts`
  - 본 콘텐츠 선택 수, 최소 선택 조건, 선택한 콘텐츠 순서, 결과 신뢰도 계산을 담당한다.
- 새 파일 `src/features/taste/lib/tasteTestSelection.test.ts`
  - 선택/신뢰도 helper의 테스트를 담당한다.
- 새 파일 `src/features/taste/components/TasteContentSelection.tsx`
  - 사용자가 본 콘텐츠를 고르는 포스터 그리드 화면이다.
- 수정 `src/features/taste/hooks/useTasteTestSession.ts`
  - 랜덤 테스트 콘텐츠 중심 상태를, 선택 단계와 평점 단계가 있는 상태로 바꾼다.
- 수정 `src/features/taste/hooks/useTasteTestPersistence.ts`
  - 선택 단계, 선택한 콘텐츠 ID를 로컬 저장소에 저장한다.
- 수정 `src/features/taste/storage/localTasteResultStorage.ts`
  - 진행 중 테스트 저장소 버전을 올리고, `phase`, `selectedContentIds`를 추가한다.
- 수정 `src/features/taste/hooks/useTasteTestViewModel.ts`
  - 분석 미리보기 콘텐츠를 선택/평점 데이터 기준으로 만든다.
- 수정 `src/features/taste/components/TasteTestFlow.tsx`
  - 선택 화면, 평점 화면, 분석 화면을 순서대로 보여준다.
- 수정 `src/features/taste/components/TasteHomePoster.tsx`
  - 첫 화면에서 “본 콘텐츠 선택 → 평점 → 취향 분석”이 명확하게 보이도록 문구를 바꾼다.
- 수정 `src/features/taste/components/result/TasteResultContentSection.tsx`
  - 결과 화면에 분석 신뢰도를 보여준다.
- 수정 `src/features/taste/components/TasteTestFooter.tsx`
  - 선택한 콘텐츠를 평가한다는 흐름에 맞게 하단 문구를 다듬는다.

---

## 작업 1: 선택/신뢰도 helper 추가

**파일:**
- 생성: `src/features/taste/lib/tasteTestSelection.ts`
- 생성: `src/features/taste/lib/tasteTestSelection.test.ts`

### 목적

UI와 훅에 로직을 흩뿌리지 않도록, “몇 개 이상 선택해야 하는지”, “선택한 콘텐츠를 어떤 순서로 평가할지”, “결과 신뢰도를 어떻게 표시할지”를 순수 함수로 분리한다.

### 단계

- [ ] 실패하는 테스트를 먼저 작성한다.

테스트할 내용:

- 최소 3개를 선택해야 다음 단계로 넘어갈 수 있다.
- 선택한 콘텐츠는 원래 카탈로그 순서대로 정렬된다.
- 알 수 없는 콘텐츠 ID는 무시된다.
- 평가 개수와 장르 다양성에 따라 결과 신뢰도는 `light`, `moderate`, `stable` 중 하나가 된다.

실행:

```bash
npm test -- src/features/taste/lib/tasteTestSelection.test.ts
```

예상 결과:

- 처음에는 `tasteTestSelection` 파일이 없으므로 실패해야 한다.

- [ ] 최소 구현을 작성한다.

필요한 export:

```ts
export const MIN_WATCHED_SELECTION_COUNT = 3;
export const STABLE_ANALYSIS_RATING_COUNT = 7;
export const MODERATE_ANALYSIS_RATING_COUNT = 4;

export type TasteResultConfidenceLevel = 'light' | 'moderate' | 'stable';

export interface TasteResultConfidence {
  level: TasteResultConfidenceLevel;
  label: string;
  body: string;
}
```

필요한 함수:

```ts
getWatchedSelectionStatus(selectedContentIds)
orderSelectedContents(contents, selectedContentIds)
getTasteResultConfidence(ratings, contents)
```

- [ ] 테스트가 통과하는지 확인한다.

실행:

```bash
npm test -- src/features/taste/lib/tasteTestSelection.test.ts
```

- [ ] 커밋한다.

```bash
git add src/features/taste/lib/tasteTestSelection.ts src/features/taste/lib/tasteTestSelection.test.ts
git commit -m "feat: add watched content selection helpers"
```

---

## 작업 2: 세션 상태에 선택 단계 추가

**파일:**
- 수정: `src/features/taste/hooks/useTasteTestSession.ts`
- 수정: `src/features/taste/storage/localTasteResultStorage.ts`
- 수정: `src/features/taste/hooks/useTasteTestPersistence.ts`
- 테스트: `src/features/taste/lib/tasteTestSelection.test.ts`

### 목적

현재 테스트는 홈에서 시작하면 바로 랜덤 10개 콘텐츠를 평가하는 구조다. 이걸 다음 구조로 바꾼다.

```text
홈
→ selecting: 본 콘텐츠 선택
→ rating: 선택한 콘텐츠만 평점
→ analyzing: 기존 분석 화면
→ result: 기존 결과 화면
```

### 단계

- [ ] 선택 ID 정규화 테스트를 추가한다.

필요한 함수:

```ts
normalizeSelectedContentIds(contents, selectedContentIds)
```

검증할 동작:

- 같은 ID가 중복되면 한 번만 남긴다.
- 카탈로그에 없는 ID는 제거한다.
- 정상 ID는 기존 순서를 유지한다.

- [ ] 테스트가 실패하는지 확인한다.

```bash
npm test -- src/features/taste/lib/tasteTestSelection.test.ts
```

- [ ] `normalizeSelectedContentIds`를 구현한다.

이 함수는 저장소에서 복원한 데이터가 오래되었거나 깨져 있어도 안전하게 세션을 만들기 위한 보호막이다.

- [ ] 진행 중 테스트 저장소 버전을 올린다.

`localTasteResultStorage.ts`에서:

```ts
IN_PROGRESS: 'tasteTestInProgressV4'
```

새 타입:

```ts
export type TasteTestPhase = 'selecting' | 'rating';
```

`InProgressTasteTest`에 추가:

```ts
selectedContentIds: string[];
phase: TasteTestPhase;
```

- [ ] `useTasteTestSession.ts`에 상태를 추가한다.

추가할 상태:

```ts
const [selectedContentIds, setSelectedContentIds] = useState<string[]>([]);
const [phase, setPhase] = useState<TasteTestPhase>('selecting');
```

추가할 액션:

```ts
toggleWatchedContent(contentId)
startRatingSelectedContents()
```

`startRatingSelectedContents`는 최소 3개 이상 선택된 경우에만 동작해야 한다.

- [ ] 저장/복원 로직을 수정한다.

`useTasteTestPersistence.ts`에서 저장할 값:

```ts
selectedContentIds,
phase,
```

- [ ] 테스트를 실행한다.

```bash
npm test -- src/features/taste/lib/tasteTestSelection.test.ts
```

- [ ] 커밋한다.

```bash
git add src/features/taste/hooks/useTasteTestSession.ts src/features/taste/hooks/useTasteTestPersistence.ts src/features/taste/storage/localTasteResultStorage.ts src/features/taste/lib/tasteTestSelection.ts src/features/taste/lib/tasteTestSelection.test.ts
git commit -m "feat: track watched content selection phase"
```

---

## 작업 3: 본 콘텐츠 선택 UI 만들기

**파일:**
- 생성: `src/features/taste/components/TasteContentSelection.tsx`
- 수정: `src/features/taste/components/TasteTestFlow.tsx`

### 목적

사용자가 본 작품을 먼저 고를 수 있는 포스터 그리드 화면을 만든다. 이 화면은 평점 컨트롤보다 먼저 나와야 한다.

### 화면 요구사항

- 포스터 카드 그리드로 콘텐츠를 보여준다.
- 카드에는 제목, 연도, 장르 일부를 표시한다.
- 클릭/탭으로 선택과 해제를 할 수 있다.
- 선택된 카드는 빨간 테두리나 배지로 구분한다.
- 선택 개수를 항상 보여준다.
- 3개 미만이면 “평점 매기기” 버튼이 비활성화된다.
- 3개 이상이면 선택한 콘텐츠 평가 단계로 넘어간다.

### 단계

- [ ] `TasteContentSelection.tsx`를 만든다.

필요한 props:

```ts
interface TasteContentSelectionProps {
  contents: StreamingContent[];
  selectedContentIds: string[];
  selectedCount: number;
  remainingCount: number;
  canContinue: boolean;
  onToggle: (contentId: string) => void;
  onContinue: () => void;
}
```

- [ ] `TasteTestFlow.tsx`에서 선택 단계일 때 이 컴포넌트를 렌더링한다.

조건:

```tsx
if (test.phase === 'selecting') {
  return <TasteContentSelection ... />;
}
```

- [ ] 빌드한다.

```bash
npm run build
```

- [ ] 커밋한다.

```bash
git add src/features/taste/components/TasteContentSelection.tsx src/features/taste/components/TasteTestFlow.tsx
git commit -m "feat: add watched content selection screen"
```

---

## 작업 4: 첫 화면 포지셔닝 수정

**파일:**
- 수정: `src/features/taste/components/TasteHomePoster.tsx`

### 목적

첫 화면에서 사용자가 바로 이해해야 하는 메시지는 이것이다.

```text
내가 본 콘텐츠를 고른다.
그 콘텐츠에 평점을 매긴다.
그 평점을 바탕으로 내 취향을 깊게 분석한다.
```

지금처럼 “테스트 시작”만 강조하면 사용자가 이 서비스가 정확히 뭘 해주는지 알기 어렵다.

### 단계

- [ ] 첫 화면 문구를 바꾼다.

문구 방향:

- “본 작품 고르기”
- “평점 매기기”
- “취향 지도 받기”
- “내가 실제로 본 콘텐츠 기반 분석”

현재 파일의 한글이 깨져 있는 상태라면, 우선 영어 문구로 안전하게 교체하고 이후 한국어 카피를 별도로 정리한다.

권장 영어 문구:

```tsx
Pick watched titles
Rate them
Get your taste map
```

CTA:

```tsx
Start with watched titles
```

- [ ] 빌드한다.

```bash
npm run build
```

- [ ] 커밋한다.

```bash
git add src/features/taste/components/TasteHomePoster.tsx
git commit -m "copy: clarify watched-title taste analysis"
```

---

## 작업 5: 평점 중 “사실 안 봤어요” 처리 추가

**파일:**
- 수정: `src/features/taste/hooks/useTasteTestSession.ts`
- 수정: `src/features/taste/components/TasteContentCard.tsx`
- 수정: `src/features/taste/components/TasteTestFlow.tsx`

### 목적

사용자가 선택 단계에서 실수로 고른 작품이 있을 수 있다. 평점 단계에서 “사실 안 봤어요”를 누르면 그 작품을 평가 목록에서 제거해야 한다.

### 단계

- [ ] 세션에 액션을 추가한다.

추가할 함수:

```ts
removeCurrentContentFromSelection()
```

동작:

- 현재 콘텐츠의 rating을 제거한다.
- `selectedContentIds`에서 현재 콘텐츠 ID를 제거한다.
- `testContents`에서도 제거한다.
- 제거 후 목록이 비면 다시 `selecting` 단계로 돌아간다.
- 현재 index가 목록 길이를 넘지 않게 보정한다.

- [ ] `TasteContentCard.tsx`에 작은 보조 버튼을 추가한다.

문구 예:

```text
I did not watch this after all
```

한국어 카피를 안정적으로 넣을 수 있는 상태라면:

```text
사실 안 본 작품이에요
```

- [ ] `TasteTestFlow.tsx`에서 prop으로 연결한다.

```tsx
onRemoveFromSelection={test.removeCurrentContentFromSelection}
```

- [ ] 빌드한다.

```bash
npm run build
```

- [ ] 커밋한다.

```bash
git add src/features/taste/hooks/useTasteTestSession.ts src/features/taste/components/TasteContentCard.tsx src/features/taste/components/TasteTestFlow.tsx
git commit -m "feat: allow removing selected title while rating"
```

---

## 작업 6: 결과 화면에 분석 신뢰도 표시

**파일:**
- 수정: `src/features/taste/components/result/TasteResultContentSection.tsx`
- 테스트: `src/features/taste/lib/tasteTestSelection.test.ts`

### 목적

결과가 항상 “정답”처럼 보이면 사용자가 오히려 의심할 수 있다. 평가한 작품 수와 다양성을 기준으로 분석 신뢰도를 솔직하게 보여주면 서비스가 더 신뢰감 있게 느껴진다.

### 신뢰도 기준

- `Light estimate`
  - 평가 수가 적다.
  - “현재 평가 기준으로 이런 신호가 보인다” 정도로 표현한다.
- `Moderate analysis`
  - 4개 이상 평가했다.
  - 어느 정도 유의미한 취향 신호가 있다.
- `Stable analysis`
  - 7개 이상 평가했고 장르 다양성도 있다.
  - 패턴이 안정적으로 보인다고 표현한다.

### 단계

- [ ] 결과 컴포넌트에서 helper를 import한다.

```ts
import { getTasteResultConfidence } from '../../lib/tasteTestSelection';
```

- [ ] `result.ratings`와 `ratedContents`로 신뢰도를 계산한다.

```ts
const resultConfidence = getTasteResultConfidence(
  result.ratings,
  ratedContents.map((item) => item.content)
);
```

- [ ] 결과 섹션 상단 또는 왼쪽 컬럼에 신뢰도 패널을 추가한다.

표시 내용:

- 라벨: `Light estimate`, `Moderate analysis`, `Stable analysis`
- 설명 문장: helper에서 반환한 `body`

- [ ] 테스트와 빌드를 실행한다.

```bash
npm test -- src/features/taste/lib/tasteTestSelection.test.ts
npm run build
```

- [ ] 커밋한다.

```bash
git add src/features/taste/components/result/TasteResultContentSection.tsx
git commit -m "feat: show taste analysis confidence"
```

---

## 작업 7: 최종 검증

**파일:**
- 작업 1~6에서 수정한 모든 파일

### 자동 검증

- [ ] 선택 helper 테스트 실행

```bash
npm test -- src/features/taste/lib/tasteTestSelection.test.ts
```

- [ ] 기존 추천 테스트 실행

```bash
npm test -- src/features/taste/lib/recommendContents.test.ts
```

- [ ] 분석 API 테스트 실행

```bash
npm test -- src/features/taste/lib/tasteResultsAnalyzeRoute.test.ts
```

- [ ] 전체 테스트 실행

```bash
npm test
```

- [ ] 프로덕션 빌드 실행

```bash
npm run build
```

### 수동 QA

개발 서버 실행:

```bash
npm run dev
```

열기:

```text
http://127.0.0.1:3000
```

확인할 것:

- 첫 화면에서 “본 콘텐츠 선택 → 평점 → 취향 분석”이 이해된다.
- CTA를 누르면 본 콘텐츠 선택 그리드가 열린다.
- 3개 미만 선택 시 다음 버튼이 비활성화된다.
- 3개 이상 선택하면 평점 단계로 이동한다.
- 평점 화면에는 선택한 콘텐츠만 나온다.
- 실수로 고른 콘텐츠를 제거할 수 있다.
- 제출 후 결과 화면이 정상 렌더링된다.
- 결과 화면에 분석 신뢰도가 표시된다.

### 마지막 커밋

검증 중 수정이 생겼다면:

```bash
git add src docs
git commit -m "fix: polish watched content test flow"
```

수정이 없으면 빈 커밋은 만들지 않는다.

---

## 범위 밖

이번 구현에 포함하지 않는 것:

- 자유 검색으로 콘텐츠 추가하기
- 사용자가 직접 콘텐츠를 등록하기
- 외부 시청 기록 가져오기
- 추천 엔진 전체 재작성
- 콘텐츠 카탈로그 대규모 확장

단, 선택형 흐름을 넣으면 “사용자가 아는 작품이 부족하다”는 문제가 더 명확히 보일 수 있다. 그 경우 다음 단계는 인기 한국/글로벌 영화와 시리즈를 더 추가하는 것이다.

---

## 자체 검토

- 설계 문서 요구사항 반영:
  - 첫 화면 명확성, 본 콘텐츠 선택, 선택 콘텐츠만 평점, 결과 신뢰도, 로컬 저장, 기존 분석 유지가 모두 포함되어 있다.
- 불완전한 자리표시자:
  - 없음.
- 타입 일관성:
  - `TasteTestPhase`, `selectedContentIds`, `phase`, `selectionStatus`를 먼저 정의하고 이후 작업에서 사용한다.
- 범위:
  - 카탈로그 확장과 검색 기능은 이번 계획에서 제외했다.
