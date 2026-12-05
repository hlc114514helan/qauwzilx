// ==========================================
// 🎯 遊戲初始數值（統一在這裡調整）
// ==========================================
const INITIAL_GOLD  = 100;   // 初始魂石
const INITIAL_FLOOR = 1;     // 初始樓層
// ==========================================
// 音效管理器 (Audio Manager) - 核心實作
// ==========================================
const AudioManager = {
    bgm: null,
    currentTrack: '',
    // 從瀏覽器快取讀取先前的設定，若無則預設不靜音、音量 0.5
    isMuted: localStorage.getItem('game_muted') === 'true',
    volume: localStorage.getItem('game_volume') !== null ? parseFloat(localStorage.getItem('game_volume')) : 0.5,

    // 音訊檔案對照表 (確保路徑與你的實體檔案位置一致)
    tracks: {
        menu: 'menu.mp3',
        battle: 'battle.mp3',
        victory: 'victory.mp3'
    },

    // 初始化狀態
    init() {
        this.updateUI();
        
        // 當玩家第一次點擊畫面的任何地方時，嘗試自動啟動主選單音樂（破解瀏覽器自動播放限制）
        const unlockAutoplay = () => {
            if (!this.bgm) {
                this.playBGM('menu');
            }
            document.removeEventListener('click', unlockAutoplay);
        };
        document.addEventListener('click', unlockAutoplay);
    },

    // 切換背景音樂歌曲
    playBGM(trackKey) {
        const src = this.tracks[trackKey];
        if (!src) return;

        // 如果目前正在播放同一首歌，就不重複觸發
        if (this.currentTrack === trackKey && this.bgm && !this.bgm.paused) {
            return;
        }

        // 停止並清除舊的背景音樂
        this.stopBGM();

        this.currentTrack = trackKey;
        this.bgm = new Audio(src);
        this.bgm.loop = (trackKey !== 'victory'); // 如果不是 victory 就循環播放，是 victory 就不循環
        this.bgm.volume = this.isMuted ? 0 : this.volume;

        // 執行播放
        this.bgm.play().catch(err => {
            console.log("預期行為：等待玩家點擊畫面後即刻啟動音訊。");
        });
    },

    // 停止目前音樂
    stopBGM() {
        if (this.bgm) {
            this.bgm.pause();
            this.bgm = null;
        }
    },

    // 調整音量大小
    setVolume(val) {
        this.volume = parseFloat(val);
        localStorage.setItem('game_volume', this.volume);
        
        if (this.bgm && !this.isMuted) {
            this.bgm.volume = this.volume;
        }
    },

    // 切換開關靜音
    toggleMute() {
        this.isMuted = !this.isMuted;
        localStorage.setItem('game_muted', this.isMuted);
        
        if (this.bgm) {
            this.bgm.volume = this.isMuted ? 0 : this.volume;
        }
        this.updateUI();
    },

    // 同步更新前端按鈕與拉桿的視覺狀態
    updateUI() {
        const muteBtn = document.getElementById('muteBtn');
        const volumeSlider = document.getElementById('volumeSlider');
        
        if (muteBtn) {
            muteBtn.innerText = this.isMuted ? "🔇 音效：關" : "🔊 音效：開";
            muteBtn.style.background = this.isMuted ? "#553333" : "";
        }
        if (volumeSlider) {
            volumeSlider.value = this.isMuted ? 0 : this.volume;
        }
    }
};

// 確保網頁 DOM 載入完畢後立刻初始化音效設定
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => AudioManager.init());
} else {
    AudioManager.init();
}
// ================= 遺物資料庫 =================
const relicPool = [ {name:"尖刺護甲",desc:"被攻擊時反傷20%",rarity:"common",weight:8,effect:(type,dmg)=>{if(type==="hit"&&state.enemy){let thorns=Math.max(1,Math.floor(dmg*0.2));state.enemy.hp-=thorns;log(`🩸 尖刺護甲反傷 ${thorns}`);}}}, {name:"遠古卷軸",desc:"每回合額外抽1張牌",rarity:"common",weight:8,turnStart:()=>draw(1)}, {name:"力量護符",desc:"永久獲得20力量",rarity:"common",weight:8,onGet:()=>{state.strength+=20;log("💪 力量護符 +20 力量");}}, {name:"生命水晶",desc:"最大生命+10",rarity:"common",weight:8,onGet:()=>{state.maxHp+=10;state.hp+=10;log("❤️ 最大生命 +10");}}, {name:"魔力核心",desc:"最大能量 +1",rarity:"rare",weight:3,onGet:()=>{state.maxEnergy++; log("✨ 最大能量 +1");},battleStart:()=>{}}, {name:"鮮血戒指",desc:"攻擊後恢復10生命",rarity:"rare",weight:3,effect:(type)=>{if(type==="attack"){heal(10);}}}, {name:"毒蛇雕像",desc:"每回合開始時對敵人施加30中毒",rarity:"rare",weight:3,turnStart:()=>{if(state.enemy){state.enemy.poison+=30;log("🐍 毒蛇雕像施加30中毒");}}}, {name:"幸運幣",desc:"商店價格降低10%",rarity:"rare",weight:3,onGet:()=>{state.shopDiscount=0.9;log("💰 商店價格 -10%");}}, {name:"龍心",desc:"最大生命+25",rarity:"epic",weight:1,onGet:()=>{state.maxHp+=25;state.hp+=25;log("❤️ 龍心 +25 最大生命");}}, {name:"風暴披風",desc:"每回合開始時獲得20護甲",rarity:"epic",weight:1,turnStart:()=>{state.block+=20;log("🌬️ 風暴披風 +20 護甲");}}, {name:"時間沙漏",desc:"每場戰鬥首回合 +2 能量",rarity:"epic",weight:1,battleStart:()=>{state.firstTurnBonusEnergy = (state.firstTurnBonusEnergy||0)+2;log("⏳ 首回合額外 +2 能量");}}, {name:"巨龍之心",desc:"每回合開始獲得 20 力量（戰鬥內）",rarity:"epic",weight:1,turnStart:()=>{state.tempStrength = (state.tempStrength||0)+20; log("🐉 巨龍之心：本回合力量 +20");}}, {name:"刺客斗篷",desc:"暴擊傷害提升至 2 倍",rarity:"epic",weight:1,onGet:()=>{state.critBonusMult=2; log("🗡️ 刺客斗篷：暴擊傷害變為 2 倍");}}, {name:"法師之眼",desc:"每回合額外抽 1 張牌（限一次）",rarity:"epic",weight:1,turnStart:()=>{state.extraDrawUsed=false; log("👁️ 法師之眼：本回合可額外抽一張牌");}}, {name:"聖騎士徽章",desc:"每回合開始時恢復 30 生命",rarity:"epic",weight:1,turnStart:()=>{heal(30); log("🛡️ 聖騎士徽章：恢復 30 生命");}}, {name:"吸血鬼之牙",desc:"吸血比例 +10%",rarity:"epic",weight:1,onGet:()=>{state.vampireHealBonus=(state.vampireHealBonus||0)+0.1; log("🦇 吸血鬼之牙：吸血比例增加 10%");}} ];

// ========= 稀有度裝備系統 =========
const RARITY = { common:0, rare:1, epic:2, legend:3 ,mystery:4 };
const RARITY_NAME = ["普通","稀有","史詩","傳說","超級罕見"];
const RARITY_COST = [100, 5000, 8000, 10000, 20000];   // ← 加第 5 项
const EQUIP_STATS = {
    weapon: { strength: [60, 150, 300, 500, 800] },  // ← 加第 5 项
    armor:  { maxHp:    [100, 200, 350, 550, 900] },
    pants:  { maxHp:    [50,  100, 180, 300, 500] },
    boots:  { strength: [2, 8, 18, 35, 60] }
};
function getEquipStatsByRarity(slot, rarityIndex){
    let stat = EQUIP_STATS[slot];
    if(!stat) return {};
    let result = {};
    if(stat.strength) result.strength = stat.strength[rarityIndex];
    if(stat.maxHp) result.maxHp = stat.maxHp[rarityIndex];
    return result;
}
function getUpgradeCost(currentRarity){
    if(currentRarity >= 4) return -1;
    if(currentRarity === 3 && !state.mythicUnlocked) return -1;  
    return RARITY_COST[currentRarity+1];
}
function upgradeEquipmentRarity(slot){
    if(!state.equipmentUnlocked){ log("裝備系統未解鎖"); return false; }
    let equip = state.equipment[slot];
    if(!equip){ log(`尚未購買${slot}裝備`); return false; }
    let currentIdx = equip.rarity;
    if(currentIdx >= 4){ log("已達超級罕見品質，無法再升級"); return false; }
    if(currentIdx === 3 && !state.mythicUnlocked){
        log("✨ 需要先完成「神話突破」（100 層 + 5000 石）才能升級至超級罕見");
        return false;
    }
    let cost = getUpgradeCost(currentIdx);
    if(cost === -1){ log("已達最高品質"); return false; }
    if(state.gold < cost){ log(`魂石不足 ${cost}`); return false; }
    state.gold -= cost;
    let oldStats = getEquipStatsByRarity(slot, currentIdx);
    if(oldStats.strength) state.strength -= oldStats.strength;
    if(oldStats.maxHp) { state.maxHp -= oldStats.maxHp; if(state.hp > state.maxHp) state.hp = state.maxHp; }
    equip.rarity++;
    let newStats = getEquipStatsByRarity(slot, equip.rarity);
    if(newStats.strength) state.strength += newStats.strength;
    if(newStats.maxHp) { state.maxHp += newStats.maxHp; state.hp += newStats.maxHp; }
    log(`✨ ${slot==="weapon"?"武器":slot==="armor"?"衣服":slot==="pants"?"褲子":"鞋子"} 升級為 ${RARITY_NAME[equip.rarity]}！`);
    renderEquipmentModal();
    render();
    return true;
}
function purchaseEquipment(slot){
    if(!state.equipmentUnlocked){ log("裝備系統未解鎖"); return; }
    if(state.equipment[slot]){ log(`已經有${slot}裝備，請先卸下`); return; }
    if(state.gold < 1000){ log("魂石不足 1000"); return; }
    state.gold -= 1000;
    state.equipment[slot] = { name: slot==="weapon"?"⚔️武器":slot==="armor"?"🧥衣服":slot==="pants"?"👖褲子":"👟鞋子", rarity: 0 };
    let stats = getEquipStatsByRarity(slot, 0);
    if(stats.strength) state.strength += stats.strength;
    if(stats.maxHp) { state.maxHp += stats.maxHp; state.hp += stats.maxHp; }
    log(`🛡️ 購買並裝備 ${state.equipment[slot].name} (普通)`);
    render();
}
function unequipItem(slot){
    if(!state.equipmentUnlocked) return;
    let equip = state.equipment[slot];
    if(!equip) return;
    let stats = getEquipStatsByRarity(slot, equip.rarity);
    if(stats.strength) state.strength -= stats.strength;
    if(stats.maxHp) { state.maxHp -= stats.maxHp; if(state.hp > state.maxHp) state.hp = state.maxHp; }
    state.equipment[slot] = null;
    log(`🔧 卸下 ${slot} 裝備`);
    render();
}
function unlockEquipment(){
    if(!state.equipmentUnlocked){
        if(state.floor < 5){ log(`需要達到 5 層才能解鎖基礎裝備（目前 ${state.floor} 層）`); return; }
        state.equipmentUnlocked = true;
        log("🔓 基礎裝備系統已解鎖！可購買裝備並用魂石提升稀有度（普通 → 稀有5000 → 史詩8000 → 傳說10000）");
        if(typeof updateEquipStatusUI === 'function') updateEquipStatusUI();
        render();
        if(document.getElementById("equipmentModal")?.style.display === "flex") renderEquipmentModal();
        return;
    }
    if(state.mythicUnlocked){ log("神話突破已完成"); return; }
    if(state.floor < 100){ log(`需要達到 100 層才能進行神話突破（目前 ${state.floor} 層）`); return; }
    if(state.gold < 5000){ log(`魂石不足 5000（目前 ${state.gold}）`); return; }
    state.gold -= 5000;
    state.mythicUnlocked = true;
    log("✨ <b style='color:#ff5bff;'>神話突破達成！</b>裝備可升級至「超級罕見」（20000 石），屬性大幅超越傳說");
    if(typeof updateEquipStatusUI === 'function') updateEquipStatusUI();
    render();
    if(document.getElementById("equipmentModal")?.style.display === "flex") renderEquipmentModal();
}
function openEquipmentModal(){
    if(!state.equipmentUnlocked){
        let container = document.getElementById("equipmentSlots");
        container.innerHTML = `
            <div style="text-align:center; padding:20px;">
                <p style="font-size:20px;">🔒 基礎裝備系統尚未解鎖</p>
                <p>達到 <b>第 5 層</b> 後自動解鎖，並贈送新手武器</p>
                <p class="small" style="color:#aaa;">目前 ${state.floor} 層</p>
                <button class="btn" onclick="closeEquipmentModal()">知道了</button>
            </div>`;
        document.getElementById("equipmentModal").style.display = "flex";
        return;
    }
    renderEquipmentModal();
    document.getElementById("equipmentModal").style.display = "flex";
}
function closeEquipmentModal(){ document.getElementById("equipmentModal").style.display = "none"; }
function renderEquipmentModal(){
    let container = document.getElementById("equipmentSlots");
    if(!container) return;
    let slots = ["weapon","armor","pants","boots"];
    let html = "";
    for(let slot of slots){
        let equip = state.equipment[slot];
        let has = !!equip;
        let rarityIdx = has ? equip.rarity : 0;
        let stats = has ? getEquipStatsByRarity(slot, rarityIdx) : {};
        let statsText = "";
        if(stats.strength) statsText += `力量 +${stats.strength} `;
        if(stats.maxHp) statsText += `最大生命 +${stats.maxHp} `;
        let rarityName = has ? RARITY_NAME[rarityIdx] : "未購買";
        let nextCost = has ? getUpgradeCost(rarityIdx) : -1;
        let canUpgrade = has && (nextCost !== -1) && (state.gold >= nextCost);
let upgradeBtn = "";
if(has){
    if(nextCost !== -1){
        upgradeBtn = `<button class="btn upgrade-btn" onclick="upgradeEquipmentRarity('${slot}'); renderEquipmentModal();" ${!canUpgrade ? "disabled" : ""}>⬆️ 升級至${RARITY_NAME[rarityIdx+1]} (${nextCost}石)</button>`;
    } else if(rarityIdx === 4){
        upgradeBtn = `<button class="btn" disabled>🌟 神話裝備（頂級）</button>`;
    } else {
        // rarityIdx === 3 && !state.mythicUnlocked
        upgradeBtn = `<button class="btn" disabled title="需要神話突破">🔒 神話突破後解鎖</button>`;
    }
}
        let buyOrUnequip = "";
        if(has){
            buyOrUnequip = `<button class="btn" onclick="unequipItem('${slot}'); closeEquipmentModal();">卸下</button>`;
        } else {
            buyOrUnequip = `<button class="btn" onclick="purchaseEquipment('${slot}'); closeEquipmentModal();">購買 (1000石)</button>`;
        }
        let name = has ? `${equip.name} (${rarityName})` : (slot==="weapon"?"⚔️武器":slot==="armor"?"🧥衣服":slot==="pants"?"👖褲子":"👟鞋子");
        let rarityColor = has ? (
    rarityIdx===0 ? "#9ca3af" :
    rarityIdx===1 ? "#3b82f6" :
    rarityIdx===2 ? "#c026d3" :
    rarityIdx===3 ? "#facc15" :
    "#ff5bff"
) : "#aaa";
        html += `<div class="slot-item"><div class="slot-name" style="color:${rarityColor};">${name}</div><div class="slot-stats">${statsText || "無屬性"}</div><div class="slot-rarity">${has?`稀有度：${rarityName}`:"未購買"}</div><div style="display:flex; gap:8px; margin-top:8px;">${buyOrUnequip} ${upgradeBtn}</div></div>`;
    }
    container.innerHTML = html;
}
function updateEquipStatusUI(){
    const statusEl = document.getElementById("equipStatus");
    const btnEl    = document.getElementById("unlockEquipmentBtn");

    if(statusEl){
        if(!state.equipmentUnlocked){
            statusEl.textContent = "🔒 基礎裝備：到達第 5 層自動解鎖";
        } else if(!state.mythicUnlocked){
            statusEl.textContent = "⚔️ 裝備已解鎖 · 神話突破需 100 層 + 5000 石";
        } else {
            statusEl.textContent = "✨ 神話突破已達成 · 可升級至超級罕見";
        }
    }

    if(btnEl){
        if(!state.equipmentUnlocked && state.floor >= 5){
            btnEl.style.display = "";
            btnEl.textContent = "🔓 解鎖基礎裝備 (免費)";
            btnEl.onclick = unlockEquipment;
        } else if(state.equipmentUnlocked && !state.mythicUnlocked
                  && state.floor >= 100 && state.gold >= 5000){
            btnEl.style.display = "";
            btnEl.textContent = "✨ 神話突破 (5000石)";
            btnEl.onclick = unlockEquipment;
        } else {
            btnEl.style.display = "none";
        }
    }
}

// ================= 遊戲核心狀態 =================
let state = {
playerName: "勇者",
hp:80,maxHp:80,energy:3,maxEnergy:3,block:0,gold:INITIAL_GOLD,floor:INITIAL_FLOOR,job:"warrior",strength:0,poison:0,
deck:[],hand:[],discard:[],enemy:null,map:[],relics:[],inBattle:false,usedOnceCards:[],unlockedCardNames:[],
ownedCardNames:[],
shopDiscount:1,evolutionPoints:0,evolved:false,permanentStrength:0,gameStarted:false,
firstTurnBonusEnergy:0,firstTurnOfBattle:true,rangerFirstAttackFree:false,
vampireHealRatio:0.4,tempStrength:0,extraDrawUsed:false,critBonusMult:1.5,vampireHealBonus:0,
drawReduce:0,curseDamage:0,    equipmentUnlocked: false,
    mythicUnlocked: false,
    equipment: { weapon: null, armor: null, pants: null, boots: null },
blackMarketCards: null,
shopCards: null,
};

// 🆕 更新玩家名字
function updatePlayerName(newName) {
    state.playerName = newName.trim() || "勇者";
    saveGame();
}

