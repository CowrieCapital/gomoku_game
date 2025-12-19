// 오목 게임 로직 (Game Logic)

// === 1. 게임 상수 및 변수 설정 ===
const canvas = document.getElementById('gomokuBoard');
const ctx = canvas.getContext('2d');
const statusDiv = document.getElementById('status');
const restartBtn = document.getElementById('restartBtn');

// 오목판 설정
const BOARD_SIZE = 15;    // 15x15 크기 (표준 오목판)
const CELL_SIZE = 40;     // 격자 한 칸의 크기 (픽셀)
const MARGIN = 20;        // 여백 (바둑판 선이 캔버스 끝에 딱 붙지 않게)

// 캔버스 크기 조정 (고해상도 디스플레이 대응 및 여백 포함)
canvas.width = (BOARD_SIZE - 1) * CELL_SIZE + (MARGIN * 2);
canvas.height = (BOARD_SIZE - 1) * CELL_SIZE + (MARGIN * 2);

// 게임 상태 변수
let board = [];           // 2차원 배열로 오목판 상태 저장 (0: 빈곳, 1: 흑돌, 2: 백돌)
let currentPlayer = 1;    // 1: 흑돌(사람), 2: 백돌(AI)
let isGameOver = false;   // 게임 종료 여부
let lastMove = null;      // 마지막 착수 위치 {x, y} (마지막 돌 강조용)

// === 2. 초기화 함수 ===
function initGame() {
    // 보드 배열 0으로 초기화
    board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
    currentPlayer = 1; // 흑돌 선공
    isGameOver = false;
    lastMove = null;

    statusDiv.textContent = "흑돌(사람) 차례입니다.";
    statusDiv.className = "status-bar";

    drawBoard();
}

