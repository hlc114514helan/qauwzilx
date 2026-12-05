// ============================================================
// 深淵符文 · 角色設定
// 建立完整新存檔 → 跳轉 game.html?autoload=true
// ============================================================
(function () {
    'use strict';


    /* ================= 存檔檢查 ================= */
function hasValidSave() {
    try {
        const raw = localStorage.getItem('abyss_rune_final');
        if (!raw) return false;
        const data = JSON.parse(raw);
        return !!(data && data.setupCompleted === true);
    } catch (e) {
        return false;
    }
}

    /* ================= 防呆：已有存檔 → 直接進遊戲 ================= */
    const forceNew = new URLSearchParams(location.search).get('new') === '1';

    if (!forceNew && hasValidSave()) {
        try { sessionStorage.setItem('abyss_transition', '1'); } catch (e) {}
        window.location.replace('game.html?autoload=true');
        return;
    }

    // ↓ 以下維持原本 setup.js 的邏輯（baseCardPool、getInitialDeck、buildNewSave、UI 綁定…）

    // ========================================================
    // 1. 卡片池（與 script.js 對齊；此頁只需要初始牌組會用到的）
    // ========================================================
    const baseCardPool = [
        { name: '打擊', type: 'atk', dmg: 6, cost: 1, rarity: 'common', desc: '造成6傷害' },
        { name: '防禦', type: 'block', block: 6, cost: 1, rarity: 'common', desc: '獲得6護甲' },
        { name: '集中', type: 'energy', gain: 1, draw: 1, cost: 0, rarity: 'rare', once: true, desc: '+1能量 抽1張' },
        { name: '毒刃', type: 'poison', dmg: 5, poison: 6, cost: 1, rarity: 'rare', desc: '造成5傷害並施加6中毒' }
    ];

    // ========================================================
    // 2. 輔助函式
    // ========================================================
    function copyCardFromPool(pool, name) {
        const c = pool.find(x => x.name === name);
        return JSON.parse(JSON.stringify(c));
    }
    function shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    // ========================================================
    // 3. 依職業生成初始牌組
    // ========================================================
    function getInitialDeck(job) {
        const deck = [];
        for (let i = 0; i < 5; i++) deck.push(copyCardFromPool(baseCardPool, '打擊'));
        for (let i = 0; i < 5; i++) deck.push(copyCardFromPool(baseCardPool, '防禦'));
        if (job === 'mage')     deck.push(copyCardFromPool(baseCardPool, '集中'));
        if (job === 'assassin') deck.push(copyCardFromPool(baseCardPool, '毒刃'));
        return shuffle(deck);
    }

    function getBaseJobStats(job) {
        let baseHp = 100, baseEnergy = 4;
        if (job === 'warrior')       { baseHp = 120; baseEnergy = 4; }
        else if (job === 'mage')     { baseHp = 100; baseEnergy = 5; }
        else if (job === 'assassin') { baseHp = 100; baseEnergy = 4; }
        return { baseHp, baseEnergy };
    }

    // ========================================================
    // 4. 生成初始地圖（與 script.js 的 generateMap 對齊）
    // ========================================================
    function generateMap(floor) {
        const map = [
            { type: '戰鬥', done: false },
            { type: '戰鬥', done: false },
            { type: '精英', done: false },
            { type: '商店', done: false },
            { type: Math.random() < 0.5 ? '休息' : '寶箱', done: false },
            { type: Math.random() < 0.5 ? '休息' : '寶箱', done: false }
        ];
        const eventIndex = Math.floor(Math.random() * 2);
        map[eventIndex] = { type: '事件', done: false };
        if (Math.random() < 0.2 && map[1].type === '戰鬥') {
            map[1] = { type: '事件', done: false };
        }
        if (floor % 5 === 0) {
            const bossIdx = Math.floor(Math.random() * map.length);
            map[bossIdx] = { type: 'Boss', done: false };
        }
        return shuffle(map);
    }

    // ========================================================
    // 5. 建立完整新存檔（欄位與 script.js 的 state 完全對齊）
    // ========================================================
    function buildNewSave(playerName, job) {
    const { baseHp, baseEnergy } = getBaseJobStats(job);
    return {
        setupCompleted: true,   // ⭐ 关键：标记此存档已完成建档
        playerName:  playerName || '勇者',
        hp:          baseHp,
        maxHp:       baseHp,
            energy:      baseEnergy,
            maxEnergy:   baseEnergy,
            block:       0,
            gold:        100,
            floor:       1,
            job:         job,
            strength:    0,
            poison:      0,
            deck:        getInitialDeck(job),
            hand:        [],
            discard:     [],
            enemy:       null,
            map:         generateMap(1),
            relics:      [],
            inBattle:    false,
            usedOnceCards:      [],
            unlockedCardNames:  [],
            ownedCardNames:     [],
            shopDiscount:       1,
            evolutionPoints:    0,
            evolved:            false,
            permanentStrength:  0,
            gameStarted:        true,
            firstTurnBonusEnergy: 0,
            firstTurnOfBattle:    true,
            rangerFirstAttackFree: false,
            vampireHealRatio:     0.4,
            tempStrength:         0,
            extraDrawUsed:        false,
            critBonusMult:        1.5,
            vampireHealBonus:     0,
            drawReduce:           0,
            curseDamage:          0,
            equipmentUnlocked:    false,
            equipment: { weapon: null, armor: null, pants: null, boots: null },
            blackMarketCards: null,
            shopCards:        null
        };
    }

    // ========================================================
    // 6. UI 互動
    // ========================================================
    const nameInput = document.getElementById('playerName');
    const startBtn  = document.getElementById('startBtn');
    const jobCards  = document.querySelectorAll('.job-card');

    let selectedJob = null;
    let leaving     = false;

    jobCards.forEach(card => {
        card.addEventListener('click', () => {
            jobCards.forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            selectedJob = card.dataset.job;
            startBtn.classList.add('ready');
        });
    });

    // 若已有舊存檔，加上提醒（不影響流程）
    if (localStorage.getItem('abyss_rune_final')) {
        const warn = document.createElement('div');
        warn.className = 'save-warning';
        warn.textContent = '⚠️ 檢測到舊存檔，開始冒險將覆蓋舊進度';
        document.querySelector('.setup-actions').prepend(warn);
    }

    // ========================================================
    // 7. 開始冒險
    // ========================================================
    function startAdventure() {
        if (leaving) return;

        if (!selectedJob) {
            startBtn.classList.remove('shake');
            void startBtn.offsetWidth;
            startBtn.classList.add('shake');
            // 名稱輸入框輕輕提示
            nameInput.focus();
            return;
        }
        leaving = true;

        const playerName = (nameInput.value || '').trim() || '勇者';
        const save = buildNewSave(playerName, selectedJob);

        try {
            localStorage.setItem('abyss_rune_final', JSON.stringify(save));
        } catch (e) {
            console.error('存檔失敗', e);
        }

        // 通知 game.html 要做入場淡入
        try { sessionStorage.setItem('abyss_transition', '1'); } catch (e) {}

        // 播一次背景音樂解鎖自動播放
        try {
            const a = new Audio('menu.mp3');
            const muted  = localStorage.getItem('game_muted') === 'true';
            const volume = parseFloat(localStorage.getItem('game_volume') ?? '0.5');
            a.volume = muted ? 0 : volume;
            a.play().catch(() => {});
        } catch (e) {}

        // 淡出後跳轉
        document.body.classList.add('leaving');
        setTimeout(() => {
            window.location.href = 'game.html?autoload=true';
        }, 700);
    }

    startBtn.addEventListener('click', startAdventure);

    // Enter / 空白鍵
    document.addEventListener('keydown', (e) => {
        if (leaving) return;
        if (e.key === 'Enter') {
            if (document.activeElement === nameInput) {
                nameInput.blur();
                if (selectedJob) startAdventure();
            } else if (selectedJob) {
                e.preventDefault();
                startAdventure();
            }
        }
    });

    // ========================================================
    // 8. 背景漂浮粒子（純視覺效果）
    // ========================================================
    (function spawnParticles() {
        const wrap = document.createElement('div');
        wrap.className = 'bg-particles';
        document.querySelector('.setup-bg').appendChild(wrap);

        const count = 40;
        for (let i = 0; i < count; i++) {
            const p = document.createElement('div');
            p.className = 'particle';
            const size = 1 + Math.random() * 3;
            p.style.width  = size + 'px';
            p.style.height = size + 'px';
            p.style.left   = Math.random() * 100 + '%';
            p.style.top    = (100 + Math.random() * 30) + '%';
            p.style.animationDuration = (8 + Math.random() * 12) + 's';
            p.style.animationDelay    = (Math.random() * 12) + 's';
            p.style.opacity = 0.3 + Math.random() * 0.7;
            wrap.appendChild(p);
        }
    })();
})();