// 辅助函数
function shuffle(arr){ let a=[...arr]; for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
function log(text){ let div=document.createElement("div");div.innerHTML=text;document.getElementById("log").prepend(div);while(document.getElementById("log").children.length>80) document.getElementById("log").removeChild(document.getElementById("log").lastChild); }
function heal(v) {
    const before = state.hp;
    state.hp = Math.min(state.maxHp, state.hp + v);
    const healed = state.hp - before;
    if (healed > 0 && state.inBattle) {
        const hpBar = document.getElementById('playerHpFill');
        if (hpBar) showFloatingNumber(hpBar, healed, 'heal');
    }
}
function getBaseJobStats(){ let baseHp=100, baseEnergy=4; if(state.job==="warrior"){ baseHp=120; baseEnergy=4; } else if(state.job==="mage"){ baseHp=100; baseEnergy=5; } else if(state.job==="assassin"){ baseHp=100; baseEnergy=4; } else if(state.job==="paladin"){ baseHp=150; baseEnergy=4; } else if(state.job==="ranger"){ baseHp=120; baseEnergy=4; } else if(state.job==="vampire"){ baseHp=130; baseEnergy=5; } return {baseHp, baseEnergy}; }
function applyEvolution(){ let {baseHp, baseEnergy}=getBaseJobStats(); if(state.evolved){ switch(state.job){ case "warrior": baseHp=350; baseEnergy=7; break; case "mage": baseHp=250; baseEnergy=8; break; case "assassin": baseHp=300; baseEnergy=4; break; case "paladin": baseHp=400; baseEnergy=4; break; case "ranger": baseHp=350; baseEnergy=4; break; case "vampire": baseHp=350; baseEnergy=5; break; } } return {baseHp,baseEnergy}; }
function setJob(job,keepProgress=false){ if(!keepProgress && state.gameStarted && !(job==="paladin"||job==="ranger"||job==="vampire")){ log("❌ 遊戲已開始，無法更換基礎職業！"); return; } state.job=job; if(!keepProgress){ state.evolved=false; state.evolutionPoints=0; state.permanentStrength=0; state.strength=0; state.relics=[]; state.unlockedCardNames=[]; state.shopDiscount=1; let {baseHp,baseEnergy}=getBaseJobStats(); state.maxHp=baseHp; state.maxEnergy=baseEnergy; state.hp=state.maxHp; state.energy=state.maxEnergy; state.block=0; state.poison=0; state.deck=getInitialDeck(); state.hand=[]; state.discard=[]; state.drawReduce=0; state.curseDamage=0;state.equipmentUnlocked = false;
state.mythicUnlocked = false; 
 state.equipment={ weapon: null, armor: null, pants: null, boots: null }; state.blackMarketCards=null; state.shopCards=null;state.gold  = INITIAL_GOLD;state.floor = INITIAL_FLOOR; }else{ let {baseHp,baseEnergy}=getBaseJobStats(); state.maxHp=Math.max(state.maxHp,baseHp); state.maxEnergy=Math.max(state.maxEnergy,baseEnergy); state.hp=Math.min(state.hp,state.maxHp); state.energy=Math.min(state.energy,state.maxEnergy); let newCards=[]; if(job==="paladin") newCards=hiddenCardPool.paladin; else if(job==="ranger") newCards=hiddenCardPool.ranger; else if(job==="vampire") newCards=hiddenCardPool.vampire; for(let card of newCards) if(!state.deck.some(c=>c.name===card.name)) state.deck.push(copyCard(card)); state.rangerFirstAttackFree=false; } generateMap(); render(); log(`🎭 切換職業：${job}${keepProgress?"（保留進度）":""}`); }
function generateMap(){ let map = [ {type:"戰鬥",done:false},{type:"戰鬥",done:false},{type:"精英",done:false},{type:"商店",done:false}, {type:Math.random()<0.5?"休息":"寶箱",done:false},{type:Math.random()<0.5?"休息":"寶箱",done:false} ]; let eventIndex = Math.floor(Math.random() * 2); map[eventIndex] = {type:"事件", done:false}; if(Math.random() < 0.2 && map[1].type === "戰鬥") map[1] = {type:"事件", done:false}; if(state.floor % 5 === 0){ let bossIdx = Math.floor(Math.random() * map.length); map[bossIdx] = {type:"Boss", done:false}; } state.map = shuffle(map); state.blackMarketCards = null; state.shopCards = null; }
function spawnEnemy(rank){
    // 🎵 【音效觸發】切換至戰鬥音樂
    if (typeof AudioManager !== 'undefined') AudioManager.playBGM('battle');

    state.inBattle = true;
    let hp = 40 + state.floor * 8, atk = 6 + state.floor;
    if(rank === "elite"){ hp *= 1.8; atk *= 1.5; }
    if(rank === "boss"){ hp *= 3; atk *= 2.2; }

    let name = (rank === "boss") ? "終焉魔王" : (rank === "elite" ? "深淵精英" : "深淵怪物");
    let bossType = null;
    let invisible = false;

    if(rank === "boss"){
        let cycle = Math.floor(state.floor / 10) % 3;
        if(cycle === 0){
            name = "🌳 腐化樹精";
            bossType = "treant";
        } else if(cycle === 1){
            name = "🗡️ 暗影刺客";
            bossType = "assassin";
            invisible = true;
        } else {
            name = "⏳ 時間領主";
            bossType = "timelord";
        }
    }

    state.enemy = {
        name: name,
        rank: rank,
        hp: Math.floor(hp),
        maxHp: Math.floor(hp),
        atk: Math.floor(atk),
        poison: 0,
        vulnerable: 0,
        rage: false,
        bossType: bossType,
        invisible: invisible,
        turnCounter: 0
    };
    state.summonedMinion = null;

    // ⭐ 战斗计数器重置（模块2）
    state.combatTurnCount = 0;
    state.choiceTriggeredThisBattle = 0;
    state.pendingChoice = false;
    state.nextAttackDouble = false;
    state.freeFirstAttack = false;

    state.hand = [];
    state.discard = [];
    state.deck = shuffle(state.deck);
    state.usedOnceCards = [];
    state.firstTurnOfBattle = true;
    state.firstTurnBonusEnergy = 0;
    state.energy = state.maxEnergy;

    for(let r of state.relics) if(r.battleStart) r.battleStart();
    if(state.firstTurnBonusEnergy > 0){
        state.energy += state.firstTurnBonusEnergy;
        log(`⏳ 首回合額外 +${state.firstTurnBonusEnergy} 能量`);
    }
    if(state.evolved && state.job === "mage"){
        state.block += 30;
        log("🔮 法師進化：獲得30護盾");
    }
    log(`⚔️ 遭遇 ${state.enemy.name}`);
    if (state.floor === 1 && !localStorage.getItem('abyss_tutorial_shown')) {
    localStorage.setItem('abyss_tutorial_shown', '1');
    setTimeout(() => {
        log(`<b style="color:#facc15;">💡 新手提示</b>`);
        log(`🃏 <b>點擊手牌</b>施放技能（注意能量 ⚡）`);
        log(`🛡️ 敵人攻擊前出現 <b>QTE</b>——按對按鈕可閃避/格擋`);
        log(`🎁 擊敗敵人後選一張卡強化牌組`);
        log(`⚔️ 到第 5 層自動解鎖裝備系統`);
    }, 800);
}
    startTurn();
}
function draw(n){ for(let i=0;i<n;i++){ if(state.deck.length===0){ if(state.discard.length===0) break; state.deck=shuffle(state.discard); state.discard=[]; log("🔄 洗牌"); } if(state.deck.length) state.hand.push(state.deck.shift()); } if(!state.extraDrawUsed && state.relics.some(r=>r.name==="法師之眼")){ state.extraDrawUsed=true; if(state.deck.length===0){ if(state.discard.length===0) return; state.deck=shuffle(state.discard); state.discard=[]; } if(state.deck.length){ state.hand.push(state.deck.shift()); log("👁️ 法師之眼：額外抽一張牌"); } } }
function startTurn(){
    if(!state.enemy) return;
    if(state.firstTurnOfBattle){ state.firstTurnOfBattle=false; }
    else { state.energy=state.maxEnergy; }
    state.block=0;
    state.tempStrength=0;
    state.extraDrawUsed=false;
    if(state.job==="paladin"){ state.block+=20; log("🛡️ 聖騎士被動：獲得20護甲"); }
    let drawCount = state.job==="mage" ? 6 : 5;
    if(state.drawReduce) drawCount = Math.max(1, drawCount - state.drawReduce);
    draw(drawCount);
    if(state.curseDamage){
        state.hp -= state.curseDamage;
        log(`💔 詛咒造成 ${state.curseDamage} 傷害`);
        if(state.hp<=0){ die(); return; }
    }
    for(let r of state.relics) if(r.turnStart) r.turnStart();
    if(state.poison>0){
        state.hp-=state.poison;
        log(`☠️ 中毒造成 ${state.poison}`);
        state.poison--;
        if(state.hp<=0){ die(); return; }
    }

    // ⭐ 每回合计数 + 触发抉择（模块2）
    state.combatTurnCount = (state.combatTurnCount || 0) + 1;
    if (state.combatTurnCount >= 2 && !state.pendingChoice) {
        tryTriggerCombatChoice();
    }

    render();
    const handEl = document.getElementById('hand');
if (handEl) {
    handEl.classList.remove('turn-pulse');
    void handEl.offsetWidth;
    handEl.classList.add('turn-pulse');
    setTimeout(() => handEl.classList.remove('turn-pulse'), 500);
}
}
function dealDamage(dmg) {
    let isCrit = false;
    if (state.job === "assassin" && Math.random() < 0.2) {
        dmg = Math.floor(dmg * state.critBonusMult);
        isCrit = true;
    }
    if (state.enemy.vulnerable > 0) {
        dmg = Math.floor(dmg * 1.5);
        state.enemy.vulnerable--;
        log(`💥 易傷觸發！傷害 x1.5，剩餘 ${state.enemy.vulnerable} 層`);
    }
    state.enemy.hp -= dmg;
    log(`⚔️ 造成 ${dmg} 傷害${isCrit ? " 暴擊" : ""}`);
    for (let r of state.relics) if (r.effect) r.effect("attack");

    const enemyDiv = document.getElementById("enemyBox");
    if (enemyDiv) {
        enemyDiv.classList.add("damage");
        showFloatingNumber(enemyDiv, dmg, isCrit ? 'crit' : 'damage');
        setTimeout(() => enemyDiv.classList.remove("damage"), 180);
    }
    if (isCrit) flashScreen('rgba(255, 200, 0, 0.35)', 220);
}
function playCard(i){ if(!state.enemy) return; let card=state.hand[i]; if(!card) return; let energyCost=card.cost; if(state.job==="ranger" && card.type==="atk" && !state.rangerFirstAttackFree){ energyCost=0; state.rangerFirstAttackFree=true; log("🏹 遊俠被動：首次攻擊不消耗能量"); }     // ⭐ 战术调整：本回合首次攻击免费（模块2）
    if (state.freeFirstAttack && (card.type === 'atk' || card.type === 'multi')) {
        energyCost = 0;
        state.freeFirstAttack = false;
        log('🧠 战术调整：本次攻击不消耗能量');
    }
if(state.energy<energyCost){ log("⚡ 能量不足"); return; } if(card.once && state.usedOnceCards.includes(card.name)){ log("❌ 此卡本回合已使用"); return; } state.energy-=energyCost; state.hand.splice(i,1); if(card.once) state.usedOnceCards.push(card.name); switch(card.type){
    case "atk":
    let atkDmg=card.dmg+state.strength+state.tempStrength;
    // ⭐ 铁壁绝境：下一击翻倍（模块2）
    if (state.nextAttackDouble) {
        atkDmg *= 2;
        state.nextAttackDouble = false;
        log('🛡️ 铁壁绝境：伤害翻倍！');
    }
    dealDamage(atkDmg); if(card.vulnerable) state.enemy.vulnerable+=card.vulnerable; break; case "block": state.block+=card.block; log(`🛡️ 獲得 ${card.block} 護甲`); break; case "poison": let poisonDmg=card.dmg+state.strength+state.tempStrength; dealDamage(poisonDmg); state.enemy.poison+=card.poison; log(`☠️ 敵人中毒 ${card.poison}`); break; case "multi": let multiBase=card.dmg+state.strength+state.tempStrength; for(let x=0;x<card.hits;x++) dealDamage(multiBase); break; case "energy": state.energy+=card.gain; draw(card.draw); log(`⚡ +${card.gain} 能量`); break; case "vul": state.enemy.vulnerable+=card.vulnerable; log(`💥 敵人易傷 ${card.vulnerable}`); break; case "buff": state.strength+=card.strength; log(`💪 力量 +${card.strength}`); break; case "poisonburst": let dmg=(state.enemy.poison||0)*3; state.enemy.hp-=dmg; state.enemy.poison=0; log(`💣 毒爆造成 ${dmg} 傷害，中毒清除`); break; case "percentdmg": let percentDmg=Math.floor(state.enemy.maxHp*card.percent); state.enemy.hp-=percentDmg; log(`🌑 深淵降臨造成 ${percentDmg} 傷害`); break;case "fullheal":
    state.hp=state.maxHp;
    log(`❤️ 生命已回滿`);
    if(card.drawFull){
        let targetHandSize=10;
        while(state.hand.length<targetHandSize && (state.deck.length>0||state.discard.length>0)) draw(1);
        log(`🃏 抽滿手牌`);
    }
    break;
     case "lifesteal": dealDamage(card.dmg+state.strength+state.tempStrength); heal(card.heal); log(`🩸 恢復 ${card.heal} HP`); break; case "heal": heal(card.heal); log(`❤️ 恢復 ${card.heal} HP`); break; case "atkblock": let abDmg=card.dmg+state.strength+state.tempStrength; dealDamage(abDmg); state.block+=card.block; log(`🛡️ 獲得 ${card.block} 護甲`); break; case "debuff": if(card.effect) card.effect(); break; } if(state.job==="vampire" && (card.type==="atk"||card.type==="multi") && card.type!=="lifesteal"){ let totalDamage=0; if(card.type==="atk") totalDamage=card.dmg+state.strength+state.tempStrength; if(card.type==="multi") totalDamage=(card.dmg+state.strength+state.tempStrength)*card.hits; let healAmount=Math.floor(totalDamage*(state.vampireHealRatio+(state.vampireHealBonus||0))); heal(healAmount); log(`🩸 吸血鬼被動：吸血 ${healAmount}`); } state.discard.push(card); if(state.enemy && state.enemy.hp<=0){ victory(); return; } render(); }
function endTurn(){ if(!state.enemy) return; while(state.hand.length) state.discard.push(state.hand.pop()); state.tempStrength=0; if(state.job==="ranger") state.rangerFirstAttackFree=false; enemyTurn(); }
// 輔助函式：取得範圍內的隨機整數 [min, max]
function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ----------------------------------------------------
// 1. 連續閃躲 QTE 主邏輯 (4~7次 / 7~9次 / 10~15次)
// ----------------------------------------------------
function triggerComboDodgeQTE(enemy, baseDamage, onComplete) {
    // 根據敵人階級決定連擊次數
    let hitCount = 0;
    if (enemy.rank === "boss") {
        hitCount = getRandomInt(10, 15);
    } else if (enemy.rank === "elite") {
        hitCount = getRandomInt(7, 9);
    } else {
        hitCount = getRandomInt(4, 7); // 一般小怪
    }

    log(`⚠️ ${enemy.name || "敵人"} 發動了 ${hitCount} 連擊！準備閃躲！`);

    let successCount = 0;
    let currentHit = 0;

    // 進行單次閃躲
    function nextHit() {
        if (currentHit >= hitCount) {
            finishDodge();
            return;
        }

        currentHit++;

        // 呼叫你的 QTE 介面顯示 (傳入當前第幾擊、總擊數)
        showDodgeButton(currentHit, hitCount, (isSuccess) => {
            if (isSuccess) {
                successCount++;
                log(`💨 第 ${currentHit}/${hitCount} 擊：閃過！`);
            } else {
                log(`💥 第 ${currentHit}/${hitCount} 擊：沒閃過！`);
            }

            // 連擊間隔時間 (例如 670ms)
            setTimeout(nextHit, 670);
        });
    }

    // 閃躲結束結算傷害
    function finishDodge() {
        let failCount = hitCount - successCount;
        let finalDamage = Math.floor((baseDamage / hitCount) * failCount);

        let resultMsg = "";
        if (failCount === 0) {
            resultMsg = `✨ 完美閃避！成功連續閃過 ${hitCount} 次攻擊，完全無傷！`;
        } else {
            resultMsg = `💨 閃過 ${successCount}/${hitCount} 次，受到 ${finalDamage} 傷害`;
        }

        onComplete(finalDamage, resultMsg);
    }

    nextHit();
}

// ----------------------------------------------------
// 2. 敵人回合主要邏輯 (整合 0.5 機率閃躲與格擋)
// ----------------------------------------------------
function enemyTurn() {
    if (!state.enemy) return;

    // 中毒結算
    if (state.enemy.poison > 0) {
        state.enemy.hp -= state.enemy.poison;
        log(`☠️ 敵人中毒 ${state.enemy.poison}`);
        state.enemy.poison--;
        if (state.enemy.hp <= 0) { victory(); return; }
    }

    // Boss 狂暴 logic
    if (state.enemy.rank === "boss" && state.enemy.hp < state.enemy.maxHp * 0.5 && !state.enemy.rage) {
        state.enemy.rage = true;
        state.enemy.atk += 8;
        log("🔥 Boss 狂暴化！");
    }

    // 算基本傷害
    let dmg = state.enemy.atk;
    if (state.enemy.nextTurnAtkMod) {
        dmg = Math.floor(dmg * state.enemy.nextTurnAtkMod);
        delete state.enemy.nextTurnAtkMod;
        log("🌀 陷阱效果：敵人攻擊力減半");
    }

    if (state.enemy.vulnerable > 0) state.enemy.vulnerable--;

    // 🛡️ 護甲優先扣除
    dmg = Math.max(0, dmg - state.block);

    // 🎲 判定是否觸發閃躲（50% 機率）
    let canDodge = Math.random() < 0.5;

    if (canDodge) {
        // 50% 進入連擊閃躲 QTE
        triggerComboDodgeQTE(state.enemy, dmg, (finalDamage, message) => {
            applyDamageAndNextTurn(finalDamage, message);
        });
    } else {
        // 50% 走原本的格擋 QTE
        triggerParryQTE(dmg, (finalDamage, message) => {
            applyDamageAndNextTurn(finalDamage, message);
        });
    }
}

// ----------------------------------------------------
// 3. 扣血與回合推進 (收尾輔助函式)
// ----------------------------------------------------
function applyDamageAndNextTurn(finalDamage, message) {
    state.hp -= finalDamage;
    log(`👾 ${message}`);
    for (let r of state.relics) if (r.effect) r.effect("hit", finalDamage);
    if (finalDamage > 0) {
        const hpBar = document.getElementById('playerHpFill');
        if (hpBar) showFloatingNumber(hpBar, finalDamage, 'damage');
    }
    if (state.hp <= 0) { die(); return; }
    startTurn();
}
function victory() {
    if (typeof AudioManager !== 'undefined') AudioManager.playBGM('victory');

    state.inBattle = false; // ✅ 先設定非戰鬥狀態
    
    let rewardGold = 25 + state.floor * 5;
    if (state.enemy.rank === "elite") rewardGold *= 2;
    if (state.enemy.rank === "boss") rewardGold *= 4;
    state.gold += rewardGold;
    
    log(`<b style="color:#facc15; font-size:1.1rem;">✨ ⚔️ 【 戰 鬥 勝 利 】 ⚔️ ✨</b>`);
    log(`🏆 順利擊敗強敵，獲得 ${rewardGold} 魂石！`);
    
    if (state.enemy.rank === "boss" && state.floor >= 30) {
        state.evolutionPoints++;
        log(`🌟 獲得進化點數！可用於職業進化（目前 ${state.evolutionPoints} 點）`);
    }
    
    state.enemy = null;
state.floor++;

// 🎁 第 5 层首次到达：自动解锁装备 + 赠送新手武器
if(state.floor === 5 && !state.equipmentUnlocked){
    state.equipmentUnlocked = true;
    if(!state.equipment.weapon){
        state.equipment.weapon = { name: "⚔️武器", rarity: 0 };
        let s = getEquipStatsByRarity("weapon", 0);
        if(s.strength) state.strength += s.strength;
    }
    log("<b style='color:#facc15;'>🎁 深淵試煉獎勵：解鎖裝備系統！</b>");
    log("⚔️ 已獲得新手武器「普通品質」— <b>力量 +60</b>");
    log("💡 點擊左側「裝備管理」查看；到「商店」購買其他部件，用魂石提升稀有度");
    if(typeof updateEquipStatusUI === 'function') updateEquipStatusUI();
}
    generateMap(); // ✅ 生成新地圖
    render(); // ✅ 先渲染一次，顯示地圖
    
    // ✅ 顯示 VICTORY 特效
    const victoryEffect = document.createElement("div");
    victoryEffect.innerText = "VICTORY";
    victoryEffect.style.position = "fixed";
    victoryEffect.style.top = "45%";
    victoryEffect.style.left = "50%";
    victoryEffect.style.transform = "translate(-50%, -50%) scale(0.3)";
    victoryEffect.style.color = "#facc15";
    victoryEffect.style.fontSize = "5.5rem";
    victoryEffect.style.fontWeight = "900";
    victoryEffect.style.letterSpacing = "10px";
    victoryEffect.style.textShadow = "0 0 25px rgba(250, 204, 21, 0.7), 0 0 50px rgba(0, 0, 0, 0.9)";
    victoryEffect.style.zIndex = "99999";
    victoryEffect.style.opacity = "0";
    victoryEffect.style.pointerEvents = "none";
    victoryEffect.style.transition = "all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)";
    document.body.appendChild(victoryEffect);
    
    setTimeout(() => {
        victoryEffect.style.opacity = "1";
        victoryEffect.style.transform = "translate(-50%, -50%) scale(1)";
    }, 30);
    
    setTimeout(() => {
        victoryEffect.style.opacity = "0";
        victoryEffect.style.transform = "translate(-50%, -50%) scale(1.2)";
        setTimeout(() => { victoryEffect.remove(); }, 400);
        // ✅ 顯示選卡獎勵（此時地圖已經 ready）
        showCardReward();
    }, 1500);
}
function showCardReward() {
    let modal = document.getElementById("rewardModal");
    let area = document.getElementById("rewardCards");
    area.innerHTML = "";
    let rewards = [];
    let pool = getNormalCards();
    for (let i = 0; i < 3; i++) rewards.push(copyCard(pool[Math.floor(Math.random() * pool.length)]));
    
    rewards.forEach(card => {
        let div = document.createElement("div");
        div.className = `card ${card.rarity}`;
        div.setAttribute("title", getCardTooltip(card));
        div.innerHTML = cardHtml(card);
        div.onclick = () => {
            // ✅ 1. 將卡片加入牌組
            state.deck.push(copyCard(card));
            if (!state.ownedCardNames.includes(card.name)) {
                state.ownedCardNames.push(card.name);
            }
            log(`🎴 獲得卡牌：${card.name}`);
            
            // ✅ 2. 關閉獎勵視窗
            modal.style.display = "none";
            
            // ✅ 3. 切換回主選單音樂
            if (typeof AudioManager !== 'undefined') AudioManager.playBGM('menu');
            
            // ✅ 4. 確保遊戲狀態正確（非戰鬥、地圖已生成）
            state.inBattle = false;
            
            // ✅ 5. 重新渲染（但不要重新生成地圖，避免覆蓋進度）
            render();
        };
        area.appendChild(div);
    });
    
    modal.style.display = "flex";
}
function die(){
    log("💀 你死亡了");
    state.floor=1;
    state.gold=300;
    state.gameStarted=false;
    setJob(state.job);
    state.blackMarketCards=null;
    state.shopCards=null;

    // 🎵 【音效觸發】死亡結算回起點時，也切換回主選單音樂
    if (typeof AudioManager !== 'undefined') AudioManager.playBGM('menu');
}
// ================= 商店機制 =================
function generateShopCards(){
    let allAvailable = [...getNormalCards(), ...getUnlockedCardObjects()];
    if(allAvailable.length === 0) return [];
    let shuffled = shuffle([...allAvailable]);
    let selected = [];
    for(let i=0; i<shuffled.length && selected.length<3; i++){
        let card = shuffled[i];
        if(!selected.some(c=>c.name===card.name)) selected.push(copyCard(card));
    }
    return selected;
}
function openShop(){
    if(!state.shopCards) state.shopCards = generateShopCards();
    let modal = document.getElementById("shopModal");
    modal.style.display = "flex";
    renderShopUI();
}
function renderShopUI(){
    document.getElementById("shopGold").innerText = state.gold;
    let area = document.getElementById("shopCards");
    area.innerHTML = "";
    if(!state.shopCards || state.shopCards.length===0){
        area.innerHTML = "<div class='small'>暫無可購買卡牌</div>";
        return;
    }
    state.shopCards.forEach((card, idx)=>{
        let div = document.createElement("div");
        div.className = `card ${card.rarity}`;
        div.setAttribute("title", getCardTooltip(card));
        let basePrice;
        if(
    state.ownedCardNames.includes(card.name) ||
    state.unlockedCardNames.includes(card.name)
){
            let originalCard = drawOnlyCardPool.find(c=>c.name===card.name);
            basePrice = originalCard ? originalCard.price : 60;
        } else {
            basePrice = 30 + card.cost * 10;
        }
        let finalPrice = Math.floor(basePrice * (state.shopDiscount||1));
        if(finalPrice < 1) finalPrice = 1;
        div.innerHTML = cardHtml(card) + `<div style="margin-top:10px"><button class="btn">購買 ${finalPrice} 石</button></div>`;
        div.onclick = (e)=>{
            e.stopPropagation();
            if(state.gold < finalPrice){ log("💰 魂石不足"); return; }
            state.gold -= finalPrice;
            if(state.unlockedCardNames.includes(card.name)){
                log(`✨ 購買解鎖卡：${card.name}，已加入牌組（可再次購買）`);
            } else {
                log(`🛒 購買一般卡：${card.name}`);
            }
            state.deck.push(card);
            state.shopCards = generateShopCards();
            renderShopUI();
            render();
        };
        area.appendChild(div);
    });
}
function refreshShop(){
    if(state.gold < 50){ log("💰 魂石不足 50，無法刷新商店"); return; }
    state.gold -= 50;
    state.shopCards = generateShopCards();
    renderShopUI();
    render();
    log("🔄 商店已刷新");
}
function closeShop(){ document.getElementById("shopModal").style.display = "none"; }
function healShop(){
    if(state.gold < 25){ log("💰 魂石不足"); return; }
    state.gold -= 25;
    heal(30);
    log("❤️ 回復30HP");
    renderShopUI();
    render();
}
function removeCardShop(){
    if(state.gold < 35){ log("💰 魂石不足"); return; }
    if(state.deck.length <= 5){ log("❌ 牌太少"); return; }
    state.gold -= 35;
    openDeckRemove();
}
function openDeckRemove(){
    let modal=document.getElementById("deckModal");
    modal.style.display="flex";
    let area=document.getElementById("deckView");
    area.innerHTML="";
    state.deck.forEach((card,idx)=>{
        let div=document.createElement("div");
        div.className=`card ${card.rarity}`;
        div.setAttribute("title",getCardTooltip(card));
        div.innerHTML=cardHtml(card);
        div.onclick=()=>{
            log(`🗑️ 移除 ${card.name}`);
            state.deck.splice(idx,1);
            closeDeckView();
            renderShopUI();
            render();
        };
        area.appendChild(div);
    });
}
function openDeckView(){
    let modal=document.getElementById("deckModal");
    modal.style.display="flex";
    let area=document.getElementById("deckView");
    area.innerHTML="";
    state.deck.forEach(card=>{
        let div=document.createElement("div");
        div.className=`card ${card.rarity}`;
        div.setAttribute("title",getCardTooltip(card));
        div.innerHTML=cardHtml(card);
        area.appendChild(div);
    });
}
function closeDeckView(){ document.getElementById("deckModal").style.display="none"; }
// ================= 奸商（購買後刷新） =================
function generateBlackMarketCards(){
    let allAvailable = [...getNormalCards(), ...getUnlockedCardObjects()];
    if(allAvailable.length === 0) return [];
    let shuffled = shuffle([...allAvailable]);
    let selected = [];
    for(let i=0; i<shuffled.length && selected.length<3; i++){
        let card = shuffled[i];
        if(!selected.some(c=>c.name===card.name)) selected.push(copyCard(card));
    }
    return selected;
}
function renderBlackMarketUI(){
    let modal = document.getElementById("blackMarketModal");
    if(modal.style.display !== "flex") return;
    document.getElementById("blackGold").innerText = state.gold;
    let area = document.getElementById("blackCards");
    area.innerHTML = "";
    if(!state.blackMarketCards || state.blackMarketCards.length===0){
        area.innerHTML = "<div class='small'>暫無可購買卡牌</div>";
        return;
    }
    state.blackMarketCards.forEach((card, idx)=>{
        let div = document.createElement("div");
        div.className = `card ${card.rarity}`;
        div.setAttribute("title", getCardTooltip(card));
        let basePrice;
        if(state.unlockedCardNames.includes(card.name)){
            let originalCard = drawOnlyCardPool.find(c=>c.name===card.name);
            basePrice = originalCard ? originalCard.price : 60;
        } else {
            basePrice = 30 + card.cost * 10;
        }
        let finalPrice = Math.floor(basePrice * 3 * (state.shopDiscount||1));
        if(finalPrice < 1) finalPrice = 1;
        div.innerHTML = cardHtml(card) + `<div style="margin-top:10px"><button class="btn">奸商價 ${finalPrice} 石（原價 ${Math.floor(basePrice)}）</button></div>`;
        div.onclick = (e)=>{
            e.stopPropagation();
            if(state.gold < finalPrice){ log("💰 魂石不足"); return; }
            state.gold -= finalPrice;
            if(state.unlockedCardNames.includes(card.name)){
                log(`💰 奸商：購買解鎖卡 ${card.name}，已加入牌組（可再次購買）`);
            } else {
                log(`💰 奸商：購買一般卡 ${card.name}，三倍價格`);
            }
            state.deck.push(card);
            state.blackMarketCards = generateBlackMarketCards();
            renderBlackMarketUI();
            render();
        };
        area.appendChild(div);
    });
}
function openBlackMarket(){
    if(!state.blackMarketCards) state.blackMarketCards = generateBlackMarketCards();
    let modal = document.getElementById("blackMarketModal");
    modal.style.display = "flex";
    renderBlackMarketUI();
}
function closeBlackMarket(){ document.getElementById("blackMarketModal").style.display = "none"; }
// 抽卡系统
function isCardUnlocked(cardName){

    return state.unlockedCardNames.includes(cardName)
        || state.ownedCardNames.includes(cardName);

}
function getUndrawnCards(){

    return drawOnlyCardPool.filter(card=>

        !state.unlockedCardNames.includes(card.name)
        && !state.ownedCardNames.includes(card.name)

    );

}function drawRandomNewCard(){ let available=getUndrawnCards(); if(available.length===0) return null; let idx=Math.floor(Math.random()*available.length); return copyCard(available[idx]); }
function drawSingle(){ if(state.inBattle){ log("戰鬥中無法抽卡"); return; } if(state.gold<100){ log("魂石不足（需要 100）"); return; } let newCard=drawRandomNewCard(); if(!newCard){ log("✨ 你已經解鎖了所有抽卡池的卡牌！無需再抽"); return; } state.gold-=100; if(!state.unlockedCardNames.includes(newCard.name)) state.unlockedCardNames.push(newCard.name); log(`✨ 抽卡獲得全新卡牌：${newCard.name}（${rarityText(newCard.rarity)}），已解鎖購買資格，將出現在商店中，價格 ${newCard.price} 石（可重複購買）`); let resultArea=document.getElementById("drawResultArea"); resultArea.innerHTML=""; let cardDiv=document.createElement("div"); cardDiv.className=`result-card ${newCard.rarity}`; cardDiv.setAttribute("title",getCardTooltip(newCard)); cardDiv.innerHTML=`<div class="energy">${newCard.cost}</div><div style="font-weight:bold; margin-top:8px;">${newCard.name}</div><div class="small">${rarityText(newCard.rarity)}</div><div class="small" style="margin-top:6px;">${newCard.desc}</div><div class="small" style="margin-top:8px;">🛒 商店價格: ${newCard.price}</div>`; resultArea.appendChild(cardDiv); cardDiv.style.animation="cardPop 0.3s cubic-bezier(0.2,0.9,0.4,1.1) forwards"; document.getElementById("drawGold").innerText=state.gold; render(); }
function drawTen(){ if(state.inBattle){ log("戰鬥中無法抽卡"); return; } if(state.gold<980){ log("魂石不足（需要 980）"); return; } let newCards=[]; for(let i=0;i<10;i++){ let card=drawRandomNewCard(); if(!card) break; newCards.push(card); if(!state.unlockedCardNames.includes(card.name)) state.unlockedCardNames.push(card.name); } if(newCards.length===0){ log("✨ 你已經解鎖了所有抽卡池的卡牌！無需再抽"); return; } state.gold-=980; log(`🌟 十連抽！獲得 ${newCards.length} 張全新卡牌：${newCards.map(c=>c.name).join(", ")}，已解鎖購買資格，將出現在商店中（可重複購買）`); let resultArea=document.getElementById("drawResultArea"); resultArea.innerHTML=""; newCards.forEach((card,idx)=>{ let cardDiv=document.createElement("div"); cardDiv.className=`result-card ${card.rarity}`; cardDiv.setAttribute("title",getCardTooltip(card)); cardDiv.innerHTML=`<div class="energy">${card.cost}</div><div style="font-weight:bold; margin-top:8px;">${card.name}</div><div class="small">${rarityText(card.rarity)}</div><div class="small" style="margin-top:6px;">${card.desc}</div><div class="small" style="margin-top:8px;">🛒 商店價格: ${card.price}</div>`; cardDiv.style.animation=`cardPop 0.25s ease-out ${idx*0.05}s forwards`; cardDiv.style.opacity="0"; resultArea.appendChild(cardDiv); }); document.getElementById("drawGold").innerText=state.gold; render(); }
function openDrawModal(){ if(state.inBattle){ log("戰鬥中無法抽卡"); return; } document.getElementById("drawGold").innerText=state.gold; document.getElementById("drawResultArea").innerHTML=""; document.getElementById("drawModal").style.display="flex"; }
function closeDrawModal(){ document.getElementById("drawModal").style.display="none"; }
function openCollectionModal(){ let container=document.getElementById("collectionGrid"); container.innerHTML=""; for(let card of drawOnlyCardPool){ let isUnlocked =
    state.unlockedCardNames.includes(card.name) ||
    state.ownedCardNames.includes(card.name);let div=document.createElement("div"); div.className=`collection-card ${isUnlocked?"":"locked"} ${card.rarity}`; div.innerHTML=`<div class="energy">${card.cost}</div><div class="collection-name">${card.name}</div><div class="collection-rarity">${rarityText(card.rarity)}</div><div class="collection-desc">${isUnlocked?card.desc:"尚未解鎖，請抽卡"}</div>`; container.appendChild(div); } document.getElementById("collectionModal").style.display="flex"; }
function closeCollectionModal(){ document.getElementById("collectionModal").style.display="none"; }
// ═══════════════════════════════════════════════════════════════════
// 🎡 華麗幸運轉盤 — 完美重製版
// ═══════════════════════════════════════════════════════════════════
let wheelCanvas, wheelCtx;
let wheelSegments = [];
let isSpinning = false;
let spinAnimationId = null;
let spinStartTime = 0, spinDuration = 2000;
let spinStartAngle = 0, spinTargetAngle = 0, spinCurrentAngle = 0;
let wheelGlowPhase = 0;
let wheelIdleRAF = null;
let wheelSparkles = [];
let wheelAudioCtx = null;
let wheelAudioDisabled = false;

const WHEEL_COLORS = [
    ['#ff5b7f', '#7a0e2e'],  // 紅寶石
    ['#ffd34d', '#8a520e'],  // 琥珀
    ['#5bffb0', '#0e6b3e'],  // 翡翠
    ['#4dd2ff', '#0e3e7a'],  // 藍寶石
    ['#c46aff', '#4a0e7a'],  // 紫水晶
    ['#ff6ae0', '#7a0e5a'],  // 洋紅
    ['#ff9f4d', '#7a3a0e'],  // 橙色
    ['#b8ff4d', '#3a6b0e']   // 黃綠
];

const WHEEL_RARITY_COLORS = {
    common:  { name:'普通',    glow:'rgba(180,180,180,0.55)', nameColor:'#e8e8e8', bg1:'rgba(60,60,60,0.95)',  bg2:'rgba(20,20,20,0.98)' },
    rare:    { name:'稀有',    glow:'rgba(80,160,255,0.8)',   nameColor:'#a8d0ff', bg1:'rgba(30,60,110,0.95)', bg2:'rgba(10,25,50,0.98)' },
    epic:    { name:'史詩',    glow:'rgba(200,80,255,0.85)',  nameColor:'#e0b8ff', bg1:'rgba(60,20,100,0.95)', bg2:'rgba(30,10,50,0.98)' },
    legend:  { name:'傳說',    glow:'rgba(255,150,40,0.9)',   nameColor:'#ffd870', bg1:'rgba(80,40,10,0.95)',  bg2:'rgba(40,18,5,0.98)' },
    mystery: { name:'超級罕見', glow:'rgba(255,255,255,0.95)', nameColor:'#ffffff', bg1:'rgba(80,20,120,0.95)', bg2:'rgba(20,10,40,0.98)' }
};

// ─── CSS 注入 ───
function injectWheelStyles() {
    if (document.getElementById('wheel-fancy-styles')) return;
    const s = document.createElement('style');
    s.id = 'wheel-fancy-styles';
    s.textContent = `
        .wheel-container { position: relative; }
        .wheel-spinning-shake { animation: wheelShakeCont 0.45s ease-out; }
        @keyframes wheelShakeCont {
            0%, 100% { transform: translate(0, 0) rotate(0deg); }
            15% { transform: translate(-2px, 1px) rotate(-0.4deg); }
            30% { transform: translate(2px, -1px) rotate(0.4deg); }
            45% { transform: translate(-1px, 2px) rotate(-0.2deg); }
            60% { transform: translate(1px, -1px) rotate(0.2deg); }
            80% { transform: translate(-1px, 1px) rotate(-0.15deg); }
        }
        .wheel-particle {
            position: absolute;
            left: 50%; top: 50%;
            width: 8px; height: 8px;
            margin: -4px 0 0 -4px;
            border-radius: 50%;
            background: radial-gradient(circle, #fffef0 0%, #ffcc22 45%, transparent 75%);
            box-shadow: 0 0 10px #ffdd66, 0 0 20px rgba(255,200,80,0.6);
            pointer-events: none;
            opacity: 0;
            animation: wheelParticleFly 1.4s cubic-bezier(0.15, 0.6, 0.3, 1) var(--delay, 0s) forwards;
            z-index: 10;
        }
        .wheel-particle-gold {
            background: radial-gradient(circle, #fffbe0 0%, #ffd700 50%, transparent 80%);
            box-shadow: 0 0 14px #ffe066, 0 0 28px rgba(255,180,40,0.75);
            width: 10px; height: 10px;
            margin: -5px 0 0 -5px;
        }
        @keyframes wheelParticleFly {
            0% { transform: translate(0, 0) scale(0); opacity: 1; }
            15% { opacity: 1; }
            100% { transform: translate(var(--tx, 0), var(--ty, 0)) scale(0.2) rotate(var(--rot, 0deg)); opacity: 0; }
        }
        .wheel-explode-ring {
            position: absolute;
            left: 50%; top: 50%;
            width: 80px; height: 80px;
            margin: -40px 0 0 -40px;
            border-radius: 50%;
            border: 4px solid rgba(255, 220, 100, 0.95);
            pointer-events: none;
            box-shadow: 0 0 40px rgba(255, 200, 60, 0.8), inset 0 0 20px rgba(255, 220, 100, 0.6);
            animation: wheelExplodeRing 1.1s ease-out forwards;
            z-index: 8;
        }
        @keyframes wheelExplodeRing {
            0% { transform: scale(0.2); opacity: 1; }
            60% { opacity: 0.8; }
            100% { transform: scale(7); opacity: 0; }
        }
        .wheel-win-card {
            position: relative;
            margin: 20px auto 0;
            padding: 16px 26px;
            max-width: 320px;
            border-radius: 16px;
            background: linear-gradient(180deg, var(--win-bg1, rgba(72,46,18,0.95)), var(--win-bg2, rgba(20,10,4,0.98)));
            border: 1.5px solid rgba(255, 215, 100, 0.7);
            box-shadow: 0 0 45px var(--win-glow, rgba(255,200,60,0.6)),
                        inset 0 0 25px rgba(255, 200, 60, 0.15);
            text-align: center;
            opacity: 0;
            transform: scale(0.4);
            animation: wheelWinPop 0.65s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        @keyframes wheelWinPop { to { opacity: 1; transform: scale(1); } }
        .wheel-win-card .win-glow {
            position: absolute;
            inset: -24px;
            border-radius: 30px;
            background: radial-gradient(circle, var(--win-glow, rgba(255,200,60,0.4)), transparent 65%);
            z-index: -1;
            pointer-events: none;
            animation: wheelWinGlowPulse 2s ease-in-out infinite;
        }
        @keyframes wheelWinGlowPulse {
            0%, 100% { opacity: 0.5; transform: scale(1); }
            50% { opacity: 0.95; transform: scale(1.15); }
        }
        .wheel-win-card .win-rarity {
            font-size: 12px;
            letter-spacing: 4px;
            color: #facc15;
            text-transform: uppercase;
            margin-bottom: 6px;
            font-weight: 600;
        }
        .wheel-win-card .win-name {
            font-family: 'Cinzel', serif;
            font-size: 26px;
            font-weight: 700;
            color: var(--win-name-color, #fff8d0);
            text-shadow: 0 0 22px var(--win-glow, rgba(255,200,60,0.9));
            margin-bottom: 8px;
            letter-spacing: 1px;
        }
        .wheel-win-card .win-desc {
            font-size: 14px;
            color: #e0d8c8;
            line-height: 1.55;
        }
    `;
    document.head.appendChild(s);
}

// ─── 音效 ───
function getWheelAudioCtx() {
    if (wheelAudioCtx) return wheelAudioCtx;
    if (wheelAudioDisabled) return null;
    try {
        wheelAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { wheelAudioDisabled = true; return null; }
    return wheelAudioCtx;
}

function wheelTickSound(vol) {
    const ac = getWheelAudioCtx();
    if (!ac) return;
    try {
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1400 + Math.random() * 400, now);
        gain.gain.setValueAtTime(Math.max(0.004, Math.min(0.05, vol)), now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
        osc.connect(gain); gain.connect(ac.destination);
        osc.start(now); osc.stop(now + 0.07);
    } catch (e) {}
}

function wheelChime() {
    const ac = getWheelAudioCtx();
    if (!ac) return;
    try {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((freq, i) => {
            const now = ac.currentTime + i * 0.09;
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.1, now + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
            osc.connect(gain); gain.connect(ac.destination);
            osc.start(now); osc.stop(now + 0.6);
        });
    } catch (e) {}
}

// ─── 初始化 ───
function initWheelCanvas() {
    if (wheelCanvas) return;
    wheelCanvas = document.getElementById('wheelCanvas');
    if (!wheelCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    wheelCanvas.width = 500 * dpr;
    wheelCanvas.height = 500 * dpr;
    wheelCanvas.style.width = '500px';
    wheelCanvas.style.height = '500px';
    wheelCtx = wheelCanvas.getContext('2d');
    wheelCtx.scale(dpr, dpr);
}

function makeWheelSparkles() {
    wheelSparkles = [];
    for (let i = 0; i < 24; i++) {
        wheelSparkles.push({
            angle: Math.random() * Math.PI * 2,
            radius: 0.32 + Math.random() * 0.6,
            size: 0.9 + Math.random() * 2.2,
            speed: 0.15 + Math.random() * 0.45,
            phase: Math.random() * Math.PI * 2,
            color: ['#ffffff', '#ffe680', '#ffd24d', '#a0e8ff', '#ffb3ff'][Math.floor(Math.random() * 5)]
        });
    }
}

// ─── 繪製 ───
function drawWheel(angleRad) {
    if (!wheelCtx) return;
    const W = 500, H = 500, cx = W / 2, cy = H / 2;
    const radius = W / 2 - 24;
    const segCount = wheelSegments.length;

    wheelCtx.clearRect(0, 0, W, H);

    // 外圍金色光環
    const glow = 0.35 + 0.25 * Math.sin(wheelGlowPhase * Math.PI * 2);
    wheelCtx.save();
    wheelCtx.shadowColor = `rgba(255, 200, 70, ${glow})`;
    wheelCtx.shadowBlur = 30;
    wheelCtx.beginPath();
    wheelCtx.arc(cx, cy, radius + 10, 0, Math.PI * 2);
    wheelCtx.fillStyle = 'rgba(255, 180, 40, 0.08)';
    wheelCtx.fill();
    wheelCtx.restore();

    // 外緣脈動光點
    for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2 + angleRad * 0.15;
        const px = cx + Math.cos(a) * (radius + 14);
        const py = cy + Math.sin(a) * (radius + 14);
        const tw = 0.5 + 0.5 * Math.sin(wheelGlowPhase * Math.PI * 6 + i * 0.4);
        wheelCtx.fillStyle = `rgba(255, 220, 120, ${0.35 + tw * 0.65})`;
        wheelCtx.beginPath();
        wheelCtx.arc(px, py, 1.4 + tw * 1.2, 0, Math.PI * 2);
        wheelCtx.fill();
    }

    if (segCount === 0) return;
    const angleStep = Math.PI * 2 / segCount;

    // 扇區
    for (let i = 0; i < segCount; i++) {
        const start = i * angleStep + angleRad;
        const end = (i + 1) * angleStep + angleRad;
        const col = WHEEL_COLORS[i % WHEEL_COLORS.length];

        const g = wheelCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        g.addColorStop(0, col[0]);
        g.addColorStop(0.65, col[0]);
        g.addColorStop(1, col[1]);

        wheelCtx.beginPath();
        wheelCtx.moveTo(cx, cy);
        wheelCtx.arc(cx, cy, radius, start, end);
        wheelCtx.closePath();
        wheelCtx.fillStyle = g;
        wheelCtx.fill();

        // 內高光
        wheelCtx.save();
        wheelCtx.beginPath();
        wheelCtx.moveTo(cx, cy);
        wheelCtx.arc(cx, cy, radius, start, end);
        wheelCtx.closePath();
        wheelCtx.clip();
        const hi = wheelCtx.createRadialGradient(cx, cy - radius * 0.45, 0, cx, cy - radius * 0.45, radius * 0.9);
        hi.addColorStop(0, 'rgba(255,255,255,0.32)');
        hi.addColorStop(1, 'rgba(255,255,255,0)');
        wheelCtx.fillStyle = hi;
        wheelCtx.fillRect(0, 0, W, H);
        wheelCtx.restore();

        // 分隔線
        wheelCtx.beginPath();
        wheelCtx.moveTo(cx, cy);
        wheelCtx.lineTo(cx + Math.cos(start) * radius, cy + Math.sin(start) * radius);
        wheelCtx.strokeStyle = 'rgba(20, 10, 0, 0.55)';
        wheelCtx.lineWidth = 2.5;
        wheelCtx.stroke();

        // 文字
        wheelCtx.save();
        wheelCtx.translate(cx, cy);
        wheelCtx.rotate(start + angleStep / 2);
        wheelCtx.textAlign = 'center';
        wheelCtx.textBaseline = 'middle';
        const fontSize = segCount > 6 ? 17 : 20;
        wheelCtx.font = `bold ${fontSize}px 'Segoe UI', 'Noto Sans TC', 'Microsoft JhengHei', sans-serif`;
        let name = wheelSegments[i].name;
        if (name.length > 6) name = name.slice(0, 5) + '…';
        wheelCtx.shadowColor = 'rgba(0,0,0,0.95)';
        wheelCtx.shadowBlur = 8;
        wheelCtx.fillStyle = '#ffffff';
        wheelCtx.fillText(name, radius * 0.65, 0);
        wheelCtx.restore();
    }

    // 中央金盤
    wheelCtx.save();
    wheelCtx.beginPath();
    wheelCtx.arc(cx, cy, radius * 0.4, 0, Math.PI * 2);
    const midG = wheelCtx.createRadialGradient(cx, cy, 0, cx, cy, radius * 0.4);
    midG.addColorStop(0, 'rgba(255, 245, 200, 0.35)');
    midG.addColorStop(0.7, 'rgba(80, 45, 10, 0.75)');
    midG.addColorStop(1, 'rgba(20, 10, 0, 0.9)');
    wheelCtx.fillStyle = midG;
    wheelCtx.fill();
    wheelCtx.lineWidth = 3.5;
    wheelCtx.strokeStyle = 'rgba(255, 220, 120, 0.9)';
    wheelCtx.shadowColor = 'rgba(255, 200, 80, 1)';
    wheelCtx.shadowBlur = 18;
    wheelCtx.stroke();
    wheelCtx.restore();

    // 中心星徽
    wheelCtx.beginPath();
    wheelCtx.arc(cx, cy, 28, 0, Math.PI * 2);
    const cG = wheelCtx.createRadialGradient(cx - 8, cy - 8, 3, cx, cy, 28);
    cG.addColorStop(0, '#fffce0');
    cG.addColorStop(0.45, '#ffd75e');
    cG.addColorStop(1, '#8a5c10');
    wheelCtx.fillStyle = cG;
    wheelCtx.fill();
    wheelCtx.lineWidth = 2;
    wheelCtx.strokeStyle = '#fff6b0';
    wheelCtx.stroke();

    wheelCtx.font = 'bold 26px serif';
    wheelCtx.textAlign = 'center';
    wheelCtx.textBaseline = 'middle';
    wheelCtx.fillStyle = '#3a2000';
    wheelCtx.fillText('★', cx, cy + 2);

    // 旋轉殘影
    if (isSpinning) {
        for (let k = 0; k < 3; k++) {
            const ta = angleRad - (k + 1) * 0.12;
            wheelCtx.beginPath();
            wheelCtx.arc(cx, cy, radius - 4, ta, ta + 0.08);
            wheelCtx.strokeStyle = `rgba(255, 240, 180, ${0.5 - k * 0.14})`;
            wheelCtx.lineWidth = 12;
            wheelCtx.lineCap = 'round';
            wheelCtx.stroke();
        }
    }

    // 漂浮粒子
    const nowSec = performance.now() * 0.001;
    for (const s of wheelSparkles) {
        const ang = s.angle + nowSec * s.speed * 0.5;
        const px = cx + Math.cos(ang) * (radius * s.radius);
        const py = cy + Math.sin(ang) * (radius * s.radius);
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(nowSec * 1.8 + s.phase));
        wheelCtx.save();
        wheelCtx.globalAlpha = tw;
        wheelCtx.fillStyle = s.color;
        wheelCtx.shadowColor = s.color;
        wheelCtx.shadowBlur = 10;
        wheelCtx.beginPath();
        wheelCtx.arc(px, py, s.size * tw, 0, Math.PI * 2);
        wheelCtx.fill();
        wheelCtx.restore();
    }

    // 外環
    wheelCtx.save();
    wheelCtx.beginPath();
    wheelCtx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
    wheelCtx.strokeStyle = 'rgba(255, 215, 110, 0.55)';
    wheelCtx.lineWidth = 2;
    wheelCtx.shadowColor = 'rgba(255, 200, 80, 0.9)';
    wheelCtx.shadowBlur = 16;
    wheelCtx.stroke();
    wheelCtx.restore();
}

// ─── 空閒動畫 ───
function startWheelIdle() {
    if (wheelIdleRAF) return;
    let lastDraw = 0;
    const tick = (now) => {
        if (!wheelCtx) { wheelIdleRAF = null; return; }
        const modal = document.getElementById('wheelModal');
        if (!modal || modal.style.display !== 'flex') { wheelIdleRAF = null; return; }
        if (!isSpinning && now - lastDraw > 60) {
            lastDraw = now;
            wheelGlowPhase = (now % 3500) / 3500;
            drawWheel(spinCurrentAngle);
        }
        wheelIdleRAF = requestAnimationFrame(tick);
    };
    wheelIdleRAF = requestAnimationFrame(tick);
}

// ─── 特效 ───
function spawnWheelBurst() {
    const container = document.querySelector('#wheelModal .wheel-container');
    if (!container) return;
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    for (let i = 0; i < 24; i++) {
        const p = document.createElement('div');
        p.className = 'wheel-particle';
        const a = (i / 24) * Math.PI * 2 + Math.random() * 0.3;
        const d = 140 + Math.random() * 100;
        p.style.setProperty('--tx', (Math.cos(a) * d).toFixed(1) + 'px');
        p.style.setProperty('--ty', (Math.sin(a) * d).toFixed(1) + 'px');
        p.style.setProperty('--rot', (Math.random() * 720 - 360).toFixed(0) + 'deg');
        p.style.setProperty('--delay', (Math.random() * 0.12).toFixed(2) + 's');
        container.appendChild(p);
        setTimeout(() => p.remove(), 1600);
    }
}

function spawnWheelExplosion() {
    const container = document.querySelector('#wheelModal .wheel-container');
    if (!container) return;
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    const ring = document.createElement('div');
    ring.className = 'wheel-explode-ring';
    container.appendChild(ring);
    setTimeout(() => ring.remove(), 1400);
    for (let i = 0; i < 40; i++) {
        const p = document.createElement('div');
        p.className = 'wheel-particle wheel-particle-gold';
        const a = (i / 40) * Math.PI * 2 + Math.random() * 0.15;
        const d = 180 + Math.random() * 140;
        p.style.setProperty('--tx', (Math.cos(a) * d).toFixed(1) + 'px');
        p.style.setProperty('--ty', (Math.sin(a) * d).toFixed(1) + 'px');
        p.style.setProperty('--rot', (Math.random() * 720).toFixed(0) + 'deg');
        p.style.setProperty('--delay', (Math.random() * 0.08).toFixed(2) + 's');
        container.appendChild(p);
        setTimeout(() => p.remove(), 1800);
    }
}

// ─── 卡池 ───
function initWheelSegments() {
    let pool = [...getNormalCards(), ...getUnlockedCardObjects()];
    if (pool.length === 0) return [];
    let segments = [];
    let shuffled = shuffle([...pool]);
    for (let i = 0; i < 8 && i < shuffled.length; i++) segments.push(shuffled[i]);
    while (segments.length < 8) segments.push(segments[0]);
    return shuffle(segments);
}

// ─── 開啟 ───
function openWheelModal() {
    if (state.inBattle) { log("⚔️ 戰鬥中無法使用轉盤！"); return; }
    if (state.gold < 60) { log("💰 魂石不足 60"); return; }
    injectWheelStyles();
    initWheelCanvas();
    wheelSegments = initWheelSegments();
    makeWheelSparkles();
    spinCurrentAngle = 0;
    wheelGlowPhase = 0;
    drawWheel(0);
    document.getElementById("wheelResultText").innerHTML = "";
    document.getElementById("wheelModal").style.display = "flex";
    const spinBtn = document.getElementById("wheelSpinBtn");
    if (spinBtn) {
        spinBtn.disabled = false;
        spinBtn.onclick = startWheel;
    }
    startWheelIdle();
}

function closeWheelModal() {
    document.getElementById("wheelModal").style.display = "none";
    if (isSpinning) {
        if (spinAnimationId) cancelAnimationFrame(spinAnimationId);
        isSpinning = false;
        spinAnimationId = null;
    }
    if (wheelIdleRAF) {
        cancelAnimationFrame(wheelIdleRAF);
        wheelIdleRAF = null;
    }
}

// ─── 開轉！ ───
function startWheel() {
    if (isSpinning) return;
    if (state.gold < 60) { log("💰 魂石不足 60"); closeWheelModal(); return; }
    state.gold -= 60;
    render();

    initWheelCanvas();
    makeWheelSparkles();
    drawWheel(spinCurrentAngle);

    const container = document.querySelector('#wheelModal .wheel-container');
    if (container) {
        container.classList.remove('wheel-spinning-shake');
        void container.offsetWidth;
        container.classList.add('wheel-spinning-shake');
    }

    const spinBtn = document.getElementById('wheelSpinBtn');
    if (spinBtn) spinBtn.disabled = true;
    document.getElementById('wheelResultText').innerHTML = '';

    const rounds = 6 + Math.random() * 6;
    spinStartAngle = spinCurrentAngle;
    spinTargetAngle = spinStartAngle + Math.PI * 2 * rounds + Math.random() * Math.PI * 2;
    spinStartTime = performance.now();
    spinDuration = 3600 + rounds * 200;
    isSpinning = true;

    spawnWheelBurst();

    let lastTickAt = 0;
    function animate(now) {
        const t = Math.min(1, (now - spinStartTime) / spinDuration);
        const ease = 1 - Math.pow(1 - t, 3.2);
        const prevAngle = spinCurrentAngle;
        spinCurrentAngle = spinStartAngle + (spinTargetAngle - spinStartAngle) * ease;
        const delta = Math.abs(spinCurrentAngle - prevAngle);

        if (now - lastTickAt > 60 + delta * 400) {
            lastTickAt = now;
            wheelTickSound(Math.min(0.05, delta * 0.4 + 0.005));
        }

        wheelGlowPhase = (now % 800) / 800;
        drawWheel(spinCurrentAngle);

        if (t < 1) {
            spinAnimationId = requestAnimationFrame(animate);
        } else {
            isSpinning = false;
            spinAnimationId = null;
            finishWheelSpin();
        }
    }
    spinAnimationId = requestAnimationFrame(animate);
}

function finishWheelSpin() {
    const finalAngle = spinCurrentAngle % (Math.PI * 2);
    const pointerAngle = (Math.PI * 1.5) % (Math.PI * 2);
    let diff = pointerAngle - finalAngle;
    if (diff < 0) diff += Math.PI * 2;
    const segCount = wheelSegments.length;
    const angleStep = Math.PI * 2 / segCount;
    const segIndex = Math.floor(diff / angleStep) % segCount;

    const wonCard = wheelSegments[segIndex];
    state.deck.push(copyCard(wonCard));
    log(`🎡 轉盤獲得：${wonCard.name}（${rarityText(wonCard.rarity)}），已加入牌組`);

    spawnWheelExplosion();
    wheelChime();

    const rColor = WHEEL_RARITY_COLORS[wonCard.rarity] || WHEEL_RARITY_COLORS.common;
    const result = document.getElementById('wheelResultText');
    result.innerHTML = `
        <div class="wheel-win-card" style="
            --win-glow: ${rColor.glow};
            --win-name-color: ${rColor.nameColor};
            --win-bg1: ${rColor.bg1};
            --win-bg2: ${rColor.bg2};
        ">
            <div class="win-glow"></div>
            <div class="win-rarity">${rColor.name}</div>
            <div class="win-name">${wonCard.name}</div>
            <div class="win-desc">${wonCard.desc}</div>
        </div>
    `;

    const spinBtn = document.getElementById('wheelSpinBtn');
    if (spinBtn) spinBtn.disabled = false;

    const container = document.querySelector('#wheelModal .wheel-container');
    if (container) container.classList.remove('wheel-spinning-shake');

    render();
}
function evolveJob(){ if(state.evolved){ log("已經進化過了！"); return; } if(state.evolutionPoints<=0){ log("沒有進化點數，擊敗30層後的Boss可獲得"); return; } state.evolved=true; state.evolutionPoints--; if(state.job==="assassin"){ state.permanentStrength=20; state.strength+=20; log("🗡️ 刺客進化：永久力量 +20"); } let {baseHp,baseEnergy}=applyEvolution(); state.maxHp=Math.max(state.maxHp,baseHp); state.maxEnergy=Math.max(state.maxEnergy,baseEnergy); state.hp=state.maxHp; state.energy=state.maxEnergy; log(`🌟 職業進化！獲得強化效果！`); render(); }
function unlockHiddenJob(jobType){ if(state.floor<50){ log("❌ 需要達到50層才能解鎖隱藏職業"); return; } if(state.evolutionPoints<5){ log("❌ 需要5個進化點數"); return; } state.evolutionPoints-=5; setJob(jobType,true); state.evolved=true; let {baseHp,baseEnergy}=applyEvolution(); state.maxHp=Math.max(state.maxHp,baseHp); state.maxEnergy=Math.max(state.maxEnergy,baseEnergy); state.hp=state.maxHp; state.energy=state.maxEnergy; log(`🌟 解鎖隱藏職業：${jobType}`); render(); }
// ==========================================
// 📦 寶箱開箱超精緻動畫系統（逐件揭示獎勵）
// ==========================================
const ChestAnimation = {
    _built: false,
    _opened: false,
    _canClose: false,
    _cfg: null,

    build() {
        if (this._built) return;
        this._built = true;

        const style = document.createElement('style');
        style.id = 'chest-anim-style';
        style.textContent = `
.chest-overlay{
  position: fixed; inset: 0; z-index: 200000;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  gap: 4px; overflow: hidden;
  background: radial-gradient(circle at 50% 42%, rgba(58,32,12,.97) 0%, rgba(14,7,3,.985) 52%, #000 100%);
  opacity: 0; visibility: hidden;
  transition: opacity .45s ease, visibility .45s;
  user-select: none; cursor: pointer;
}
.chest-overlay.show{ opacity: 1; visibility: visible; }

.chest-stage{
  position: relative;
  width: min(88vw, 460px); height: min(88vw, 460px);
  display: flex; align-items: center; justify-content: center;
}

.chest-rays{
  position: absolute; left: 50%; top: 50%;
  width: 760px; height: 760px;
  margin-left: -380px; margin-top: -380px;
  background: repeating-conic-gradient(from 0deg at 50% 50%,
      rgba(255,228,145,.55) 0deg 3.5deg,
      transparent 3.5deg 17deg);
  -webkit-mask-image: radial-gradient(circle at 50% 50%, #000 0%, #000 18%, transparent 66%);
  mask-image: radial-gradient(circle at 50% 50%, #000 0%, #000 18%, transparent 66%);
  opacity: 0; pointer-events: none; z-index: 1;
}
.chest-rays.go{ animation: chestRaysGrow 1.7s cubic-bezier(.2,.7,.4,1) forwards; }
@keyframes chestRaysGrow{
  0%   { opacity: 0; transform: scale(.25) rotate(0deg); }
  18%  { opacity: 1; }
  65%  { opacity: .85; transform: scale(1.05) rotate(230deg); }
  100% { opacity: 0; transform: scale(1.3) rotate(360deg); }
}

.chest-burst{
  position: absolute; left: 50%; top: 50%;
  width: 480px; height: 480px;
  margin-left: -240px; margin-top: -240px;
  border-radius: 50%; opacity: 0; pointer-events: none; z-index: 2;
  background: radial-gradient(circle at 50% 50%,
      rgba(255,255,240,1) 0%,
      rgba(255,232,150,.95) 11%,
      rgba(255,178,48,.6) 28%,
      rgba(255,110,10,.2) 52%,
      transparent 70%);
}
.chest-burst.go{ animation: chestBurstFlash 1.15s ease-out forwards; }
@keyframes chestBurstFlash{
  0%   { opacity: 0; transform: scale(.15); }
  16%  { opacity: 1; transform: scale(1.02); }
  50%  { opacity: .5; transform: scale(1.22); }
  100% { opacity: 0; transform: scale(1.55); }
}

.chest-container{
  position: relative; width: 220px; height: 235px;
  perspective: 900px; transform: scale(0); opacity: 0; z-index: 5;
}
.chest-container.rise{ animation: chestRise .85s cubic-bezier(.34,1.56,.64,1) forwards; }
@keyframes chestRise{
  0%   { transform: scale(.1) translateY(80px); opacity: 0; }
  55%  { transform: scale(1.1) translateY(-12px); opacity: 1; }
  100% { transform: scale(1) translateY(0); opacity: 1; }
}

.chest-shadow{
  position: absolute; left: 50%; bottom: -26px;
  transform: translateX(-50%);
  width: 200px; height: 30px; border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(0,0,0,.7), transparent 70%);
  filter: blur(6px); opacity: 0;
  transition: opacity .6s ease; z-index: 0;
}
.chest-container.rise .chest-shadow{ opacity: 1; }

.chest-inner{ position: relative; width: 100%; height: 100%; transform-style: preserve-3d; }
.chest-inner.shake{ animation: chestShake .62s ease-in-out infinite; }
.chest-inner.charge{ animation: chestCharge .34s ease-in-out; }
@keyframes chestShake{
  0%,100%{ transform: translateX(0) rotate(0deg); }
  15%{ transform: translateX(-3px) rotate(-1.1deg); }
  30%{ transform: translateX(3px) rotate(1.1deg); }
  45%{ transform: translateX(-2px) rotate(-.7deg); }
  60%{ transform: translateX(2px) rotate(.7deg); }
  78%{ transform: translateX(-1px) rotate(-.35deg); }
}
@keyframes chestCharge{
  0%  { transform: scale(1,1) translateY(0); }
  25% { transform: scale(1.07,.93) translateY(5px); }
  50% { transform: scale(.92,1.08) translateY(-6px); }
  75% { transform: scale(1.05,.95) translateY(3px); }
  100%{ transform: scale(1,1) translateY(0); }
}

.chest-base{
  position: absolute; left: 0; bottom: 0;
  width: 220px; height: 130px;
  border-radius: 5px 5px 10px 10px;
  background: linear-gradient(180deg, #8a5528 0%, #6d3f1d 32%, #4b2a12 68%, #2a1508 100%);
  box-shadow:
    inset 0 0 0 3px #d9a94d,
    inset 0 16px 24px rgba(255,214,130,.16),
    inset 0 -20px 34px rgba(0,0,0,.68),
    0 18px 40px rgba(0,0,0,.65);
  z-index: 3;
}
.chest-planks{
  position: absolute; inset: 3px; border-radius: 4px 4px 8px 8px;
  background:
    repeating-linear-gradient(90deg, rgba(0,0,0,.28) 0 2px, transparent 2px 44px),
    repeating-linear-gradient(0deg, rgba(0,0,0,.14) 0 1px, transparent 1px 32px);
  pointer-events: none;
}
.chest-band{
  position: absolute; top: 0; bottom: 0; width: 22px;
  background: linear-gradient(90deg, #7d5a10 0%, #f6dc86 28%, #cf9f30 52%, #8a6515 78%, #6a4a0c 100%);
  box-shadow: 0 0 12px rgba(255,205,90,.45), inset 0 0 8px rgba(0,0,0,.4);
  z-index: 4;
}
.chest-base .chest-band{ border-radius: 0 0 8px 8px; }
.chest-band.band-a{ left: 24px; }
.chest-band.band-b{ right: 24px; }

.chest-inner-light{
  position: absolute; left: 10px; right: 10px; top: 0; height: 46px;
  border-radius: 50%; filter: blur(5px);
  background: radial-gradient(ellipse at 50% 100%,
      rgba(255,240,170,.98) 0%, rgba(255,195,60,.7) 40%, rgba(255,150,20,0) 78%);
  opacity: 0; transform: scale(.6);
  transition: opacity .45s ease .3s, transform .6s ease .3s;
  z-index: 2; pointer-events: none;
}
.chest-container.opened .chest-inner-light{ opacity: 1; transform: scale(1); }

.chest-lock{
  position: absolute; left: 50%; bottom: 44px;
  transform: translateX(-50%);
  width: 50px; height: 58px; border-radius: 8px;
  background: linear-gradient(180deg, #ffeaa0 0%, #e6bc46 34%, #b08318 68%, #6f4d08 100%);
  box-shadow:
    inset 0 0 0 2px #6b4a10,
    inset 0 4px 8px rgba(255,255,255,.6),
    inset 0 -8px 14px rgba(0,0,0,.4),
    0 0 20px rgba(255,205,80,.8);
  z-index: 6;
}
.chest-lock::before{
  content: ''; position: absolute; left: 50%; top: 20px;
  transform: translateX(-50%);
  width: 13px; height: 13px; border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #5b3b10, #120802);
  box-shadow: inset 0 1px 2px rgba(0,0,0,.9);
}
.chest-lock::after{
  content: ''; position: absolute; left: 50%; top: 30px;
  transform: translateX(-50%);
  width: 8px; height: 17px;
  clip-path: polygon(22% 0, 78% 0, 100% 100%, 0 100%);
  background: linear-gradient(180deg, #4a2c0a, #0d0601);
}

.chest-lid{
  position: absolute; left: 0; top: 0;
  width: 220px; height: 110px;
  transform-origin: 50% 100%;
  transition: transform 1s cubic-bezier(.36,.86,.28,1);
  z-index: 8; transform-style: preserve-3d; overflow: hidden;
  border-radius: 110px 110px 5px 5px / 76px 76px 5px 5px;
}
.chest-lid-face{
  position: absolute; inset: 0; border-radius: inherit;
  background: linear-gradient(180deg, #a86e34 0%, #7e4d21 38%, #5c3517 72%, #381f0b 100%);
  box-shadow:
    inset 0 0 0 3px #d9a94d,
    inset 0 12px 20px rgba(255,215,130,.22),
    inset 0 -14px 24px rgba(0,0,0,.55),
    0 -8px 24px rgba(0,0,0,.45);
}
.chest-lid-band{
  position: absolute; top: 4px; bottom: 0; width: 22px;
  background: linear-gradient(90deg, #7d5a10 0%, #f6dc86 28%, #cf9f30 52%, #8a6515 78%, #6a4a0c 100%);
  box-shadow: 0 0 12px rgba(255,205,90,.4), inset 0 0 8px rgba(0,0,0,.4);
  z-index: 2;
}
.chest-lid-band.band-a{ left: 24px; }
.chest-lid-band.band-b{ right: 24px; }
.chest-lid.open{ transform: rotateX(-118deg); }

.chest-particle-layer{
  position: absolute; left: 50%; top: 50%;
  width: 0; height: 0; z-index: 30; pointer-events: none;
}
.chest-coin{
  position: absolute; left: 0; top: 0;
  width: 15px; height: 15px; margin: -7px 0 0 -7px;
  border-radius: 50%; opacity: 0;
  background: radial-gradient(circle at 34% 28%, #fffde0 0%, #ffdf6b 32%, #e8b02e 62%, #9a6c10 100%);
  box-shadow: 0 0 12px rgba(255,205,80,.95), 0 0 24px rgba(255,170,30,.5);
  animation: chestCoinFly var(--dur, 1s) cubic-bezier(.12,.62,.36,1) var(--delay, 0s) forwards;
}
.chest-coin.gem{
  width: 13px; height: 13px; border-radius: 3px;
  background: linear-gradient(135deg, #b6f0ff 0%, #4fc3f7 40%, #1565c0 100%);
  box-shadow: 0 0 14px rgba(100,220,255,.95);
}
@keyframes chestCoinFly{
  0%   { opacity: 1; transform: translate(0,0) scale(.4) rotate(0deg); }
  70%  { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--tx), var(--ty)) scale(var(--sc,1)) rotate(var(--rot,360deg)); }
}

.chest-prompt{
  margin-top: 8px; font-size: 17px; letter-spacing: 3px;
  color: #f7dc95; text-shadow: 0 0 16px rgba(255,200,80,.8);
  transition: opacity .35s ease; z-index: 40;
}
.chest-prompt.pulse{ animation: chestPromptPulse 1.5s ease-in-out infinite; }
@keyframes chestPromptPulse{
  0%,100%{ opacity: .55; transform: translateY(0) scale(1); }
  50%    { opacity: 1;   transform: translateY(-2px) scale(1.045); }
}

.chest-rewards{
  display: flex; flex-direction: column; align-items: center;
  gap: 10px; margin-top: 14px; min-height: 4px; z-index: 40;
}
.chest-reward-line{
  display: flex; align-items: center; gap: 10px;
  padding: 9px 24px; border-radius: 999px;
  border: 1px solid rgba(255,205,90,.45);
  background: linear-gradient(180deg, rgba(72,46,18,.88), rgba(26,15,6,.92));
  box-shadow: 0 0 26px rgba(255,190,60,.28), inset 0 0 18px rgba(255,190,60,.12);
  font-size: 16px; color: #f8ecc9;
  opacity: 0; transform: translateY(16px) scale(.88);
  animation: chestRewardIn .62s cubic-bezier(.34,1.56,.64,1) forwards;
}
@keyframes chestRewardIn{ to { opacity: 1; transform: translateY(0) scale(1); } }
.chest-reward-line .rw-ico{ font-size: 19px; }
.chest-reward-line .rw-label{ color: #b9a175; font-size: 13px; letter-spacing: 1px; }
.chest-reward-line .rw-amount{
  font-size: 20px; font-weight: 700; color: #ffd75e; min-width: 62px;
  text-shadow: 0 0 14px rgba(255,190,60,.85);
}
.chest-reward-line.relic-line{
  border-color: rgba(168,110,255,.55);
  box-shadow: 0 0 26px rgba(150,90,255,.32), inset 0 0 18px rgba(150,90,255,.14);
}
.chest-reward-line.relic-line .rw-name{
  color: #d5b3ff; font-weight: 700;
  text-shadow: 0 0 14px rgba(160,100,255,.85);
}
        `;
        document.head.appendChild(style);

        const ov = document.createElement('div');
        ov.className = 'chest-overlay';
        ov.id = 'chestOverlay';
        ov.innerHTML = `
            <div class="chest-stage">
                <div class="chest-rays" id="chestRays"></div>
                <div class="chest-burst" id="chestBurst"></div>
                <div class="chest-container" id="chestContainer">
                    <div class="chest-inner" id="chestInner">
                        <div class="chest-lid" id="chestLid">
                            <div class="chest-lid-face"></div>
                            <div class="chest-lid-band band-a"></div>
                            <div class="chest-lid-band band-b"></div>
                        </div>
                        <div class="chest-base">
                            <div class="chest-planks"></div>
                            <div class="chest-inner-light"></div>
                            <div class="chest-band band-a"></div>
                            <div class="chest-band band-b"></div>
                            <div class="chest-lock"></div>
                        </div>
                    </div>
                    <div class="chest-shadow"></div>
                </div>
                <div class="chest-particle-layer" id="chestParticles"></div>
            </div>
            <div class="chest-prompt" id="chestPrompt">點擊開啟寶箱</div>
            <div class="chest-rewards" id="chestRewards"></div>
        `;
        document.body.appendChild(ov);

        this.overlay   = ov;
        this.container = ov.querySelector('#chestContainer');
        this.inner     = ov.querySelector('#chestInner');
        this.lid       = ov.querySelector('#chestLid');
        this.burst     = ov.querySelector('#chestBurst');
        this.rays      = ov.querySelector('#chestRays');
        this.prompt    = ov.querySelector('#chestPrompt');
        this.rewards   = ov.querySelector('#chestRewards');
        this.particles = ov.querySelector('#chestParticles');

        ov.addEventListener('click', () => this.onClick());
    },

    play(cfg) {
        this.build();
        this._cfg = cfg || {};
        this._opened = false;
        this._canClose = false;

        // 重置所有元素狀態
        this.container.className = 'chest-container';
        this.inner.className     = 'chest-inner';
        this.lid.className       = 'chest-lid';
        this.burst.className     = 'chest-burst';
        this.rays.className      = 'chest-rays';
        this.prompt.className    = 'chest-prompt';
        this.prompt.textContent  = '點擊開啟寶箱';
        this.prompt.style.opacity = '1';
        this.rewards.innerHTML   = '';
        this.particles.innerHTML = '';

        const ov = this.overlay;
        ov.classList.add('show');
        void ov.offsetWidth; // 強制重排，讓動畫重新觸發

        // 寶箱升起
        this.container.classList.add('rise');

        // 升起後開始輕輕搖晃 + 提示脈動
        setTimeout(() => { if (!this._opened) this.inner.classList.add('shake'); }, 780);
        setTimeout(() => { if (!this._opened) this.prompt.classList.add('pulse'); }, 900);
    },

    onClick() {
        if (!this._opened) { this.open(); return; }
        if (!this._canClose) return;
        this.close();
    },

    open() {
        if (this._opened) return;
        this._opened = true;
        const cfg = this._cfg;

        this.inner.classList.remove('shake');
        this.prompt.classList.remove('pulse');
        this.prompt.style.opacity = '0';

        // ① 蓄力
        this.inner.classList.add('charge');

        // ② 開蓋 + 光爆 + 金幣噴發
        setTimeout(() => {
            this.inner.classList.remove('charge');
            this.lid.classList.add('open');
            this.container.classList.add('opened');
            this.burst.classList.add('go');
            this.rays.classList.add('go');
            this.spawnCoins();
        }, 330);

        // ③ 開蓋後才真正發獎勵，並逐件揭示
        setTimeout(() => {
            if (typeof cfg.onApply === 'function') cfg.onApply();
            const revealMs = this.showRewards(cfg.gold || 0, cfg.relic || null);

            // ④ 全部獎勵跳完後才允許關閉
            setTimeout(() => {
                this._canClose = true;
                this.prompt.textContent = '點擊任意處繼續 ▸';
                this.prompt.style.opacity = '1';
                this.prompt.classList.add('pulse');
            }, revealMs + 350);
        }, 820);
    },

    close() {
        if (!this._opened || !this._canClose) return;
        this._canClose = false;
        const cfg = this._cfg;
        this.overlay.classList.remove('show');
        setTimeout(() => {
            this._opened = false;
            this._cfg = null;
            if (cfg && typeof cfg.onDone === 'function') cfg.onDone();
        }, 500);
    },

    spawnCoins() {
        const layer = this.particles;
        for (let i = 0; i < 34; i++) {
            const p = document.createElement('div');
            p.className = 'chest-coin' + (i % 5 === 0 ? ' gem' : '');
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.35;
            const dist  = 90 + Math.random() * 230;
            p.style.setProperty('--tx', (Math.cos(angle) * dist).toFixed(1) + 'px');
            p.style.setProperty('--ty', (Math.sin(angle) * dist).toFixed(1) + 'px');
            p.style.setProperty('--rot', (Math.random() * 900 - 450).toFixed(0) + 'deg');
            p.style.setProperty('--delay', (Math.random() * 0.16).toFixed(2) + 's');
            p.style.setProperty('--dur', (0.85 + Math.random() * 0.7).toFixed(2) + 's');
            p.style.setProperty('--sc', (0.6 + Math.random() * 0.9).toFixed(2));
            layer.appendChild(p);
            setTimeout(() => p.remove(), 2400);
        }
    },

    showRewards(gold, relic) {
        const box = this.rewards;
        box.innerHTML = '';
        const STEP = 560;

        const items = ['gold'];
        if (relic) items.push('relic');

        items.forEach((type, i) => {
            setTimeout(() => {
                if (type === 'gold') {
                    const line = document.createElement('div');
                    line.className = 'chest-reward-line gold-line';
                    line.innerHTML = '<span class="rw-ico">💰</span><span class="rw-label">魂石</span><span class="rw-amount">+0</span>';
                    box.appendChild(line);

                    const amountEl = line.querySelector('.rw-amount');
                    let cur = 0;
                    const step = Math.max(1, Math.ceil(gold / 26));
                    const timer = setInterval(() => {
                        cur += step;
                        if (cur >= gold) { cur = gold; clearInterval(timer); }
                        amountEl.textContent = '+' + cur;
                    }, 28);
                } else if (type === 'relic') {
                    const line = document.createElement('div');
                    line.className = 'chest-reward-line relic-line';
                    line.innerHTML = '<span class="rw-ico">🧿</span><span class="rw-label">遺物</span><span class="rw-name">' + relic.name + '</span>';
                    box.appendChild(line);
                }
            }, i * STEP);
        });

        return items.length * STEP;
    }
};
// ==========================================
// 🎭 事件系統 - 超精緻動畫（祭壇 / 詛咒寶箱 / 賭局）
// ==========================================
const EventAnimation = {
    _built: false,
    _interactable: false,
    _canClose: false,
    _cfg: null,

    build() {
        if (this._built) return;
        this._built = true;

        const style = document.createElement('style');
        style.id = 'event-anim-style';
        style.textContent = `
.event-overlay{
  position: fixed; inset: 0; z-index: 200000;
  display: flex; align-items: center; justify-content: center;
  padding: 16px;
  background: radial-gradient(circle at 50% 38%, rgba(40,22,60,.97) 0%, rgba(10,6,14,.99) 60%, #000 100%);
  opacity: 0; visibility: hidden;
  transition: opacity .45s ease, visibility .45s;
  user-select: none; overflow-y: auto;
}
.event-overlay.show{ opacity: 1; visibility: visible; }

.event-panel{
  position: relative;
  width: min(94vw, 560px);
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  padding: 32px 28px 30px;
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(44,28,58,.97) 0%, rgba(20,12,24,.985) 100%);
  border: 1px solid rgba(190,140,255,.35);
  box-shadow:
    0 0 0 1px rgba(255,215,130,.08),
    0 0 80px rgba(140,80,255,.28),
    inset 0 0 50px rgba(140,80,255,.08);
  transform: translateY(46px) scale(.92);
  opacity: 0;
  transition: transform .55s cubic-bezier(.34,1.56,.64,1), opacity .55s ease;
}
.event-panel.in{ transform: translateY(0) scale(1); opacity: 1; }

.event-emblem{
  font-size: 64px; text-align: center; line-height: 1;
  margin-bottom: 10px;
  filter: drop-shadow(0 0 22px rgba(255,200,100,.65));
  animation: eventEmblemFloat 3s ease-in-out infinite;
}
@keyframes eventEmblemFloat{
  0%,100%{ transform: translateY(0) rotate(-3deg); }
  50%    { transform: translateY(-6px) rotate(3deg); }
}

.event-title{
  text-align: center;
  font-family: 'Cinzel', serif;
  font-size: 26px; letter-spacing: 3px;
  color: #f7dc95;
  margin: 0 0 8px;
  text-shadow: 0 0 22px rgba(255,200,80,.6);
}

.event-desc{
  text-align: center;
  font-size: 15px; line-height: 1.65;
  color: #c9b8d9;
  margin: 0 0 24px;
  min-height: 22px;
  transition: color .35s ease;
}
.event-desc.win-text{ color: #7dffa1; text-shadow: 0 0 16px rgba(120,255,160,.65); }
.event-desc.lose-text{ color: #ff8080; text-shadow: 0 0 16px rgba(255,120,120,.55); }

.event-body{
  display: flex; flex-direction: column; align-items: center;
  gap: 16px;
}

.event-options{ display: flex; flex-direction: column; gap: 12px; width: 100%; }

.event-option{
  position: relative;
  display: flex; align-items: center; gap: 16px;
  padding: 14px 20px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(64,40,94,.88), rgba(28,16,38,.92));
  border: 1px solid rgba(190,140,255,.28);
  color: #f0e0ff;
  cursor: pointer;
  font-family: inherit;
  opacity: 0; transform: translateY(14px);
  animation: eventOptionIn .5s cubic-bezier(.34,1.56,.64,1) forwards;
  transition: all .28s cubic-bezier(.34,1.56,.64,1);
}
@keyframes eventOptionIn{ to{ opacity: 1; transform: translateY(0); } }
.event-option:hover:not(.faded):not(.chosen){
  transform: translateY(-2px) scale(1.02);
  border-color: rgba(255,205,100,.6);
  background: linear-gradient(135deg, rgba(84,54,114,.92), rgba(38,22,50,.95));
  box-shadow: 0 8px 30px rgba(255,200,80,.25), inset 0 0 24px rgba(255,200,80,.08);
}
.event-option.faded{ opacity: .2; pointer-events: none; filter: grayscale(.65); }
.event-option.chosen{
  border-color: rgba(255,215,130,.95);
  box-shadow: 0 0 42px rgba(255,200,80,.6), inset 0 0 28px rgba(255,200,80,.18);
}
.event-option.resolved{ animation: eventOptionResolve .55s ease forwards; }
@keyframes eventOptionResolve{ 50%{ transform: scale(1.09); } 100%{ transform: scale(1); } }
.event-option .opt-icon{ font-size: 30px; line-height: 1; }
.event-option .opt-label{ flex: 1; text-align: left; font-size: 17px; font-weight: 600; }
.event-option .opt-value{ font-size: 13.5px; color: #ffd75e; text-shadow: 0 0 12px rgba(255,200,80,.6); white-space: nowrap; }

.event-seal{
  width: 180px; height: 180px;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 40%, rgba(128,44,190,.55), rgba(30,10,50,.92));
  border: 2px solid rgba(190,100,255,.55);
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; margin: 8px auto;
  cursor: pointer; font-family: inherit;
  color: #d5b3ff;
  box-shadow: 0 0 40px rgba(160,80,255,.5), inset 0 0 30px rgba(160,80,255,.3);
  animation: sealPulse 2s ease-in-out infinite;
  transition: box-shadow .3s ease, transform .3s ease;
}
.event-seal:hover{ box-shadow: 0 0 62px rgba(180,100,255,.75); transform: scale(1.04); }
@keyframes sealPulse{ 0%,100%{ transform: scale(1); } 50%{ transform: scale(1.035); } }
.event-seal .seal-rune{ font-size: 46px; line-height: 1; animation: sealRuneSpin 9s linear infinite; }
@keyframes sealRuneSpin{ to{ transform: rotate(360deg); } }
.event-seal .seal-text{ font-size: 13px; letter-spacing: 2px; }
.event-seal.breaking{
  animation: sealBreak .75s cubic-bezier(.6,-.25,.7,1.15) forwards;
  pointer-events: none;
}
@keyframes sealBreak{
  0%  { transform: scale(1); opacity: 1; filter: brightness(1); }
  28% { transform: scale(1.2); filter: brightness(2); }
  60% { transform: scale(.55) rotate(22deg); opacity: .6; filter: blur(2px) brightness(1.6); }
  100%{ transform: scale(0) rotate(65deg); opacity: 0; }
}

.event-reveal{
  display: flex; gap: 18px; justify-content: center; flex-wrap: wrap;
  width: 100%;
}
.reveal-card-holder{
  display: flex; flex-direction: column; align-items: center; gap: 10px;
  opacity: 0; transform: translateY(32px) scale(.7) rotate(-8deg);
  animation: revealCardIn .68s cubic-bezier(.34,1.56,.64,1) forwards;
}
@keyframes revealCardIn{ to{ opacity: 1; transform: translateY(0) scale(1) rotate(0); } }
.reveal-card-holder.curse{
  animation: revealCardInCurse .72s cubic-bezier(.34,1.56,.64,1) forwards;
}
@keyframes revealCardInCurse{
  0%  { opacity: 0; transform: translateY(-34px) scale(.7); filter: hue-rotate(300deg) brightness(.55); }
  60% { filter: hue-rotate(0deg) brightness(1.25); }
  100%{ opacity: 1; transform: translateY(0) scale(1); }
}
.reveal-card-holder .reveal-label{
  font-size: 12px; letter-spacing: 2px; padding: 3px 14px;
  border-radius: 999px;
}
.reveal-card-holder.good .reveal-label{
  color: #7dffa1; border: 1px solid rgba(120,255,160,.5);
  box-shadow: 0 0 16px rgba(120,255,160,.45);
}
.reveal-card-holder.curse .reveal-label{
  color: #ff8080; border: 1px solid rgba(255,120,120,.5);
  box-shadow: 0 0 16px rgba(255,120,120,.45);
}

.gamble-arena{
  display: flex; align-items: center; justify-content: center; gap: 22px;
  width: 100%; padding: 6px 0;
}
.gamble-side{ display: flex; flex-direction: column; align-items: center; gap: 10px; }
.gamble-label{ font-size: 13px; letter-spacing: 2px; color: #b9a175; }
.gamble-side.my-side .gamble-label{ color: #7dcfff; text-shadow: 0 0 12px rgba(125,207,255,.5); }
.gamble-side.abyss-side .gamble-label{ color: #ff8080; text-shadow: 0 0 12px rgba(255,128,128,.5); }
.gamble-vs{
  font-family: 'Cinzel', serif; font-size: 22px;
  color: #f7dc95; text-shadow: 0 0 18px rgba(255,200,80,.8);
  opacity: .85;
}
.dice{
  width: 92px; height: 92px;
  display: flex; align-items: center; justify-content: center;
  font-size: 78px; line-height: 1;
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(62,40,84,.92), rgba(20,12,28,.96));
  border: 2px solid rgba(190,140,255,.4);
  box-shadow: 0 0 30px rgba(140,80,255,.3), inset 0 0 20px rgba(0,0,0,.55);
  color: #f0e0ff;
  transition: border-color .3s ease, box-shadow .3s ease, color .3s ease;
}
.dice.rolling{ animation: diceRoll .12s linear infinite; }
@keyframes diceRoll{
  0%,100%{ transform: rotate(0) scale(1); }
  50%    { transform: rotate(6deg) scale(1.06); }
}
.dice.win{
  border-color: rgba(120,255,160,.8);
  box-shadow: 0 0 55px rgba(120,255,160,.75), inset 0 0 24px rgba(120,255,160,.3);
  color: #7dffa1;
  animation: diceWin .75s cubic-bezier(.34,1.56,.64,1);
}
@keyframes diceWin{
  0%  { transform: scale(1) rotate(0); }
  40% { transform: scale(1.28) rotate(-7deg); }
  100%{ transform: scale(1) rotate(0); }
}
.dice.lose{
  border-color: rgba(255,120,120,.7);
  box-shadow: 0 0 44px rgba(255,120,120,.55), inset 0 0 24px rgba(255,120,120,.2);
  color: #ff8080;
  animation: diceLose .6s ease;
}
@keyframes diceLose{
  0%,100%{ transform: translateX(0); }
  20%{ transform: translateX(-8px); }
  40%{ transform: translateX(8px); }
  60%{ transform: translateX(-5px); }
  80%{ transform: translateX(5px); }
}

.event-btn{
  padding: 12px 36px;
  font-size: 17px; font-weight: 600; letter-spacing: 1px;
  font-family: inherit;
  border-radius: 12px;
  border: 1px solid rgba(255,205,100,.6);
  background: linear-gradient(180deg, rgba(122,82,30,.9), rgba(60,36,10,.95));
  color: #ffe9b0;
  cursor: pointer;
  box-shadow: 0 0 24px rgba(255,200,80,.3), inset 0 0 18px rgba(255,200,80,.1);
  transition: all .25s cubic-bezier(.34,1.56,.64,1);
}
.event-btn:hover:not(:disabled){
  transform: translateY(-2px) scale(1.04);
  box-shadow: 0 0 42px rgba(255,200,80,.62);
}
.event-btn:disabled{ opacity: .55; cursor: default; }

.event-burst-layer{
  position: fixed; width: 0; height: 0;
  z-index: 250000; pointer-events: none;
}
.event-particle{
  position: absolute; left: 0; top: 0;
  width: 8px; height: 8px; margin: -4px 0 0 -4px;
  border-radius: 50%;
  background: radial-gradient(circle, #fff 0%, #ffd75e 40%, #ff9a2e 80%, transparent 100%);
  box-shadow: 0 0 10px rgba(255,200,80,.95);
  animation: eventParticleFly .9s cubic-bezier(.2,.6,.4,1) forwards;
}
@keyframes eventParticleFly{
  0%  { opacity: 1; transform: translate(0,0) scale(1); }
  100%{ opacity: 0; transform: translate(var(--tx), var(--ty)) scale(.3); }
}
        `;
        document.head.appendChild(style);

        const ov = document.createElement('div');
        ov.className = 'event-overlay';
        ov.id = 'eventOverlay';
        ov.innerHTML = `
            <div class="event-panel" id="eventPanel">
                <div class="event-emblem" id="eventEmblem"></div>
                <h2 class="event-title" id="eventTitle"></h2>
                <p class="event-desc" id="eventDesc"></p>
                <div class="event-body" id="eventBody"></div>
            </div>
        `;
        document.body.appendChild(ov);

        this.overlay = ov;
        this.panel   = ov.querySelector('#eventPanel');
        this.emblem  = ov.querySelector('#eventEmblem');
        this.titleEl = ov.querySelector('#eventTitle');
        this.descEl  = ov.querySelector('#eventDesc');
        this.bodyEl  = ov.querySelector('#eventBody');

        ov.addEventListener('click', (e) => {
            if (e.target === ov && this._canClose) this._finishAndClose();
        });
    },

    play(cfg) {
        this.build();
        this._cfg = cfg;
        this._interactable = false;
        this._canClose = false;

        this.panel.classList.remove('in');
        this.emblem.textContent = '';
        this.titleEl.textContent = '';
        this.descEl.textContent = '';
        this.descEl.className = 'event-desc';
        this.bodyEl.innerHTML = '';

        this.overlay.classList.add('show');
        void this.panel.offsetWidth;
        setTimeout(() => this.panel.classList.add('in'), 40);
        setTimeout(() => { this._interactable = true; }, 420);

        const type = cfg && cfg.type;
        if (type === 'altar')       this._playAltar();
        else if (type === 'curse')  this._playCurse();
        else if (type === 'gamble') this._playGamble();
    },

    _finishAndClose() {
        if (!this._canClose) return;
        this._canClose = false;
        this._interactable = false;
        this.panel.classList.remove('in');
        setTimeout(() => {
            this.overlay.classList.remove('show');
            const done = this._cfg && this._cfg.onDone;
            this._cfg = null;
            if (done) setTimeout(done, 260);
        }, 350);
    },

    // ---------- 祝福祭壇 ----------
    _playAltar() {
        this.emblem.textContent = '🏛️';
        this.titleEl.textContent = '祝福祭壇';
        this.descEl.textContent = '神聖的光芒籠罩著你，選擇一項祝福吧。';

        const opts = [
            { icon: '❤️', label: '生命祝福', value: '最大生命 +10', key: 'hp' },
            { icon: '💪', label: '力量祝福', value: '力量 +10',     key: 'str' },
            { icon: '💰', label: '財富祝福', value: '魂石 +500',    key: 'gold' }
        ];

        const wrap = document.createElement('div');
        wrap.className = 'event-options';
        this.bodyEl.innerHTML = '';
        this.bodyEl.appendChild(wrap);

        opts.forEach((opt, i) => {
            const card = document.createElement('button');
            card.className = 'event-option';
            card.style.animationDelay = (i * 0.08) + 's';
            card.innerHTML = `
                <div class="opt-icon">${opt.icon}</div>
                <div class="opt-label">${opt.label}</div>
                <div class="opt-value">${opt.value}</div>
            `;
            card.onclick = (e) => {
                e.stopPropagation();
                if (!this._interactable) return;
                this._interactable = false;

                wrap.querySelectorAll('.event-option').forEach(c => c.classList.add('faded'));
                card.classList.remove('faded');
                card.classList.add('chosen');

                if (opt.key === 'hp')   { state.maxHp += 10; state.hp += 10; log('❤️ 最大生命 +10'); }
                if (opt.key === 'str')  { state.strength += 10; log('💪 力量 +10'); }
                if (opt.key === 'gold') { state.gold += 500; log('💰 獲得 500 魂石'); }
                render();

                this._burst(card);

                setTimeout(() => {
                    card.classList.add('resolved');
                    this.descEl.textContent = '祝福已降臨……點擊任意處繼續';
                    this._canClose = true;
                }, 720);
            };
            wrap.appendChild(card);
        });
    },

    // ---------- 詛咒寶箱 ----------
    _playCurse() {
        this.emblem.textContent = '🎁';
        this.titleEl.textContent = '詛咒寶箱';
        this.descEl.textContent = '一個散發著不祥氣息的寶箱……打開它，會得到什麼？';

        const rewardPool = getNormalCards();
        const rc = copyCard(rewardPool[Math.floor(Math.random() * rewardPool.length)]);

        const ccOriginal = curseCardPool[Math.floor(Math.random() * curseCardPool.length)];
        const cc = copyCard(ccOriginal);
        cc.effect = ccOriginal.effect;

        const seal = document.createElement('button');
        seal.className = 'event-seal';
        seal.innerHTML = '<div class="seal-rune">✦</div><div class="seal-text">點擊解開封印</div>';
        this.bodyEl.innerHTML = '';
        this.bodyEl.appendChild(seal);

        seal.onclick = (e) => {
            e.stopPropagation();
            if (!this._interactable) return;
            this._interactable = false;
            seal.classList.add('breaking');
            this.descEl.textContent = '詛咒的氣息湧出……';

            setTimeout(() => {
                this.bodyEl.innerHTML = '';
                const revealWrap = document.createElement('div');
                revealWrap.className = 'event-reveal';
                this.bodyEl.appendChild(revealWrap);

                // ① 獎勵卡
                setTimeout(() => {
                    this._spawnRevealCard(revealWrap, rc, '獎勵', 'good');
                    state.deck.push(rc);
                    if (!state.ownedCardNames.includes(rc.name)) state.ownedCardNames.push(rc.name);
                    log(`🎁 獲得卡牌：${rc.name}`);
                    render();
                    this._burst(revealWrap.lastChild);
                }, 160);

                // ② 詛咒卡
                setTimeout(() => {
                    this._spawnRevealCard(revealWrap, cc, '詛咒', 'curse');
                    state.deck.push(cc);
                    if (cc.effect) cc.effect();
                    log(`💀 獲得詛咒卡：${cc.name}`);
                    render();
                }, 880);

                // ③ 允許關閉
                setTimeout(() => {
                    this.descEl.textContent = '命運已定……點擊任意處繼續';
                    this._canClose = true;
                }, 1650);
            }, 720);
        };
    },

    // ---------- 深淵賭局 ----------
    _playGamble() {
        this.emblem.textContent = '🎲';
        this.titleEl.textContent = '深淵賭局';

        if (state.gold < 200) {
            this.descEl.textContent = '你的魂石不足 200，深淵拒絕了你的挑戰。';
            this.bodyEl.innerHTML = '';
            const btn = document.createElement('button');
            btn.className = 'event-btn';
            btn.textContent = '離開';
            btn.onclick = (e) => {
                e.stopPropagation();
                if (!this._interactable) return;
                this._interactable = false;
                this._canClose = true;
                this._finishAndClose();
            };
            this.bodyEl.appendChild(btn);
            return;
        }

        this.descEl.textContent = '押上 200 魂石，與深淵擲骰對決！';

        const arena = document.createElement('div');
        arena.className = 'gamble-arena';
        arena.innerHTML = `
            <div class="gamble-side my-side">
                <div class="gamble-label">你</div>
                <div class="dice" id="myDice">⚀</div>
            </div>
            <div class="gamble-vs">VS</div>
            <div class="gamble-side abyss-side">
                <div class="gamble-label">深淵</div>
                <div class="dice" id="abyssDice">⚀</div>
            </div>
        `;
        this.bodyEl.innerHTML = '';
        this.bodyEl.appendChild(arena);

        const btn = document.createElement('button');
        btn.className = 'event-btn';
        btn.textContent = '🎲 擲骰對決';
        btn.style.marginTop = '22px';
        this.bodyEl.appendChild(btn);

        const myDice = arena.querySelector('#myDice');
        const abyssDice = arena.querySelector('#abyssDice');
        const faces = ['⚀','⚁','⚂','⚃','⚄','⚅'];

        btn.onclick = (e) => {
            e.stopPropagation();
            if (!this._interactable) return;
            this._interactable = false;
            btn.disabled = true;
            btn.textContent = '擲骰中...';

            state.gold -= 200;
            render();

            myDice.classList.add('rolling');
            abyssDice.classList.add('rolling');
            const rollTimer = setInterval(() => {
                myDice.textContent = faces[Math.floor(Math.random() * 6)];
                abyssDice.textContent = faces[Math.floor(Math.random() * 6)];
            }, 80);

            setTimeout(() => {
                clearInterval(rollTimer);
                myDice.classList.remove('rolling');
                abyssDice.classList.remove('rolling');

                const isWin = Math.random() < 0.5;
                let myRoll, abyssRoll;
                if (isWin) {
                    myRoll   = 5 + Math.floor(Math.random() * 2); // 5~6
                    abyssRoll = 1 + Math.floor(Math.random() * 4); // 1~4
                } else {
                    abyssRoll = 5 + Math.floor(Math.random() * 2);
                    myRoll    = 1 + Math.floor(Math.random() * 4);
                }

                myDice.textContent = faces[myRoll - 1];
                abyssDice.textContent = faces[abyssRoll - 1];

                if (isWin) {
                    myDice.classList.add('win');
                    abyssDice.classList.add('lose');
                    state.gold += 400;
                    log('🎲 賭博勝利！+400 魂石');
                    this.descEl.textContent = `你擲出 ${myRoll} 點，深淵擲出 ${abyssRoll} 點 —— 勝利！+400 魂石！`;
                    this.descEl.classList.add('win-text');
                } else {
                    myDice.classList.add('lose');
                    abyssDice.classList.add('win');
                    log('😭 賭博失敗 -200 魂石');
                    this.descEl.textContent = `你擲出 ${myRoll} 點，深淵擲出 ${abyssRoll} 點 —— 失敗…… -200 魂石`;
                    this.descEl.classList.add('lose-text');
                }
                render();

                setTimeout(() => {
                    this.descEl.textContent += '（點擊任意處繼續）';
                    this._canClose = true;
                }, 950);
            }, 1700);
        };
    },

    _spawnRevealCard(wrap, card, label, cls) {
        const holder = document.createElement('div');
        holder.className = 'reveal-card-holder ' + cls;
        holder.innerHTML = `
            <div class="reveal-label">${label}</div>
            <div class="card ${card.rarity}">${cardHtml(card)}</div>
        `;
        wrap.appendChild(holder);
    },

    _burst(el) {
        if (!el || !el.getBoundingClientRect) return;
        const r = el.getBoundingClientRect();
        const layer = document.createElement('div');
        layer.className = 'event-burst-layer';
        layer.style.left = (r.left + r.width / 2) + 'px';
        layer.style.top  = (r.top  + r.height / 2) + 'px';
        document.body.appendChild(layer);

        for (let i = 0; i < 18; i++) {
            const p = document.createElement('div');
            p.className = 'event-particle';
            const angle = Math.random() * Math.PI * 2;
            const dist  = 40 + Math.random() * 110;
            p.style.setProperty('--tx', (Math.cos(angle) * dist).toFixed(0) + 'px');
            p.style.setProperty('--ty', (Math.sin(angle) * dist).toFixed(0) + 'px');
            p.style.animationDelay = (Math.random() * 0.12).toFixed(2) + 's';
            layer.appendChild(p);
        }
        setTimeout(() => layer.remove(), 1100);
    }
};

function enterNode(i){
    let node = state.map[i];
    if(node.done) return;
    node.done = true;
    if(!state.gameStarted){ state.gameStarted = true; render(); }
    switch(node.type){
        case "戰鬥": spawnEnemy("normal"); break;
        case "精英": spawnEnemy("elite"); break;
        case "Boss": spawnEnemy("boss"); break;
        case "休息": heal(Math.floor(state.maxHp*.4)); log("🔥 休息恢復生命"); break;
        case "寶箱":
            (function(){
                let goldGain = 40 + Math.floor(Math.random() * 50);

                // 先抽好遺物，動畫展示後再實際加入
                let relicCandidate = null;
                if (Math.random() < 0.25) {
                    let available = relicPool.filter(r => !state.relics.some(ex => ex.name === r.name));
                    if (available.length > 0) {
                        let totalWeight = available.reduce((s, r) => s + (r.weight || 1), 0);
                        let rand = Math.random() * totalWeight, accum = 0;
                        for (let r of available) {
                            accum += (r.weight || 1);
                            if (rand <= accum) { relicCandidate = r; break; }
                        }
                        if (!relicCandidate) relicCandidate = available[0];
                    }
                }

                ChestAnimation.play({
                    gold: goldGain,
                    relic: relicCandidate,
                    onApply: function() {
                        state.gold += goldGain;
                        log(`💰 寶箱獲得 ${goldGain} 魂石`);
                        if (relicCandidate) {
                            state.relics.push(relicCandidate);
                            if (relicCandidate.onGet) relicCandidate.onGet();
                            log(`🧿 獲得遺物：${relicCandidate.name}（${relicCandidate.rarity}）`);
                        }
                        render();
                    }
                });
            })();
            break;
        case "商店": openShop(); break;
        case "事件":
            (function(){
                const evt = Math.random();
                const eventType = evt < 0.33 ? 'altar' : (evt < 0.66 ? 'curse' : 'gamble');
                EventAnimation.play({
                    type: eventType,
                    onDone: () => render()
                });
            })();
            break;
    }
    render();
}
function saveGame(){ localStorage.setItem("abyss_rune_final",JSON.stringify(state)); log("💾 已存檔"); }
function loadGame(){ 
    let raw = localStorage.getItem("abyss_rune_final"); 
    if(!raw){ log("❌ 沒有存檔"); return; } 
    state = JSON.parse(raw); 
    if(!state.playerName) state.playerName = "勇者"; // 🆕 防呆
    
    // 🆕 同步更新畫面上輸入框的值
    let nameInput = document.getElementById("playerNameInput");
    if(nameInput) nameInput.value = state.playerName;

    render(); 
    log("📀 讀取完成"); 
}
function render(){
    document.getElementById("hp").innerText=state.hp; document.getElementById("maxHp").innerText=state.maxHp;
    document.getElementById("energy").innerText=state.energy; document.getElementById("maxEnergy").innerText=state.maxEnergy;
    document.getElementById("block").innerText=state.block; document.getElementById("gold").innerText=state.gold;
    document.getElementById("floor").innerText=state.floor; document.getElementById("poison").innerText=state.poison;
    document.getElementById("strength").innerText=state.strength; document.getElementById("evoPoints").innerText=state.evolutionPoints;
    document.getElementById("deckCount").innerText=state.deck.length; document.getElementById("discardCount").innerText=state.discard.length;
    let jobDesc=""; if(state.job==="warrior") jobDesc="戰士：+20最大生命"; else if(state.job==="mage") jobDesc="法師：+1能量，每回合抽6張"; else if(state.job==="assassin") jobDesc="刺客：20%暴擊"; else if(state.job==="paladin") jobDesc="聖騎士：每回合+20護甲"; else if(state.job==="ranger") jobDesc="遊俠：首次攻擊不耗能"; else if(state.job==="vampire") jobDesc="吸血鬼：攻擊吸血40%"; if(state.evolved) jobDesc+=" (🌟已進化)"; document.getElementById("jobInfo").innerHTML=jobDesc; document.getElementById("evolvedInfo").innerHTML=state.evolved?"已獲得進化之力":"";
    document.getElementById("playerHpFill").style.width=(state.hp/state.maxHp*100)+"%";
    let handHtml=""; state.hand.forEach((card,i)=>{ handHtml+=`<div class="card ${card.rarity}" title="${getCardTooltip(card).replace(/"/g,'&quot;')}" onclick="playCard(${i})">${cardHtml(card)}</div>`; }); document.getElementById("hand").innerHTML=handHtml||"沒有手牌";
    let mapHtml=""; 
const mapIcons = {
    '戰鬥': '⚔️',
    '精英': '👾',
    'Boss': '🐉',
    '商店': '🏪',
    '休息': '🔥',
    '寶箱': '📦',
    '事件': '❓'
};
state.map.forEach((n,i)=>{ 
    const icon = mapIcons[n.type] || '📍';
    mapHtml+=`<div class="node ${n.done?'done':''}" onclick="enterNode(${i})">${icon} ${n.type}</div>`; 
});
document.getElementById("map").innerHTML=mapHtml;
    if(state.enemy){ document.getElementById("enemyArea").innerHTML=`<div class="enemy" id="enemyBox"><h2 class="${state.enemy.rank==='boss'?'boss':''}">${state.enemy.name}</h2><div>❤️ ${state.enemy.hp}/${state.enemy.maxHp}</div><div class="hpbar"><div class="hpfill" style="width:${state.enemy.hp/state.enemy.maxHp*100}%"></div></div><div style="margin-top:8px">⚔️ 攻擊：${state.enemy.atk}</div><div class="poison">☠️ 中毒：${state.enemy.poison}</div><div class="vul">💥 易傷：${state.enemy.vulnerable}</div></div>`; } else { document.getElementById("enemyArea").innerHTML="<div class='small'>目前沒有敵人</div>"; }
    let relicHtml=""; state.relics.forEach(r=>{ relicHtml+=`<div class="relic"><div><b>${r.name}</b></div><div class="small">${r.desc}</div></div>`; }); document.getElementById("relics").innerHTML=relicHtml||"無";
    let started=state.gameStarted; document.getElementById("jobWarrior").disabled=started; document.getElementById("jobMage").disabled=started; document.getElementById("jobAssassin").disabled=started;
    let hiddenBtnDiv=document.getElementById("hiddenJobBtn"); if(state.floor>=50 && state.evolutionPoints>=5 && !(state.job==="paladin"||state.job==="ranger"||state.job==="vampire")){ hiddenBtnDiv.innerHTML=`<button class="btn evolution-btn" onclick="unlockHiddenJob('paladin')">⚔️ 解鎖聖騎士 (5點)</button><button class="btn evolution-btn" onclick="unlockHiddenJob('ranger')">🏹 解鎖遊俠 (5點)</button><button class="btn evolution-btn" onclick="unlockHiddenJob('vampire')">🦇 解鎖吸血鬼 (5點)</button>`; } else { hiddenBtnDiv.innerHTML=""; }
    let unlockBtn = document.getElementById("unlockEquipmentBtn"); if(state.floor >= 100 && !state.equipmentUnlocked){ unlockBtn.style.display = "inline-block"; } else { unlockBtn.style.display = "none"; }
    let equipStatusDiv = document.getElementById("equipStatus"); if(state.equipmentUnlocked){ let weaponR = state.equipment.weapon ? RARITY_NAME[state.equipment.weapon.rarity] : "無"; let armorR = state.equipment.armor ? RARITY_NAME[state.equipment.armor.rarity] : "無"; let pantsR = state.equipment.pants ? RARITY_NAME[state.equipment.pants.rarity] : "無"; let bootsR = state.equipment.boots ? RARITY_NAME[state.equipment.boots.rarity] : "無"; equipStatusDiv.innerHTML = `✨ 裝備稀有度：武器 ${weaponR} / 衣服 ${armorR} / 褲子 ${pantsR} / 鞋子 ${bootsR}`; } else { equipStatusDiv.innerHTML = "🔒 裝備未解鎖 (100層+5000石) · 解鎖後可購買並用魂石提升稀有度"; } updateLowHpVignette(); }

// ==========================================
// 🚀 極簡開場畫面控制器
// ==========================================
function handleStartGame() {
    const startScreen = document.getElementById("start-screen");
    if (startScreen) {
        startScreen.classList.add("hidden");
    }
    
    loadGame();
    
    if (typeof AudioManager !== 'undefined' && !AudioManager.bgm) {
        AudioManager.playBGM('menu');
    }
    
    log("🌌 虛空之門已開啟，冒險正式開始！");
}

window.addEventListener("load", () => { 
    wheelCanvas = document.getElementById("wheelCanvas"); 
    if (wheelCanvas) wheelCtx = wheelCanvas.getContext("2d"); 
    const spinBtn = document.getElementById("wheelSpinBtn"); 
    if (spinBtn) spinBtn.onclick = startWheel; 
    
    setJob("warrior"); 
    render(); 
    
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('autoload') === 'true') {
        loadGame();
        const startScreen = document.getElementById("start-screen");
        if (startScreen) {
            startScreen.classList.add("hidden");
        }
        if (typeof AudioManager !== 'undefined' && !AudioManager.bgm) {
            AudioManager.playBGM('menu');
        }
        window.history.replaceState({}, document.title, window.location.pathname);
    }
    
    console.log("遊戲核心載入完畢");
});