// === 3. 화면 그리기 (렌더링) ===
function drawBoard() {
    // 1. 배경 지우기
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 2. 격자 그리기
    ctx.beginPath();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#000";

    for (let i = 0; i < BOARD_SIZE; i++) {
        // 가로선
        ctx.moveTo(MARGIN, MARGIN + i * CELL_SIZE);
        ctx.lineTo(canvas.width - MARGIN, MARGIN + i * CELL_SIZE);
        // 세로선
        ctx.moveTo(MARGIN + i * CELL_SIZE, MARGIN);
        ctx.lineTo(MARGIN + i * CELL_SIZE, canvas.height - MARGIN);
    }
    ctx.stroke();

    // 3. 화점(천원점 등) 그리기 (보드판 장식) - 선택 사항
    drawStarPoint(3, 3);
    drawStarPoint(11, 3);
    drawStarPoint(7, 7); // 정중앙
    drawStarPoint(3, 11);
    drawStarPoint(11, 11);

    // 4. 돌 그리기 (현재 board 배열 상태 반영)
    for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
            if (board[y][x] !== 0) {
                drawStone(x, y, board[y][x]);
            }
        }
    }

    // 5. 마지막 둔 돌 강조 표시 (빨간 점)
    if (lastMove) {
        const px = MARGIN + lastMove.x * CELL_SIZE;
        const py = MARGIN + lastMove.y * CELL_SIZE;

        ctx.beginPath();
        ctx.fillStyle = "red";
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 화점 그리기 헬퍼
function drawStarPoint(x, y) {
    ctx.beginPath();
    ctx.fillStyle = "#000";
    ctx.arc(MARGIN + x * CELL_SIZE, MARGIN + y * CELL_SIZE, 3, 0, Math.PI * 2);
    ctx.fill();
}

// 돌 그리기 함수
function drawStone(x, y, player) {
    const px = MARGIN + x * CELL_SIZE;
    const py = MARGIN + y * CELL_SIZE;
    const radius = CELL_SIZE * 0.4; // 돌 크기 (격자보다 약간 작게)

    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);

    // 그라데이션 효과로 입체감 주기
    const gradient = ctx.createRadialGradient(
        px - radius / 3, py - radius / 3, radius / 10,
        px, py, radius
    );

    if (player === 1) { // 흑돌
        gradient.addColorStop(0, "#555");
        gradient.addColorStop(1, "#000");
    } else { // 백돌
        gradient.addColorStop(0, "#fff");
        gradient.addColorStop(1, "#ddd");
        // 백돌 외곽선 (배경과 구분 위함)
        ctx.strokeStyle = "#ccc";
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    ctx.fillStyle = gradient;
    ctx.fill();
}

// === 4. 사용자 입력 처리 ===
canvas.addEventListener('click', (e) => {
    if (isGameOver || currentPlayer !== 1) return; // 게임 종료나 AI 차례엔 클릭 무시

    // 클릭 좌표를 격자 좌표로 변환
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // 반올림을 사용하여 가장 가까운 교차점 찾기
    const x = Math.round((clickX - MARGIN) / CELL_SIZE);
    const y = Math.round((clickY - MARGIN) / CELL_SIZE);

    // 유효한 범위인지 확인
    if (x < 0 || x >= BOARD_SIZE || y < 0 || y >= BOARD_SIZE) return;

    // 이미 돌이 있는지 확인
    if (board[y][x] !== 0) return;

    // 흑돌(사람)인 경우 금수(Forbidden Move) 확인
    if (gameRules.checkForbidden) {
        const forbiddenType = checkForbidden(x, y, 1);
        if (forbiddenType) {
            let msg = "금수입니다!";
            if (forbiddenType === 33) msg = "3-3 금수입니다!";
            if (forbiddenType === 44) msg = "4-4 금수입니다!";
            if (forbiddenType === 6) msg = "6목(장목) 금수입니다!";

            alert(msg);
            return;
        }
    }

    // 착수
    placeStone(x, y, 1);
});

// 게임 규칙 설정
const gameRules = {
    checkForbidden: true // 금수 규칙 활성화 여부
};

// === 돌 놓기 처리 함수 ===
function placeStone(x, y, player) {
    board[y][x] = player;
    lastMove = { x, y };

    drawBoard(); // 화면 갱신

    // 승리 체크
    if (checkWin(x, y, player)) {
        isGameOver = true;
        updateStatus(`${player === 1 ? '흑돌(사람)' : '백돌(AI)'} 승리!`);
        statusDiv.classList.add('win');
        setTimeout(() => alert(`${player === 1 ? '사람' : 'AI'} 승리!`), 100);
        return;
    }

    // 턴 변경
    if (player === 1) {
        currentPlayer = 2;
        updateStatus("백돌(AI) 생각 중...");
        statusDiv.classList.add('ai-turn');

        // AI가 너무 빨리 두면 어색하므로 약간의 지연 후 실행
        setTimeout(aiMove, 500);
    } else {
        currentPlayer = 1;
        updateStatus("흑돌(사람) 차례입니다.");
        statusDiv.classList.remove('ai-turn');
    }
}

function updateStatus(msg) {
    statusDiv.innerText = msg;
}

// === 5. 승리 판정 알고리즘 ===
// (x, y) 위치를 기준으로 4방향(가로, 세로, 대각선)을 검사하여 5목인지 확인
function checkWin(x, y, player) {
    const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];

    for (let [dx, dy] of directions) {
        let count = 1;

        // 정방향
        for (let i = 1; i < 6; i++) { // 6개까지 체크 (장목 확인용)
            const nx = x + dx * i;
            const ny = y + dy * i;
            if (isValid(nx, ny) && board[ny][nx] === player) count++;
            else break;
        }
        // 역방향
        for (let i = 1; i < 6; i++) {
            const nx = x - dx * i;
            const ny = y - dy * i;
            if (isValid(nx, ny) && board[ny][nx] === player) count++;
            else break;
        }

        // 흑돌은 정확히 5개여야 승리 (6개 이상은 금수지만, 승리 판정에서는 5개만 체크하거나 룰에 따라 다름)
        // 여기서는 금수 룰이 적용되므로 흑돌이 6목을 두는 것 자체가 불가능해야 함.
        // 하지만 만약 룰을 끄고 뒀다면 5개 이상이면 승리로 처리 (단순 오목)
        // 렌주룰: 백돌은 6목 이상도 승리.

        if (player === 2 && count >= 5) return true; // 백돌은 5개 이상이면 승리 (장목 허용)
        if (player === 1 && count === 5) return true; // 흑돌은 정확히 5개여야 승리
    }
    return false;
}

// === 6. 금수(Forbidden Move) 알고리즘 (렌주룰) ===
// 흑돌에게만 적용: 3-3, 4-4, 6목(Overline) 금지
function checkForbidden(x, y, player) {
    if (player !== 1) return 0; // 백돌은 금수 없음

    // 가상의 보드에 돌을 놓았다고 가정
    board[y][x] = player;

    // 1. 장목(Overline) 체크: 6개 이상 연속되면 금수
    if (checkOverline(x, y, player)) {
        board[y][x] = 0; // 원상복구
        return 6;
    }

    // 2. 3-3, 4-4 체크
    const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];
    let threeCount = 0;
    let fourCount = 0;

    for (let [dx, dy] of directions) {
        // 이 방향에서 열린 3이 만들어지는가?
        if (isOpenThree(x, y, dx, dy, player)) threeCount++;

        // 이 방향에서 4가 만들어지는가? (열린 4, 닫힌 4 모두 포함)
        if (isFour(x, y, dx, dy, player)) fourCount++;
    }

    board[y][x] = 0; // 원상복구

    if (fourCount >= 2) return 44; // 4-4 금수
    if (threeCount >= 2) return 33; // 3-3 금수

    return 0; // 금수 아님
}

