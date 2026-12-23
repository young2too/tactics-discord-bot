# TACTICS realtime server

Render에서 저장소의 `render.yaml` Blueprint를 생성하면 웹 화면과 단일 방 WebSocket 서버가 하나의 Web Service로 배포됩니다.

운영 웹은 접속한 Render 도메인의 `/ws`를 자동 사용하므로 별도 서버 주소 환경변수가 필요 없습니다.

지원 흐름:

- 닉네임으로 빈 좌석 참가
- 방장이 8~13명 포메이션 선택
- 부족한 좌석을 AI로 채운 뒤 직업 무작위 배정
- 게임 중 연결이 끊긴 인간 좌석을 AI가 임시 인계
- 브라우저에 보관한 재접속 토큰으로 원래 사용자가 같은 좌석 회수
- 서버 권위형 마나 보급, 쿨다운, 스킬 판정, 사망 공개와 승리 판정
- 공개 채팅, 동맹 채팅과 수신자 전용 귓말
- 서버 AI가 연결이 끊긴 인간 좌석과 빈 좌석을 동일한 규칙으로 조작
- 게임 종료 후 방장이 같은 단일 방을 새 로비로 초기화

## LLM 대화 해석

기본값은 규칙형 AI입니다. 서버 환경 변수 `GEMINI_API_KEY`를 설정하면 Gemini 3.5 Flash Lite가 사람 → AI 귓말의 질문 분류와 잡담만 담당합니다. 공개·동맹 대화, 신뢰 판정, 스킬 실행은 규칙형입니다. 키는 서버에만 저장하세요.

활성화 전에 참가자에게 현재 귓말과 같은 사람이 해당 AI에 보낸 최근 귓말 최대 4개 및 좌석 번호가 Google로 전송됨을 안내하세요. 무료 등급에서는 제품 개선에 사용될 수 있습니다. 개인정보를 입력하지 마세요.

프로세스당 분당 15회, 태평양 시간 기준 하루 500회로 제한합니다. 재시작하면 로컬 카운터가 초기화되므로 무료 프로젝트를 사용하세요. 3.5초 초과 또는 API 오류 시 규칙형으로 처리하고 429 이후 1분간 호출을 쉽니다.

Gemini 키가 없고 `OPENAI_API_KEY`와 `OPENAI_AI_ENABLED=true`가 모두 설정된 경우에만 기존 GPT 대화·전략 기능을 사용합니다.

- `OPENAI_AI_ENABLED`: `false`로 설정하면 LLM 비활성화
- `OPENAI_MODEL_DIALOGUE`: 기본값 `gpt-5.6-luna`
- `OPENAI_MODEL_STRATEGY`: AI별 주관적 사실과 합법 행동 후보를 판단하는 모델, 기본값 `gpt-5.6-terra`
- `OPENAI_TIMEOUT_MS`: 기본값 `3500`
- `OPENAI_STRATEGY_MIN_INTERVAL_MS`: 전략 LLM 호출 사이의 최소 간격, 기본값 `30000`
- `OPENAI_STRATEGY_MAX_CALLS_PER_GAME`: 게임당 전략 LLM 호출 상한, 기본값 `12` (이후 규칙형 AI로 계속 진행)

API 키는 Render Secret 환경변수로만 설정하고 저장소에 커밋하지 마세요.