// =======================================================
// 🌐 P2P 即時連線對戰系統 (卡牌對戰版)
// =======================================================
let p2pPeer = null;
let p2pConn = null;
let p2pState = {
    myHp: 500,
    enemyHp: 500,
    myBlock: 0,
    enemyBlock: 0,
    myPoison: 0,
    enemyPoison: 0,
    isMyTurn: false,
    role: '',           
    myJob: '冒險者',
    enemyJob: '未填寫',
    enemyName: '對手',
    hand: [],           
    selectedIndices: [], 
    phase: 'idle'       
};

const pvpCardPool = (() => {
    const all = [
        ...baseCardPool,
        ...existingExtraCardPool,
        ...drawOnlyCardPool,
        ...hiddenCardPool.paladin,
        ...hiddenCardPool.ranger,
        ...hiddenCardPool.vampire
    ];
    const map = new Map();
    all.forEach(c => { if (!map.has(c.name)) map.set(c.name, c); });
    return Array.from(map.values());
})();

function drawP2PHand() {
    const shuffled = shuffle(pvpCardPool);
    return shuffled.slice(0, 5);
}

function updateP2PUI() {
    const myHpEl = document.getElementById('p2p-my-hp');
    const enemyHpEl = document.getElementById('p2p-enemy-hp');
    const myBlockEl = document.getElementById('p2p-my-block');
    const enemyBlockEl = document.getElementById('p2p-enemy-block');
    const myPoisonEl = document.getElementById('p2p-my-poison');
    const enemyPoisonEl = document.getElementById('p2p-enemy-poison');
    const myJobEl = document.getElementById('p2p-my-job');
    const enemyJobEl = document.getElementById('p2p-enemy-job');
    const myHpBar = document.getElementById('my-hp-bar');
    const enemyHpBar = document.getElementById('enemy-hp-bar');

    if (myHpEl) myHpEl.innerText = Math.max(0, p2pState.myHp);
    if (enemyHpEl) enemyHpEl.innerText = Math.max(0, p2pState.enemyHp);
    if (myBlockEl) myBlockEl.innerText = p2pState.myBlock;
    if (enemyBlockEl) enemyBlockEl.innerText = p2pState.enemyBlock;
    if (myPoisonEl) myPoisonEl.innerText = p2pState.myPoison;
    if (enemyPoisonEl) enemyPoisonEl.innerText = p2pState.enemyPoison;
    
    if (myJobEl) myJobEl.innerText = `${state.playerName} (${p2pState.myJob})`;       
    if (enemyJobEl) enemyJobEl.innerText = `${p2pState.enemyName || '對手'} (${p2pState.enemyJob})`; 

    if (myHpBar) {
        const pct = Math.max(0, (p2pState.myHp / 500) * 100);
        myHpBar.style.width = pct + '%';
    }
    if (enemyHpBar) {
        const pct = Math.max(0, (p2pState.enemyHp / 500) * 100);
        enemyHpBar.style.width = pct + '%';
    }

    const indicator = document.getElementById('p2p-turn-indicator');
    const confirmBtn = document.getElementById('p2p-btn-confirm');
    const skipBtn = document.getElementById('p2p-btn-skip');
    const handArea = document.getElementById('p2p-hand');
    const enemyInfo = document.getElementById('p2p-enemy-hand-info');

    if (p2pState.phase === 'gameover') {
        indicator.innerText = p2pState.myHp <= 0 ? '💀 你戰敗了...' : '🏆 你贏得勝利！';
        indicator.style.background = p2pState.myHp <= 0 ? '#4a0f0f' : '#0f4a1a';
        indicator.style.borderColor = p2pState.myHp <= 0 ? '#ff5252' : '#69f0ae';
        if (confirmBtn) confirmBtn.disabled = true;
        if (skipBtn) skipBtn.disabled = true;
        return;
    }

    if (p2pState.isMyTurn && p2pState.phase === 'selecting') {
        indicator.innerText = '⚔️ 你的回合 — 請選擇 1~3 張卡牌';
        indicator.style.background = '#1b5e20';
        indicator.style.borderColor = '#69f0ae';
        if (confirmBtn) confirmBtn.disabled = false;
        if (skipBtn) skipBtn.disabled = false;
        confirmBtn.innerText = `⚔️ 確認出牌 (已選 ${p2pState.selectedIndices.length}/3)`;
        renderP2PHand();
        enemyInfo.innerText = '對手正在等待你出牌...';
    } else if (p2pState.isMyTurn && p2pState.phase === 'waiting') {
        indicator.innerText = '⏳ 已確認出牌，等待對手回應...';
        indicator.style.background = '#4a2a0f';
        indicator.style.borderColor = '#ffb74d';
        if (confirmBtn) confirmBtn.disabled = true;
        if (skipBtn) skipBtn.disabled = true;
        renderP2PHand(true); 
        enemyInfo.innerText = '';
    } else if (!p2pState.isMyTurn) {
        indicator.innerText = '⏳ 對手正在思考策略...';
        indicator.style.background = '#2a0f0f';
        indicator.style.borderColor = '#ff5252';
        if (confirmBtn) confirmBtn.disabled = true;
        if (skipBtn) skipBtn.disabled = true;
        handArea.innerHTML = '<div style="color:#aaa; padding:20px;">等待對手出牌...</div>';
        enemyInfo.innerText = '對手正在選牌中...';
    }
}