// 좌표 유효성 검사
function isValid(x, y) {
    return x >= 0 && x < BOARD_SIZE && y >= 0 && y < BOARD_SIZE;
}

// 6목(장목) 체크 함수
function checkOverline(x, y, player) {
    const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (let [dx, dy] of directions) {
        let count = 1;
        for (let i = 1; i < 6; i++) {
            if (isValid(x + dx * i, y + dy * i) && board[y + dy * i][x + dx * i] === player) count++;
            else break;
        }
        for (let i = 1; i < 6; i++) {
            if (isValid(x - dx * i, y - dy * i) && board[y - dy * i][x - dx * i] === player) count++;
            else break;
        }
        if (count >= 6) return true;
    }
    return false;
}

// 4 만들기 체크 (4-4 판별용)
// 4가 형성되고, 양쪽 중 하나라도 막히지 않은 곳이 있어서 5목을 만들 가능성이 있어야 '4'로 인정 (죽은 4는 제외)
// 하지만 일반적으로 4-4 금수에서 4는 '5가 될 수 있는 4'를 의미함.
function isFour(x, y, dx, dy, player) {
    // 현재 (x,y)에 돌이 놓여진 상태에서 호출됨
    // 해당 라인 전체를 스캔해서 연속된 돌의 개수 파악

    // 단순화된 로직: 현재 돌을 포함하여 연속된 돌이 4개가 되는지 확인.
    // 더 정확하려면 "5목을 만들 수 있는 여지"가 있는지 확인해야 함.

    let count = 1;
    let emptySpace = 0; // 5목을 만들 수 있는 빈 공간

    // 정방향 탐색
    let i = 1;
    while (isValid(x + dx * i, y + dy * i) && board[y + dy * i][x + dx * i] === player) {
        count++;
        i++;
    }
    // 바로 다음 칸이 비었는지 혹은 범위 밖인지
    if (isValid(x + dx * i, y + dy * i) && board[y + dy * i][x + dx * i] === 0) emptySpace++;

    // 역방향 탐색
    let j = 1;
    while (isValid(x - dx * j, y - dy * j) && board[y - dy * j][x - dx * j] === player) {
        count++;
        j++;
    }
    // 바로 다음 칸이 비었는지
    if (isValid(x - dx * j, y - dy * j) && board[y - dy * j][x - dx * j] === 0) emptySpace++;

    // 4개가 연속되고, 5목으로 확장 가능해야 함 (양쪽이 다 막히면 안됨 - 근데 한쪽만 뚫려도 4임)
    if (count === 4 && emptySpace >= 1) return true;

    // 띄엄띄엄 있는 4 (예: 10111) 처리 -> 복잡도 높음. 교육용 오목이므로 '연속된 4'만 체크하거나
    // 간단히 '4목' 패턴을 체크하는 것이 좋음.
    // 여기서는 '연속된 4'만 4-4 조건으로 함. (건너뛴 4는 난이도 문제로 제외)
    return false;
}

// 열린 3 (Open Three) 체크 함수
// 조건: 3개가 연속(또는 1칸 건너뜀)이고 양쪽이 모두 비어있어서 '열린 4'를 만들 수 있어야 함.
function isOpenThree(x, y, dx, dy, player) {
    // 렌주룰의 3-3 정의는 매우 복잡하지만, 여기서는 "연속된 3돌이면서 양 끝이 비어있는 경우"로 단순화 (교육용)
    // 패턴: 01110 (여기서 가운데 1이 방금 둔 돌이라고 가정하거나..)

    // 1. 현재 돌을 포함하여 연속된 돌 개수 확인
    let count = 1;
    let i = 1;
    while (isValid(x + dx * i, y + dy * i) && board[y + dy * i][x + dx * i] === player) {
        count++;
        i++;
    }
    const openFront = isValid(x + dx * i, y + dy * i) && board[y + dy * i][x + dx * i] === 0;

    let j = 1;
    while (isValid(x - dx * j, y - dy * j) && board[y - dy * j][x - dx * j] === player) {
        count++;
        j++;
    }
    const openBack = isValid(x - dx * j, y - dy * j) && board[y - dy * j][x - dx * j] === 0;

    if (count === 3 && openFront && openBack) {
        // 양쪽이 열린 3 (01110)
        // 여기서 더 나아가 '금수 위치가 아닌지' 확인해야 진짜 열린 3이지만, 거기까진 생략.
        return true;
    }

    // 띄엄 3 (1011 등)은 구현 복잡도상 제외 (학생 교육 수준 고려)
    return false;
}


