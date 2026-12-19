// 무드미터 100개 감정 (위→아래: 활력 높음→낮음, 왼→오른: 쾌적함 낮음→높음)
const EMOTION_ROWS = [
  [["격분한","Enraged"],["공황에 빠진","Panicked"],["스트레스 받는","Stressed"],["초조한","Jittery"],["충격받은","Shocked"],["놀란","Surprised"],["긍정적인","Upbeat"],["흥겨운","Festive"],["아주 신나는","Exhilarated"],["황홀한","Ecstatic"]],
  [["격노한","Livid"],["몹시 화가 난","Furious"],["좌절한","Frustrated"],["신경이 날카로운","Tense"],["망연자실한","Stunned"],["들뜬","Hyper"],["쾌활한","Cheerful"],["동기 부여된","Motivated"],["영감을 받은","Inspired"],["의기양양한","Elated"]],
  [["화가 치밀어 오른","Fuming"],["겁먹은","Frightened"],["화난","Angry"],["초조한","Nervous"],["안절부절못하는","Restless"],["기운이 넘치는","Energized"],["활발한","Lively"],["흥분한","Excited"],["낙관적인","Optimistic"],["열광하는","Enthusiastic"]],
  [["불안한","Anxious"],["우려하는","Apprehensive"],["근심하는","Worried"],["짜증나는","Irritated"],["거슬리는","Annoyed"],["만족스러운","Pleased"],["집중하는","Focused"],["행복한","Happy"],["자랑스러운","Proud"],["짜릿한","Thrilled"]],
  [["불쾌한","Repulsed"],["골치 아픈","Troubled"],["염려하는","Concerned"],["마음이 불편한","Uneasy"],["언짢은","Peeved"],["유쾌한","Pleasant"],["기쁜","Joyful"],["희망찬","Hopeful"],["재미있는","Playful"],["더없이 행복한","Blissful"]],
  [["역겨운","Disgusted"],["침울한","Glum"],["실망스러운","Disappointed"],["의욕 없는","Down"],["냉담한","Apathetic"],["속 편한","At Ease"],["태평한","Easygoing"],["자족하는","Content"],["다정한","Loving"],["충만한","Fulfilled"]],
  [["비관적인","Pessimistic"],["시무룩한","Morose"],["낙담한","Discouraged"],["슬픈","Sad"],["지루한","Bored"],["평온한","Calm"],["안전한","Secure"],["만족스러운","Satisfied"],["감사하는","Grateful"],["감동적인","Touched"]],
  [["소외된","Alienated"],["비참한","Miserable"],["쓸쓸한","Lonely"],["기죽은","Disheartened"],["피곤한","Tired"],["여유로운","Relaxed"],["차분한","Chill"],["편안한","Restful"],["축복받은","Blessed"],["안정적인","Balanced"]],
  [["의기소침한","Despondent"],["우울한","Depressed"],["뚱한","Sullen"],["기진맥진한","Exhausted"],["지친","Fatigued"],["한가로운","Mellow"],["생각에 잠긴","Thoughtful"],["평화로운","Peaceful"],["편한","Comfortable"],["근심 걱정 없는","Carefree"]],
  [["절망한","Despairing"],["가망 없는","Hopeless"],["고독한","Desolate"],["소모된","Spent"],["진이 빠진","Drained"],["나른한","Sleepy"],["흐뭇한","Complacent"],["고요한","Tranquil"],["안락한","Cozy"],["안온한","Serene"]],
];

// 사분면별 왼쪽 끝 → 오른쪽 끝 색
const QUAD_COLORS = {
  red:    ["#8a1d24", "#f47a20"],
  yellow: ["#f9e66e", "#f5a524"],
  blue:   ["#222c8e", "#2aa5ea"],
  green:  ["#a9d22c", "#1d9437"],
};

function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
function luminance([r, g, b]) {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

const EMOTIONS = [];
EMOTION_ROWS.forEach((row, r) => {
  row.forEach(([ko, en], c) => {
    const top = r < 5, left = c < 5;
    const quad = top ? (left ? "red" : "yellow") : (left ? "blue" : "green");
    const [from, to] = QUAD_COLORS[quad].map(hexToRgb);
    let rgb = mix(from, to, (c % 5) / 4);
    // 가운데에서 멀어질수록(감정이 셀수록) 조금 더 짙게
    const far = top ? 4 - r : r - 5;
    rgb = mix(rgb, [0, 0, 0], far * 0.035);
    const dark = luminance(rgb) > 0.42;
    EMOTIONS.push({ ko, en, r, c, quad, bg: `rgb(${rgb.join(",")})`, fg: dark ? "#3b2a05" : "#ffffff" });
  });
});