function renderP2PHand(disabled = false) {
    const container = document.getElementById('p2p-hand');
    container.innerHTML = '';
    if (!p2pState.hand || p2pState.hand.length === 0) {
        container.innerHTML = '<div style="color:#666;">沒有手牌</div>';
        return;
    }
    p2pState.hand.forEach((card, idx) => {
        const div = document.createElement('div');
        div.className = `card ${card.rarity || 'common'}`;
        if (p2pState.selectedIndices.includes(idx)) div.classList.add('selected');
        if (disabled) div.classList.add('disabled');
        div.setAttribute('title', getCardTooltip(card));
        div.innerHTML = cardHtml(card);
        if (!disabled) {
            div.onclick = () => toggleSelectP2PCard(idx);
        }
        container.appendChild(div);
    });
}

function toggleSelectP2PCard(idx) {
    if (!p2pState.isMyTurn || p2pState.phase !== 'selecting') return;
    const pos = p2pState.selectedIndices.indexOf(idx);
    if (pos !== -1) {
        p2pState.selectedIndices.splice(pos, 1);
    } else {
        if (p2pState.selectedIndices.length >= 3) {
            p2pLog('⛔ 最多只能選 3 張卡！', '#ff4d4d');
            return;
        }
        p2pState.selectedIndices.push(idx);
    }
    updateP2PUI();
}

