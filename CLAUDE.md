# 무드미터

아침 등교 때 전자칠판에서 학생이 자기 이름을 감정 칸(RULER 무드미터 10×10)에 붙이는 정적 웹앱입니다.

- 빌드 없음: `index.html`, `style.css`, `app.js`, `emotions.js`
- 저장: 칠판 브라우저 localStorage `moodmeter.v1`뿐입니다. 서버와 학생 정보 전송은 없습니다.
- 선생님 설정: 서랍 오른쪽 아래 톱니를 0.8초 길게 누르면 열립니다.
- 로컬 실행: 상위 폴더 `.claude/launch.json`의 `mood-meter`(python http.server 5201)
- 배포: GitHub Pages