// === 6. 인공지능 (AI) 로직 ===
// 요구사항: 완전 랜덤 금지, 상대 4목 막기, 높은 점수 위치 착수
function aiMove() {
    if (isGameOver) return;

    let bestScore = -Infinity;
    let bestMoves = []; // 최고 점수가 같은 곳이 여러 개일 경우를 대비해 배열로 저장

    // 모든 빈 칸을 순회하며 점수 계산
    for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
            if (board[y][x] === 0) {
                const score = evaluatePosition(x, y);

                if (score > bestScore) {
                    bestScore = score;
                    bestMoves = [{ x, y }];
                } else if (score === bestScore) {
                    bestMoves.push({ x, y });
                }
            }
        }
    }

    // 최고 점수 위치 중 하나를 랜덤 선택
    if (bestMoves.length > 0) {
        const move = bestMoves[Math.floor(Math.random() * bestMoves.length)];
        placeStone(move.x, move.y, 2);
    }
}

// 위치 평가 함수 (Heuristic Function)
// 이 함수는 해당 위치(x, y)에 AI가 돌을 뒀을 때의 가치를 점수로 반환합니다.
function evaluatePosition(x, y) {
    // 점수 체계
    // AI 승리 (5목 만듦): 100000점
    // 상대 승리 저지 (상대 4목 막음): 50000점
    // AI 4목 생성 (열린 4목): 10000점
    // 상대 3목 저지 (상대 열린 3목 막음): 5000점
    // AI 3목 생성: 1000점
    // 중앙에 가까울수록: + 가산점

    let totalScore = 0;

    // AI 기준 (공격 점수)
    totalScore += getDirScore(x, y, 2);
    // 사람 기준 (방어 점수) - 사람이 이 위치에 두면 얼마나 위협적인지 계산 -> 즉, 내가 막아야 할 중요도
    totalScore += getDirScore(x, y, 1) * 0.9; // 공격을 약간 더 우선시하거나 비슷하게

    // 중앙 가산점 (바둑판 중앙에 가까울수록 유리)
    const center = Math.floor(BOARD_SIZE / 2);
    const dist = Math.abs(x - center) + Math.abs(y - center);
    totalScore += (30 - dist); // 미세한 가산점

    return totalScore;
}

// 특정 위치에서 4방향에 대한 점수 합산
function getDirScore(x, y, player) {
    const directions = [
        [1, 0], [0, 1], [1, 1], [1, -1]
    ];
    let score = 0;

    for (let [dx, dy] of directions) {
        // 해당 방향으로 몇 개가 연속되는지, 양 끝이 막혔는지 확인
        // (가상의 시뮬레이션: 현재 위치에 돌을 뒀다고 가정)

        let count = 1; // 현재 돌
        let blocked = 0; // 막힌 방향 수

        // 정방향 탐색
        for (let i = 1; i < 5; i++) {
            const nx = x + dx * i;
            const ny = y + dy * i;

            if (nx < 0 || nx >= BOARD_SIZE || ny < 0 || ny >= BOARD_SIZE) {
                blocked++; // 벽이면 막힘
                break;
            }
            const stone = board[ny][nx];
            if (stone === player) count++;
            else if (stone !== 0) { // 상대 돌이면 막힘
                blocked++;
                break;
            } else {
                // 빈 칸이면 연속은 끝났지만, 막히진 않음 (열린 상태)
                break;
            }
        }

        // 역방향 탐색
        for (let i = 1; i < 5; i++) {
            const nx = x - dx * i;
            const ny = y - dy * i;

            if (nx < 0 || nx >= BOARD_SIZE || ny < 0 || ny >= BOARD_SIZE) {
                blocked++;
                break;
            }
            const stone = board[ny][nx];
            if (stone === player) count++;
            else if (stone !== 0) { // 상대 돌
                blocked++;
                break;
            } else {
                break;
            }
        }

        // 점수 부여 로직 logic
        if (count >= 5) score += 100000;      // 5목 (승리)
        else if (count === 4) {
            if (blocked === 0) score += 10000; // 열린 4목 (다음 턴 승리 확정)
            else if (blocked === 1) score += 5000; // 닫힌 4목 (상대가 막아야 함)
        }
        else if (count === 3) {
            if (blocked === 0) score += 1000;  // 열린 3목 (좋은 기회)
            else if (blocked === 1) score += 100; // 닫힌 3목
        }
        else if (count === 2) {
            if (blocked === 0) score += 10;
        }
    }
    return score;
}

// 다시 시작 버튼
restartBtn.addEventListener('click', () => {
    if (confirm("게임을 다시 시작하시겠습니까?")) {
        initGame();
    }
});

// 게임 시작
initGame();