function confirmP2PPlay() {
    if (!p2pState.isMyTurn || p2pState.phase !== 'selecting') return;
    if (p2pState.selectedIndices.length === 0) {
        p2pLog('請至少選擇 1 張卡牌！', '#ff4d4d');
        return;
    }
    
    const selectedCards = p2pState.selectedIndices.map(i => p2pState.hand[i]);
    p2pState.phase = 'waiting';
    updateP2PUI();

    const effects = calculateCardEffects(selectedCards, p2pState);
    applyEffectsToState(effects, p2pState);
    updateP2PUI();
    
    p2pConn.send({
        type: 'APPLY_EFFECTS',
        effects: effects,
        nextTurn: true,
        syncState: {
            senderHp: p2pState.myHp,
            receiverHp: p2pState.enemyHp
        }
    });

    p2pState.isMyTurn = false;
    p2pState.phase = 'idle';
    updateP2PUI();
    p2pLog(`⚔️ 你出牌 ${selectedCards.map(c=>c.name).join('、')}，效果已發送！`, '#2dff7a');
}

function calculateCardEffects(cards, state) {
    let damage = 0;
    let poison = 0;
    let blockSelf = 0;
    let healSelf = 0;

    cards.forEach(card => {
        switch (card.type) {
            case 'atk':
                damage += (card.dmg || 0) + (state.tempStrength || 0);
                break;
            case 'block':
                blockSelf += (card.block || 0);
                break;
            case 'heal':
                healSelf += (card.heal || 0);
                break;
            case 'poison':
                damage += (card.dmg || 0) + (state.tempStrength || 0);
                poison += (card.poison || 0);
                break;
            case 'multi':
                damage += ((card.dmg || 0) + (state.tempStrength || 0)) * (card.hits || 1);
                break;
            case 'lifesteal':
                damage += (card.dmg || 0) + (state.tempStrength || 0);
                healSelf += (card.heal || 0);
                break;
            case 'atkblock':
                damage += (card.dmg || 0) + (state.tempStrength || 0);
                blockSelf += (card.block || 0);
                break;
            default:
                break;
        }
    });
    return { damage, poison, blockSelf, healSelf };
}

function applyEffectsToState(effects, state) {
    let remainingDamage = effects.damage;
    if (state.enemyBlock > 0) {
        const absorbed = Math.min(state.enemyBlock, remainingDamage);
        state.enemyBlock -= absorbed;
        remainingDamage -= absorbed;
    }
    state.enemyHp -= remainingDamage;
    if (effects.poison > 0) {
        state.enemyPoison += effects.poison;
    }
    state.myBlock += effects.blockSelf;
    state.myHp = Math.min(500, state.myHp + effects.healSelf);
    
    state.enemyHp = Math.max(0, state.enemyHp);
    state.myHp = Math.max(0, state.myHp);
    if (state.enemyHp <= 0 || state.myHp <= 0) {
        p2pState.phase = 'gameover';
    }
}

function skipP2PTurn() {
    if (!p2pState.isMyTurn) return;
    p2pState.isMyTurn = false;
    p2pState.phase = 'idle';
    p2pConn.send({ type: 'SKIP_TURN' });
    p2pLog('⏭️ 你跳過了這回合', '#ffb74d');
    updateP2PUI();
}

function openP2PModal() {
    document.getElementById("p2pModal").style.display = "flex";
    if (typeof state !== 'undefined' && state.job) {
        p2pState.myJob = state.job;
    }
    p2pState.myHp = 500;
    p2pState.enemyHp = 500;
    p2pState.myBlock = 0;
    p2pState.enemyBlock = 0;
    p2pState.myPoison = 0;
    p2pState.enemyPoison = 0;
    p2pState.isMyTurn = false;
    p2pState.phase = 'idle';
    p2pState.hand = [];
    p2pState.selectedIndices = [];
    updateP2PUI();
    document.getElementById('p2p-enemy-hand-info').innerText = '';
}

function closeP2PModal() {
    document.getElementById("p2pModal").style.display = "none";
    if (p2pConn) p2pConn.close();
    if (p2pPeer) p2pPeer.destroy();
    p2pConn = null;
    p2pPeer = null;
    document.getElementById("p2p-setup-zone").style.display = "block";
    document.getElementById("p2p-battle-zone").style.display = "none";
    document.getElementById("my-peer-id").innerText = "";
    document.getElementById("p2p-status").innerText = "目前狀態：連線已斷開";
}

function copyPeerID() {
    const idText = document.getElementById("my-peer-id").innerText.trim();
    if (!idText) {
        p2pLog("[系統] 尚未產生聯機碼，請先點擊創建房間！", "#ff4d4d");
        return;
    }
    navigator.clipboard.writeText(idText).then(() => {
        p2pLog("✅ 聯機碼已成功複製！", "#2dff7a");
    }).catch(() => {
        p2pLog(`❌ 複製失敗，手動複製：${idText}`, "#ff4d4d");
    });
}

function p2pLog(msg, color = "#2dff7a") {
    const logBox = document.getElementById("p2p-log");
    if (logBox) {
        logBox.innerHTML += `<div style="color:${color}">${msg}</div>`;
        logBox.scrollTop = logBox.scrollHeight;
    }
}

function initP2PHost() {
    p2pLog("[系統] 創建房間...", "#ffd54f");
    p2pPeer = new Peer();
    p2pPeer.on('open', (id) => {
        document.getElementById("my-peer-id").innerText = id;
        document.getElementById("p2p-status").innerText = "房間創建成功！請複製聯機碼給朋友。";
        p2pLog(`[系統] 房間 ID: ${id}`);
        p2pState.role = 'host';
    });
    p2pPeer.on('connection', (connection) => {
        p2pConn = connection;
        setupConnectionHandlers();
    });
}

function connectToPeer() {
    const targetId = document.getElementById("peer-target-id").value.trim();
    if (!targetId) {
        alert("請輸入對方的聯機碼！");
        return;
    }
    p2pLog("[系統] 正在連接...", "#ffd54f");
    p2pPeer = new Peer();
    p2pPeer.on('open', () => {
        p2pState.role = 'guest';
        p2pConn = p2pPeer.connect(targetId);
        setupConnectionHandlers();
    });
}

function setupConnectionHandlers() {
    p2pConn.on('open', () => {
        document.getElementById("p2p-status").innerText = "🟢 連線成功！對戰開始！";
        document.getElementById("p2p-setup-zone").style.display = "none";
        document.getElementById("p2p-battle-zone").style.display = "block";
        p2pLog("[系統] 靈魂連結建立！", "#2dff7a");
        if (typeof AudioManager !== 'undefined') AudioManager.playBGM('battle');

        p2pConn.send({ 
            type: 'HANDSHAKE', 
            job: p2pState.myJob,
            name: state.playerName 
        });

        p2pState.myHp = 500;
        p2pState.enemyHp = 500;
        p2pState.myBlock = 0;
        p2pState.enemyBlock = 0;
        p2pState.myPoison = 0;
        p2pState.enemyPoison = 0;

        if (p2pState.role === 'host') {
            p2pState.isMyTurn = true;
            p2pState.phase = 'selecting';
            p2pState.hand = drawP2PHand();
            p2pState.selectedIndices = [];
            p2pLog('⚔️ 你為房東，先攻！請選擇卡牌', '#ffd54f');
        } else {
            p2pState.isMyTurn = false;
            p2pState.phase = 'idle';
            p2pLog('⏳ 等待房東出牌...', '#ffd54f');
        }
        updateP2PUI();
    });

    p2pConn.on('data', (data) => {
        if (data.type === 'HANDSHAKE') {
            p2pState.enemyJob = data.job;
            p2pState.enemyName = data.name || "對手"; 
            p2pLog(`[對手] ${p2pState.enemyName} (${data.job}) 加入戰局！`, '#ff4d4d');
            updateP2PUI();
        }
        else if (data.type === 'APPLY_EFFECTS') {
            const effects = data.effects;
            
            if (data.syncState) {
                p2pState.enemyHp = data.syncState.senderHp;
                p2pState.myHp = data.syncState.receiverHp;
            } else {
                if (effects.damage > 0) {
                    let dmg = effects.damage;
                    if (p2pState.myBlock > 0) {
                        const absorbed = Math.min(p2pState.myBlock, dmg);
                        p2pState.myBlock -= absorbed;
                        dmg -= absorbed;
                    }
                    p2pState.myHp -= dmg;
                }
            }

            if (effects.damage > 0) p2pLog(`💥 受到 ${effects.damage} 點傷害！`, '#ff4d4d');
            if (effects.poison > 0) {
                p2pState.myPoison += effects.poison;
                p2pLog(`☠️ 被施加 ${effects.poison} 中毒`, '#7cff7c');
            }
            
            if (p2pState.myHp <= 0 || p2pState.enemyHp <= 0) {
                p2pState.phase = 'gameover';
                updateP2PUI();
                return;
            }

            p2pState.isMyTurn = true;
            p2pState.phase = 'selecting';
            p2pState.hand = drawP2PHand();
            p2pState.selectedIndices = [];
            p2pLog('🔄 輪到你的回合！', '#2dff7a');
            updateP2PUI();
        }
        else if (data.type === 'SKIP_TURN') {
            p2pState.isMyTurn = true;
            p2pState.phase = 'selecting';
            p2pState.hand = drawP2PHand();
            p2pState.selectedIndices = [];
            p2pLog('⏭️ 對手跳過，輪到你了', '#ffb74d');
            updateP2PUI();
        }
        else if (data.type === 'GAME_OVER') {
            p2pState.phase = 'gameover';
            p2pState.myHp = 0; 
            updateP2PUI();
        }
    });

    p2pConn.on('close', () => {
        p2pLog("[系統] 連線已中斷", "#ff4d4d");
        document.getElementById("p2p-status").innerText = "🔴 連線中斷";
        p2pState.phase = 'gameover';
        updateP2PUI();
    });
}

function executeP2PAction() {}

function P2P_PlayCardAndSync(cardData) {
    if (!p2pState.isMyTurn) {
        console.warn("⚠️ 還沒輪到你，無法出牌！");
        return;
    }

    p2pState.enemyHp -= cardData.damage;
    
    const payload = {
        type: 'APPLY_EFFECTS',
        cardId: cardData.id,
        damage: cardData.damage,
        syncState: {
            senderHp: p2pState.myHp,      
            receiverHp: p2pState.enemyHp  
        }
    };

    if (p2pConn && p2pConn.open) {
        p2pConn.send(payload);
    } else {
        console.error("❌ 連線異常，封包發送失敗");
    }

    p2pState.isMyTurn = false; 

    if (typeof updateUI === 'function') updateUI();
}

function P2P_HandleIncomingData(data) {
    if (data.type === 'APPLY_EFFECTS') {
        if (data.syncState) {
            p2pState.enemyHp = data.syncState.senderHp;   
            p2pState.myHp = data.syncState.receiverHp;    
        } else {
            p2pState.myHp -= data.damage; 
        }

        p2pState.isMyTurn = true;

        if (typeof updateUI === 'function') updateUI();
    }
}

function goToStockGame() {
    saveGame();
    window.location.href = 'game2.html';
}

window.addEventListener('beforeunload', function() {
    saveGame();
    console.log('💾 自動存檔完成');
});

// ============================================================
// 📈 背景股市模擬
// ============================================================
const STOCK_SYMBOLS = [
    { id: 'TECH', name: '未來科技', code: 'FT.01' },
    { id: 'HEAL', name: '健康醫藥', code: 'HM.02' },
    { id: 'ENER', name: '能源集團', code: 'EG.03' },
    { id: 'AI', name: 'AI晶片', code: 'AI.04' },
    { id: 'RETA', name: '消費零售', code: 'CR.05' }
];

const STOCK_HISTORY_LENGTH = 30;

function loadStockMarketData() {
    try {
        const raw = localStorage.getItem('stock_market_data');
        if (raw) {
            const data = JSON.parse(raw);
            if (data && data.stocks && data.stocks.length > 0) {
                return data;
            }
        }
    } catch (e) {
        console.warn('讀取股市數據失敗，重新初始化', e);
    }
    return initStockMarketData();
}

function initStockMarketData() {
    const stocks = STOCK_SYMBOLS.map(s => ({
        id: s.id,
        name: s.name,
        code: s.code,
        price: Math.round((50 + Math.random() * 300) * 100) / 100,
        history: [],
        volume: 500 + Math.floor(Math.random() * 5000)
    }));
    stocks.forEach(s => {
        for (let i = 0; i < STOCK_HISTORY_LENGTH; i++) {
            s.history.push(s.price);
        }
    });
    const data = {
        stocks: stocks,
        lastUpdate: Date.now()
    };
    localStorage.setItem('stock_market_data', JSON.stringify(data));
    return data;
}

let marketTrend = 0;
let trendTimer = 0;

function updateStockPrices() {
    let data = loadStockMarketData();
    let changed = false;
    
    trendTimer++;
    if (trendTimer > 8 + Math.floor(Math.random() * 5)) {
        trendTimer = 0;
        marketTrend = (Math.random() - 0.5) * 0.03;
    }
    
    const MAX_CHANGE = 0.07;
    
    data.stocks.forEach(stock => {
        const baseVolatility = 0.015 + Math.random() * 0.01;
        let eventBonus = 0;
        if (Math.random() < 0.03) {
            eventBonus = (Math.random() - 0.5) * 0.06;
        }
        let changePercent = marketTrend + (Math.random() * 2 - 1) * baseVolatility + eventBonus;
        changePercent = Math.max(-MAX_CHANGE, Math.min(MAX_CHANGE, changePercent));
        
        let newPrice = stock.price * (1 + changePercent);
        if (newPrice < 0.5) newPrice = 0.5;
        if (newPrice > 9999) newPrice = 9999;
        newPrice = Math.round(newPrice * 100) / 100;
        
        if (newPrice !== stock.price) {
            changed = true;
            stock.price = newPrice;
        }
        
        stock.history.push(newPrice);
        if (stock.history.length > STOCK_HISTORY_LENGTH) {
            stock.history.shift();
        }
        
        stock.volume = stock.volume || (500 + Math.floor(Math.random() * 5000));
        stock.volume = Math.max(100, Math.floor(stock.volume * (1 + (Math.random() - 0.5) * 0.3)));
    });
    
    if (changed) {
        data.lastUpdate = Date.now();
        localStorage.setItem('stock_market_data', JSON.stringify(data));
    }
}

let stockTimer = null;

function startStockMarketTicker() {
    if (stockTimer) {
        clearInterval(stockTimer);
        stockTimer = null;
    }
    if (!localStorage.getItem('stock_market_data')) {
        initStockMarketData();
    }
    stockTimer = setInterval(updateStockPrices, 60000);
}

function stopStockMarketTicker() {
    if (stockTimer) {
        clearInterval(stockTimer);
        stockTimer = null;
    }
}

if (!localStorage.getItem('stock_market_data')) {
    initStockMarketData();
}
startStockMarketTicker();

window.addEventListener('beforeunload', function() {
    stopStockMarketTicker();
    updateStockPrices();
});

function triggerParryQTE(baseDamage, onComplete) {
  const canParry = Math.random() < 0.4;

  if (!canParry) {
    onComplete(baseDamage, "無法格擋！");
    return;
  }

  const overlay = document.getElementById('parry-overlay');
  const container = document.getElementById('parry-nodes-container');
  const timerFill = document.getElementById('parry-timer-fill');

  container.innerHTML = '';
  overlay.classList.remove('hidden');

  const correctIndices = [];
  while (correctIndices.length < 2) {
    const rand = Math.floor(Math.random() * 5);
    if (!correctIndices.includes(rand)) correctIndices.push(rand);
  }

  let selectedIndices = [];
  let isResolved = false;
  const duration = 5000;
  const startTime = Date.now();

  const timerInterval = setInterval(() => {
    if (isResolved) return;
    const elapsed = Date.now() - startTime;
    const remainingRatio = Math.max(0, 1 - elapsed / duration);
    timerFill.style.width = (remainingRatio * 100) + '%';

    if (elapsed >= duration) {
      clearInterval(timerInterval);
      resolveParry(0);
    }
  }, 30);

  for (let i = 0; i < 5; i++) {
    const btn = document.createElement('button');
    btn.className = 'parry-node';
    btn.innerText = i + 1;

    btn.onclick = () => {
      if (isResolved || selectedIndices.includes(i)) return;

      selectedIndices.push(i);
      btn.classList.add('selected');

      if (selectedIndices.length === 2) {
        clearInterval(timerInterval);
        const correctCount = selectedIndices.filter(idx => correctIndices.includes(idx)).length;
        
        selectedIndices.forEach(idx => {
          const el = container.children[idx];
          if (correctIndices.includes(idx)) el.classList.add('correct');
          else el.classList.add('wrong');
        });

        setTimeout(() => resolveParry(correctCount), 400);
      }
    };
    container.appendChild(btn);
  }

  function resolveParry(hits) {
    if (isResolved) return;
    isResolved = true;
    overlay.classList.add('hidden');

    let finalDamage = baseDamage;
    let msg = "";

    if (hits === 2) {
      finalDamage = 0;
      msg = "🛡️ 完美格擋！（無傷害）";
    } else if (hits === 1) {
      finalDamage = Math.floor(baseDamage * 0.5);
      msg = "🛡️ 部分格擋！（傷害 50%）";
    } else {
      finalDamage = baseDamage;
      msg = "❌ 格擋失敗！（傷害 100%）";
    }

    onComplete(finalDamage, msg);
  }
}

function showDodgeButton(currentHit, totalHit, callback) {
    let qteBox = document.getElementById("dodge-qte-box");
    
    if (!qteBox) {
        qteBox = document.createElement("div");
        qteBox.id = "dodge-qte-box";
        qteBox.style.position = "fixed";
        qteBox.style.top = "50%";
        qteBox.style.left = "50%";
        qteBox.style.transform = "translate(-50%, -50%)";
        qteBox.style.backgroundColor = "rgba(0, 0, 0, 0.85)";
        qteBox.style.padding = "20px 30px";
        qteBox.style.borderRadius = "12px";
        qteBox.style.border = "3px solid #ffcc00";
        qteBox.style.zIndex = "9999";
        qteBox.style.textAlign = "center";
        qteBox.style.boxShadow = "0 0 20px rgba(255, 204, 0, 0.5)";
        document.body.appendChild(qteBox);
    }

    qteBox.innerHTML = `
        <div style="color: #ffffff; font-size: 18px; margin-bottom: 15px; font-weight: bold;">
            ⚡ 連續閃避中 (${currentHit})
        </div>
        <button id="real-dodge-btn" style="
            padding: 12px 30px;
            font-size: 22px;
            font-weight: bold;
            color: white;
            background-color: #ff4444;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            box-shadow: 0 4px 10px rgba(255, 68, 68, 0.6);
            transition: transform 0.1s;
        ">
            💨 快按！閃躲！
        </button>
    `;

    let btn = document.getElementById("real-dodge-btn");
    let hasClicked = false;

    let timer = setTimeout(() => {
        if (!hasClicked) {
            hasClicked = true;
            qteBox.remove(); 
            callback(false);  
        }
    }, 350); 

    btn.onclick = function() {
        if (!hasClicked) {
            hasClicked = true;
            clearTimeout(timer); 
            qteBox.remove();     
            callback(true);      
        }
    };
}
function triggerScreenShake(mode = "light") {
    const target = document.querySelector(".wrap") || document.body;
    const cls = mode === "heavy" ? "shake-heavy" : "shake-light";
    target.classList.remove("shake-heavy", "shake-light");
    void target.offsetWidth;
    target.classList.add(cls);
    setTimeout(() => target.classList.remove(cls), mode === "heavy" ? 380 : 200);
}

function triggerScreenFlash(color = "rgba(255, 204, 0, 0.28)") {
    let flash = document.getElementById("qte-screen-flash");
    if (!flash) {
        flash = document.createElement("div");
        flash.id = "qte-screen-flash";
        document.body.appendChild(flash);
    }
    flash.style.background = `radial-gradient(circle at 50% 50%, ${color} 0%, transparent 72%)`;
    flash.style.opacity = "1";
    setTimeout(() => {
        flash.style.opacity = "0";
    }, 140);
}

function spawnFloatEffect(text, color = "#ffcc00", size = "32px", offsetY = 0) {
    const el = document.createElement("div");
    el.className = "qte-float-text";
    el.innerText = text;
    el.style.color = color;
    el.style.fontSize = size;
    el.style.top = `calc(38% + ${offsetY}px)`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 760);
}

// 覆寫 showDodgeButton：加入連擊閃避視覺與震動
function showDodgeButton(currentHit, totalHit, callback) {
    let qteBox = document.getElementById("dodge-qte-box");
    if (!qteBox) {
        qteBox = document.createElement("div");
        qteBox.id = "dodge-qte-box";
        qteBox.style.cssText = `
            position: fixed; top: 50%; left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(12, 10, 14, 0.92);
            padding: 22px 32px; border-radius: 14px;
            border: 2px solid #ffcc00; z-index: 9999;
            text-align: center; box-shadow: 0 0 28px rgba(255, 204, 0, 0.55);
        `;
        document.body.appendChild(qteBox);
    }

    qteBox.innerHTML = `
        <div style="color: #f5e6c8; font-size: 14px; margin-bottom: 6px;">
            連擊第 ${currentHit} / ${totalHit} 擊
        </div>
        <button id="real-dodge-btn" style="
            padding: 12px 30px; font-size: 22px; font-weight: bold;
            color: #fff; background: linear-gradient(180deg, #ff5252, #b71c1c);
            border: 1px solid #ff8a80; border-radius: 10px; cursor: pointer;
            box-shadow: 0 0 18px rgba(255, 82, 82, 0.65);
        ">💨 快按！閃躲！</button>
    `;

    const btn = document.getElementById("real-dodge-btn");
    let hasClicked = false;

    const finish = (ok) => {
        if (hasClicked) return;
        hasClicked = true;
        clearTimeout(timer);
        if (qteBox && qteBox.parentNode) qteBox.remove();

        if (ok) {
            triggerScreenShake("light");
            triggerScreenFlash("rgba(78, 205, 196, 0.24)");
            spawnFloatEffect(`💨 閃過！(${currentHit}/${totalHit})`, "#4ecdc4", "26px", -20);
        } else {
            triggerScreenShake("heavy");
            triggerScreenFlash("rgba(255, 68, 68, 0.35)");
            spawnFloatEffect("💥 命中！", "#ff6b6b", "28px", -20);
        }
        callback(ok);
    };

    const timer = setTimeout(() => finish(false), 350);
    btn.onclick = () => finish(true);
}

// 覆寫 applyDamageAndNextTurn：結算時加上畫面震動與浮字
function applyDamageAndNextTurn(finalDamage, message) {
    state.hp -= finalDamage;
    log(`👾 ${message}`);

    if (finalDamage > 0) {
        triggerScreenShake("heavy");
        triggerScreenFlash("rgba(255, 50, 50, 0.36)");
        spawnFloatEffect(`-${finalDamage} HP`, "#ff5252", "36px", 24);
    } else {
        triggerScreenShake("light");
        triggerScreenFlash("rgba(250, 204, 21, 0.28)");
        spawnFloatEffect("🛡️ 格擋化解！", "#facc15", "32px", 24);
    }

    for (let r of state.relics) if (r.effect) r.effect("hit", finalDamage);

    if (state.hp <= 0) {
        die();
        return;
    }

    startTurn();
}
function updateLowHpVignette() {
    let vignette = document.getElementById("low-hp-vignette");
    if (!vignette) {
        vignette = document.createElement("div");
        vignette.id = "low-hp-vignette";
        document.body.appendChild(vignette);
    }

    const isLowHp    = state.hp > 0 && state.hp < 20;   // 20 以下
    const isCritical = state.hp > 0 && state.hp < 10;   // 10 以下更猛

    vignette.classList.toggle("active",   isLowHp);
    vignette.classList.toggle("critical", isCritical);
    document.body.classList.toggle("low-hp-mode", isLowHp);
}
// ============================================================
// 模块2：战斗二选一抉择
// ============================================================
const COMBAT_CHOICE_POOL = [
  { id:'blood', title:'🩸 鲜血契约', desc:'献祭 10 HP，本回合力量 +8',
    canUse: () => state.hp > 10,
    apply: () => { state.hp -= 10; state.tempStrength = (state.tempStrength||0) + 8; } },
  { id:'gamble', title:'🎲 孤注一掷', desc:'弃掉 2 张手牌，抽 3 张',
    canUse: () => state.hand.length >= 2,
    apply: () => { for(let i=0;i<2;i++){const c=state.hand.pop(); if(c) state.discard.push(c);} draw(3); } },
  { id:'shield', title:'🛡️ 铁壁绝境', desc:'护甲清零，下一张攻击卡伤害 ×2',
    canUse: () => state.block >= 1,
    apply: () => { state.block = 0; state.nextAttackDouble = true; } },
  { id:'sacrifice', title:'💰 诅咒交易', desc:'敌人回血 20，你获得 1 张随机卡',
    canUse: () => state.enemy && state.enemy.hp + 20 <= state.enemy.maxHp,
    apply: () => {
      state.enemy.hp = Math.min(state.enemy.maxHp, state.enemy.hp + 20);
      const pool = getNormalCards();
      const c = copyCard(pool[Math.floor(Math.random()*pool.length)]);
      state.deck.push(c);
      log('🎁 获得卡牌：' + c.name);
    } },
  { id:'focus', title:'🧠 战术调整', desc:'本回合首次攻击不消耗能量',
    canUse: () => true,
    apply: () => { state.freeFirstAttack = true; } },
  { id:'purge', title:'🔥 净化之火', desc:'清空敌人所有增益与护甲',
    canUse: () => state.enemy && (state.enemy.vulnerable > 0 || state.enemy.rage),
    apply: () => {
      state.enemy.vulnerable = 0;
      state.enemy.rage = false;
      if (state.enemy.atk > 6 + state.floor) state.enemy.atk -= 8;
      log('🔥 敌人增益被净化');
    } }
];

function tryTriggerCombatChoice() {
  if (!state.enemy || state.pendingChoice) return;
  if (state.combatTurnCount < 2) return;
  if (state.combatTurnCount % 2 !== 0) return;
  if (state.choiceTriggeredThisBattle >= 3) return;

  state.choiceTriggeredThisBattle++;
  state.pendingChoice = true;

  const available = COMBAT_CHOICE_POOL.filter(c => c.canUse());
  if (available.length === 0) { state.pendingChoice = false; return; }

  const picks = [];
  const pool = [...available];
  while (picks.length < 2 && pool.length > 0) {
    const i = Math.floor(Math.random() * pool.length);
    picks.push(pool.splice(i, 1)[0]);
  }

  showCombatChoice(picks);
}

function showCombatChoice(choices) {
  let modal = document.getElementById('choiceModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'choiceModal';
    modal.className = 'modal';
    document.body.appendChild(modal);
  }
  modal.innerHTML = `<div class="modal-content" style="max-width:600px;">
    <h2>⚔️ 命运抉择</h2>
    <p class="small">选择一项强化</p>
    <div id="choiceOptions" class="choice-grid"></div>
  </div>`;
  const area = modal.querySelector('#choiceOptions');
  choices.forEach(c => {
    const div = document.createElement('div');
    div.className = 'choice-card';
    div.innerHTML = `<div class="choice-title">${c.title}</div><div class="choice-desc">${c.desc}</div>`;
    div.onclick = () => {
      c.apply();
      log(`✨ 抉择：${c.title}`);
      modal.style.display = 'none';
      state.pendingChoice = false;
      render();
    };
    area.appendChild(div);
  });
  modal.style.display = 'flex';
}
// 兼容旧存档：补齐字段
if(state.mythicUnlocked === undefined) state.mythicUnlocked = false;

// 让 equipStatus / unlockEquipmentBtn 跟随 render 更新
(function hookRenderForEquip(){
    const tryHook = () => {
        if(typeof window.render === 'function' && !window.render._equipHooked){
            const _orig = window.render;
            window.render = function(){
                _orig.apply(this, arguments);
                if(typeof updateEquipStatusUI === 'function') updateEquipStatusUI();
            };
            window.render._equipHooked = true;
        }
    };
    tryHook();
    if(!(window.render && window.render._equipHooked)){
        document.addEventListener('DOMContentLoaded', tryHook);
        window.addEventListener('load', tryHook);
    }
})();
// ================= 🩸 奸商高利貸與救命神卡系統 =================
const LOAN_SHARK_GOD_CARDS = [
    {
        godCardId: "angel_judgment",
        name: "👼 墮天聖裁",
        cost: 0,
        rarity: "legend",
        type: "debuff",
        loanPrice: 600,
        desc: "【神卡】回滿生命、獲得 80 護甲，並對敵人造成 120 點神聖傷害"
    },
    {
        godCardId: "chrono_reverse",
        name: "⏳ 逆轉時鐘",
        cost: 0,
        rarity: "legend",
        type: "debuff",
        loanPrice: 550,
        desc: "【神卡】回復 60% 最大生命、能量 +4、抽 4 張牌，敵人下回合攻擊減半"
    },
    {
        godCardId: "hades_pact",
        name: "🩸 冥王血契",
        cost: 0,
        rarity: "legend",
        type: "debuff",
        loanPrice: 500,
        desc: "【神卡】吸取敵人 100 生命、獲得 50 護甲，本場力量永久 +30"
    }
];

function executeGodLoanCard(godCardId) {
    if (godCardId === "angel_judgment") {
        state.hp = state.maxHp;
        state.block += 80;
        if (state.enemy) state.enemy.hp -= 120;
        log("👼 【墮天聖裁】生命全滿 +80 護甲，神聖審判造成 120 傷害！");
    } else if (godCardId === "chrono_reverse") {
        heal(Math.floor(state.maxHp * 0.6));
        state.energy += 4;
        draw(4);
        if (state.enemy) state.enemy.nextTurnAtkMod = 0.5;
        log("⏳ 【逆轉時鐘】回復 60% 生命、能量 +4、抽 4 張牌，敵人下回合攻擊減半！");
    } else if (godCardId === "hades_pact") {
        if (state.enemy) state.enemy.hp -= 100;
        heal(100);
        state.block += 50;
        state.strength += 30;
        log("🩸 【冥王血契】吸取 100 生命、+50 護甲，力量 +30！");
    }
}

// 判斷是否處於「戰鬥中瀕死」狀態（HP <= 30% 或 <= 25）
function isPlayerNearDeath() {
    if (!state.inBattle || !state.enemy) return false;
    const threshold = Math.max(25, Math.floor(state.maxHp * 0.3));
    return state.hp <= threshold;
}

// 覆寫 renderBlackMarketUI：加入還債按鈕與瀕死高利貸專區
function renderBlackMarketUI() {
    let modal = document.getElementById("blackMarketModal");
    if (modal.style.display !== "flex") return;
    document.getElementById("blackGold").innerText = state.gold;

    // 1. 還債控制列
    const debtCtrl = document.getElementById("blackDebtControl");
    if (debtCtrl) {
        if (state.loanDebt > 0) {
            const payAmount = Math.min(state.gold, state.loanDebt);
            debtCtrl.innerHTML = `
                <span style="color:#ff6b6b; font-weight:bold; margin-right:8px;">欠款：${state.loanDebt} 石</span>
                <button class="btn" style="background:#7a1c1c; border-color:#ff5252;" onclick="repayLoan()" ${state.gold <= 0 ? "disabled" : ""}>
                    💸 償還欠款 (${payAmount} 石)
                </button>
            `;
        } else {
            debtCtrl.innerHTML = `<span class="small" style="color:#888;">信用良好（無欠款）</span>`;
        }
    }

    // 2. 瀕死救命神卡高利貸專區
    const loanZone = document.getElementById("blackMarketLoanZone");
    if (loanZone) {
        if (isPlayerNearDeath()) {
            loanZone.style.display = "block";
            const remainingLoans = Math.max(0, 3 - (state.loanCount || 0));
            let cardsHtml = "";
            LOAN_SHARK_GOD_CARDS.forEach((card, idx) => {
                const needLoan = state.gold < card.loanPrice;
                const canBorrow = remainingLoans > 0;
                const btnText = !needLoan
                    ? `現付購買 ${card.loanPrice} 石（直接入手牌）`
                    : (canBorrow
                        ? `🩸 高利貸賒帳（0石入手牌 / 欠款 +${card.loanPrice}）`
                        : `❌ 已達本局賒帳上限 (3/3)`);
                cardsHtml += `
                    <div class="card legend god-card-loan" title="${getCardTooltip(card).replace(/"/g, '&quot;')}">
                        ${cardHtml(card)}
                        <div style="margin-top:8px;">
                            <button class="btn" style="width:100%; background:${needLoan ? '#8b0000' : '#b8860b'}; border-color:#ff5252; font-size:12px;"
                                onclick="buyOrLoanGodCard(${idx}, false)" ${needLoan && !canBorrow ? "disabled" : ""}>
                                ${btnText}
                            </button>
                        </div>
                    </div>
                `;
            });

            loanZone.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <strong style="color:#ff5252; font-size:15px;">🩸 瀕死救命特區（剩餘賒帳額度：${remainingLoans}/3 次）</strong>
                    <span class="small" style="color:#ffaaaa;">神卡直接加入手牌，戰後強制扣50%戰利品且每場 +25% 利息</span>
                </div>
                <div class="shop-grid">${cardsHtml}</div>
            `;
        } else {
            loanZone.style.display = "none";
            loanZone.innerHTML = "";
        }
    }

    // 3. 一般奸商商品列表
    let area = document.getElementById("blackCards");
    area.innerHTML = "";
    if (!state.blackMarketCards || state.blackMarketCards.length === 0) {
        area.innerHTML = "<div class='small'>暫無可購買卡牌</div>";
        return;
    }
    state.blackMarketCards.forEach((card) => {
        let div = document.createElement("div");
        div.className = `card ${card.rarity}`;
        div.setAttribute("title", getCardTooltip(card));
        let basePrice;
        if (state.unlockedCardNames.includes(card.name)) {
            let originalCard = drawOnlyCardPool.find(c => c.name === card.name);
            basePrice = originalCard ? originalCard.price : 60;
        } else {
            basePrice = 30 + card.cost * 10;
        }
        let finalPrice = Math.floor(basePrice * 3 * (state.shopDiscount || 1));
        if (finalPrice < 1) finalPrice = 1;
        div.innerHTML = cardHtml(card) + `<div style="margin-top:10px"><button class="btn">奸商價 ${finalPrice} 石（原價 ${Math.floor(basePrice)}）</button></div>`;
        div.onclick = (e) => {
            e.stopPropagation();
            if (state.gold < finalPrice) { log("💰 魂石不足（若已瀕死，可使用上方「高利貸賒帳」救命神卡！）"); return; }
            state.gold -= finalPrice;
            log(`💰 奸商：購買 ${card.name}，三倍價格`);
            state.deck.push(card);
            state.blackMarketCards = generateBlackMarketCards();
            renderBlackMarketUI();
            render();
        };
        area.appendChild(div);
    });
}

// 購買或賒帳取得救命神卡
function buyOrLoanGodCard(idx, fromRescue = false) {
    const template = LOAN_SHARK_GOD_CARDS[idx];
    if (!template) return;

    const cardCopy = copyCard(template);
    cardCopy.godCardId = template.godCardId;

    if (state.gold >= template.loanPrice) {
        state.gold -= template.loanPrice;
        log(`✨ 現付 ${template.loanPrice} 石購得救命神卡【${template.name}】！`);
    } else {
        if ((state.loanCount || 0) >= 3) {
            log("❌ 奸商拒絕再借：已達本局高利貸上限！");
            return;
        }
        state.loanDebt = (state.loanDebt || 0) + template.loanPrice;
        state.loanCount = (state.loanCount || 0) + 1;
        log(`🩸 簽下高利貸契約！賒帳取得【${template.name}】，欠款增加 ${template.loanPrice} 石（總欠款：${state.loanDebt} 石）`);
    }

    if (fromRescue) {
        // 致死瞬間救援：立即觸發神卡保命效果並送入棄牌堆，防止被敵人連擊直接帶走
        document.getElementById("loanSharkRescueModal").style.display = "none";
        executeGodLoanCard(template.godCardId);
        state.discard.push(cardCopy);
        if (state.enemy && state.enemy.hp <= 0) {
            victory();
            return;
        }
        if (pendingRescueResumeTurn) {
            pendingRescueResumeTurn = false;
            startTurn();
        } else {
            render();
        }
    } else {
        // 主動開啟奸商：直接塞進手牌，讓玩家本回合立刻打出
        state.hand.push(cardCopy);
        closeBlackMarket();
        render();
    }
}

// 償還高利貸
function repayLoan() {
    if (state.loanDebt <= 0 || state.gold <= 0) return;
    const pay = Math.min(state.gold, state.loanDebt);
    state.gold -= pay;
    state.loanDebt -= pay;
    log(`💸 償還高利貸 ${pay} 魂石，剩餘欠款：${state.loanDebt} 石`);
    renderBlackMarketUI();
    render();
}

// 致死瞬間開啟高利貸救援視窗
function openLoanSharkRescueModal() {
    const modal = document.getElementById("loanSharkRescueModal");
    const info = document.getElementById("rescueDebtInfo");
    const area = document.getElementById("rescueCardsArea");
    if (!modal || !area) return;

    const remaining = 3 - (state.loanCount || 0);
    info.innerText = `目前魂石：${state.gold} ｜ 當前欠款：${state.loanDebt || 0} 石 ｜ 剩餘可賒帳次數：${remaining}/3`;
    area.innerHTML = "";

    LOAN_SHARK_GOD_CARDS.forEach((card, idx) => {
        const div = document.createElement("div");
        div.className = "card legend god-card-loan";
        div.innerHTML = cardHtml(card) + `
            <div style="margin-top:8px;">
                <button class="btn" style="width:100%; background:#8b0000; border-color:#ff5252; font-size:12px;"
                    onclick="buyOrLoanGodCard(${idx}, true)">
                    ✍️ 賒帳保命（欠款 +${card.loanPrice} 石）
                </button>
            </div>
        `;
        area.appendChild(div);
    });

    modal.style.display = "flex";
}

function updateLoanDebtUI() {
    const row = document.getElementById("loanDebtRow");
    const val = document.getElementById("loanDebt");
    if (!row || !val) return;
    if ((state.loanDebt || 0) > 0) {
        row.style.display = "block";
        val.innerText = state.loanDebt;
    } else {
        row.style.display = "none";
    }
}

// 掛載到 render() 同步更新欠款顯示
(function hookRenderForLoanShark() {
    const tryHook = () => {
        if (typeof window.render === "function" && !window.render._loanHooked) {
            const _orig = window.render;
            window.render = function () {
                _orig.apply(this, arguments);
                updateLoanDebtUI();
            };
            window.render._loanHooked = true;
        }
    };
    tryHook();
    window.addEventListener("load", tryHook);
})();
// ==========================================
// 🎯 傷害飄字系統
// ==========================================
function showFloatingNumber(targetEl, amount, type) {
    if (!targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    if (!rect.width) return;
    const el = document.createElement('div');
    el.className = 'float-number float-' + type;
    const sym = { damage: '−', crit: '💥 −', heal: '+', block: '🛡 +', poison: '☠ −' }[type] || '';
    el.textContent = sym + Math.abs(amount);
    el.style.left = (rect.left + rect.width / 2) + 'px';
    el.style.top  = (rect.top + rect.height * 0.35) + 'px';
    document.body.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translate(-50%, -110px) scale(0.8)';
    }, 500);
    setTimeout(() => el.remove(), 1200);
}

function flashScreen(color, duration) {
    let el = document.getElementById('_screenFlash');
    if (!el) {
        el = document.createElement('div');
        el.id = '_screenFlash';
        el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99998;opacity:0;transition:opacity .12s ease;';
        document.body.appendChild(el);
    }
    el.style.background = color;
    void el.offsetWidth;
    el.style.opacity = '0.35';
    setTimeout(() => { el.style.opacity = '0'; }, duration || 200);
}
/* ============================================================
 * 📖 深淵新手教學系統 v2（AbyssGuide）
 * 放在 script.js 最末尾
 * ============================================================ */
const AbyssGuide = (() => {
  const KEY = 'abyss_tutorial_v2_done';

  const art = {
    job: `<svg viewBox="0 0 130 60" width="130" height="60">
      <circle cx="22" cy="30" r="16" fill="#2a1610" stroke="#facc15" stroke-width="2"/>
      <text x="22" y="36" text-anchor="middle" font-size="16">⚔️</text>
      <circle cx="65" cy="30" r="16" fill="#13192e" stroke="#38bdf8" stroke-width="2"/>
      <text x="65" y="36" text-anchor="middle" font-size="16">🔮</text>
      <circle cx="108" cy="30" r="16" fill="#1a1224" stroke="#c084fc" stroke-width="2"/>
      <text x="108" y="36" text-anchor="middle" font-size="16">🗡️</text></svg>`,
    map: `<svg viewBox="0 0 130 60" width="130" height="60">
      <rect x="6"  y="14" width="26" height="32" rx="6" fill="#2a1c14" stroke="#facc15" stroke-width="2"/>
      <text x="19" y="35" text-anchor="middle" font-size="14">⚔️</text>
      <rect x="38" y="14" width="26" height="32" rx="6" fill="#2a1c14" stroke="#a855f7" stroke-width="2"/>
      <text x="51" y="35" text-anchor="middle" font-size="14">👹</text>
      <rect x="70" y="14" width="26" height="32" rx="6" fill="#2a1c14" stroke="#4ade80" stroke-width="2"/>
      <text x="83" y="35" text-anchor="middle" font-size="14">🛒</text>
      <rect x="102" y="14" width="26" height="32" rx="6" fill="#2a1c14" stroke="#facc15" stroke-width="2"/>
      <text x="115" y="35" text-anchor="middle" font-size="14">📦</text></svg>`,
    battle: `<svg viewBox="0 0 130 60" width="130" height="60">
      <rect x="10" y="10" width="28" height="42" rx="5" fill="#1f140e" stroke="#38bdf8" stroke-width="2"/>
      <text x="24" y="36" text-anchor="middle" font-size="16">🎴</text>
      <rect x="46" y="10" width="28" height="42" rx="5" fill="#1f140e" stroke="#facc15" stroke-width="2"/>
      <text x="60" y="36" text-anchor="middle" font-size="16">🃏</text>
      <circle cx="105" cy="30" r="18" fill="#2b1212" stroke="#facc15" stroke-width="2"/>
      <text x="105" y="36" text-anchor="middle" font-size="16">🛡️</text></svg>`,
    deck: `<svg viewBox="0 0 130 60" width="130" height="60">
      <circle cx="22" cy="30" r="16" fill="#2a1e10" stroke="#facc15" stroke-width="2"/>
      <text x="22" y="36" text-anchor="middle" font-size="16">✨</text>
      <circle cx="65" cy="30" r="16" fill="#2a1e10" stroke="#fb923c" stroke-width="2"/>
      <text x="65" y="36" text-anchor="middle" font-size="16">💰</text>
      <circle cx="108" cy="30" r="16" fill="#2a1e10" stroke="#c084fc" stroke-width="2"/>
      <text x="108" y="36" text-anchor="middle" font-size="16">🎡</text></svg>`,
    equip: `<svg viewBox="0 0 130 60" width="130" height="60">
      <circle cx="22" cy="30" r="16" fill="#2a1e10" stroke="#facc15" stroke-width="2"/>
      <text x="22" y="36" text-anchor="middle" font-size="16">⚔️</text>
      <circle cx="65" cy="30" r="16" fill="#2a1e10" stroke="#38bdf8" stroke-width="2"/>
      <text x="65" y="36" text-anchor="middle" font-size="16">🧥</text>
      <circle cx="108" cy="30" r="16" fill="#2a1e10" stroke="#c084fc" stroke-width="2"/>
      <text x="108" y="36" text-anchor="middle" font-size="16">👟</text></svg>`
  };

  const STEPS = [
    {
      target: 'tour-job-section',
      title: '步驟 1／5：選擇職業與查看屬性',
      desc: '冒險前先選職業：<b>⚔️ 戰士</b>（高血量）、<b>🔮 法師</b>（多能量、多抽牌）、<b>🗡️ 刺客</b>（20% 暴擊）。左側上方可查看生命 ❤️、能量 ⚡、魂石 💰 與樓層 🏔️。',
      art: art.job
    },
    {
      target: 'tour-map-section',
      title: '步驟 2／5：點擊地圖節點探索',
      desc: '點擊「<b>🗺️ 深淵地圖</b>」上的節點前進：<b>⚔️ 戰鬥</b>、<b>👹 精英</b>、<b>🛒 商店</b>、<b>📦 寶箱</b>、<b>🔥 休息</b> 或 <b>❓ 事件</b>。清空全部節點後自動進入下一層。',
      art: art.map
    },
    {
      target: 'tour-battle-section',
      title: '步驟 3／5：出牌戰鬥與 QTE',
      desc: '戰鬥時點擊手牌施放技能，左上角藍色數字是能量消耗 ⚡。牌用完或想結束時按「<b>🔁 結束回合</b>」。敵人攻擊時會出現 QTE，按對可大幅減傷！',
      art: art.battle
    },
    {
      target: 'tour-deck-section',
      title: '步驟 4／5：強化牌組',
      desc: '擊敗敵人後可選一張獎勵卡。魂石可到「<b>✨ 抽卡</b>」解鎖新卡、「<b>💰 奸商</b>」高價購買、「<b>🎡 幸運轉盤</b>」試手氣。到第 5 層還會自動解鎖裝備系統！',
      art: art.deck
    },
    {
      target: 'equipmentBtn',
      title: '步驟 5／5：裝備與稀有度升級',
      desc: '裝備分武器、衣服、褲子、鞋子。用魂石可把裝備從 <b>普通 → 稀有 → 史詩 → 傳說 → 超級罕見</b> 逐步升級，屬性大幅提升；100 層後還能「神話突破」！',
      art: art.equip
    }
  ];

  let idx = 0;
  let open = false;

  const $ = id => document.getElementById(id);

  function clearHighlight() {
    document.querySelectorAll('.tut-highlight').forEach(el => el.classList.remove('tut-highlight'));
  }

  function paint() {
    if (!open) return;
    const step = STEPS[idx];
    if (!step) return finish();

    clearHighlight();
    const el = $(step.target);
    if (el) {
      el.classList.add('tut-highlight');
      try { el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
      catch (_) { el.scrollIntoView(); }
    }

    const tag = $('tutStepTag');
    if (tag) tag.textContent = `新手教學 ${idx + 1} / ${STEPS.length}`;

    const artEl = $('tutIllustration');
    if (artEl) artEl.innerHTML = step.art || '';

    const titleEl = $('tutTitle');
    if (titleEl) titleEl.textContent = step.title;

    const descEl = $('tutDesc');
    if (descEl) descEl.innerHTML = step.desc;

    const prevBtn = $('tutPrevBtn');
    if (prevBtn) prevBtn.style.visibility = idx === 0 ? 'hidden' : 'visible';

    const nextBtn = $('tutNextBtn');
    if (nextBtn) nextBtn.textContent = idx === STEPS.length - 1 ? '開始冒險 ✓' : '下一步 ▸';
  }

  function onKey(e) {
    if (!open) return;
    if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === 'Escape') { e.preventDefault(); finish(); }
  }

  function start(force = false) {
    if (open) return;
    if (!force && localStorage.getItem(KEY) === '1') return;
    idx = 0;
    open = true;
    const overlay = $('tutorialOverlay');
    if (overlay) overlay.style.display = 'flex';
    paint();
    document.addEventListener('keydown', onKey, true);
  }

  function next() {
    if (!open) return;
    idx++;
    if (idx >= STEPS.length) return finish();
    paint();
  }

  function prev() {
    if (!open) return;
    if (idx > 0) idx--;
    paint();
  }

  function finish() {
    if (!open) return;
    open = false;
    localStorage.setItem(KEY, '1');
    clearHighlight();
    const overlay = $('tutorialOverlay');
    if (overlay) overlay.style.display = 'none';
    document.removeEventListener('keydown', onKey, true);
  }

  function reset() {
    localStorage.removeItem(KEY);
    start(true);
  }

  // 首次載入自動啟動
  window.addEventListener('load', () => setTimeout(() => start(false), 600));

  return { start, next, prev, finish, reset };
})();
