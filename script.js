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
// ================= 完整遊戲資料庫 =================
const baseCardPool = [ {name:"打擊",type:"atk",dmg:6,cost:1,rarity:"common",desc:"造成6傷害"},{name:"防禦",type:"block",block:6,cost:1,rarity:"common",desc:"獲得6護甲"},{name:"集中",type:"energy",gain:1,draw:1,cost:0,rarity:"rare",once:true,desc:"+1能量 抽1張"},{name:"毒刃",type:"poison",dmg:5,poison:6,cost:1,rarity:"rare",desc:"造成5傷害並施加6中毒"},];
const existingExtraCardPool = [ {name:"重擊",type:"atk",dmg:14,cost:2,rarity:"rare",desc:"造成14傷害"},{name:"雙連擊",type:"multi",hits:2,dmg:5,cost:1,rarity:"rare",desc:"攻擊2次"},{name:"鐵壁",type:"block",block:16,cost:2,rarity:"rare",desc:"獲得16護甲"},{name:"破甲",type:"vul",vulnerable:2,cost:1,rarity:"epic",desc:"施加2層易傷"},{name:"狂怒",type:"buff",strength:2,cost:1,rarity:"epic",desc:"獲得2力量"},{name:"風暴斬",type:"multi",hits:4,dmg:4,cost:2,rarity:"epic",desc:"攻擊4次"},{name:"終焉",type:"atk",dmg:36,cost:3,rarity:"legend",desc:"造成36傷害"}];
const drawOnlyCardPool = [ {name:"連擊",type:"multi",hits:3,dmg:3,cost:1,rarity:"common",desc:"造成3傷害3次",price:45},{name:"戰意",type:"buff",strength:2,cost:1,rarity:"common",desc:"獲得2力量",price:50},{name:"毒爆",type:"poisonburst",cost:2,rarity:"rare",desc:"引爆所有中毒",price:55},{name:"終焉斬",type:"atk",dmg:40,cost:4,rarity:"epic",desc:"造成40傷害",price:60},{name:"時空扭曲",type:"energy",gain:3,draw:2,cost:0,rarity:"epic",desc:"+3能量並抽2張",price:80},{name:"深淵降臨",type:"percentdmg",percent:0.5,cost:5,rarity:"legend",desc:"造成敵人50%最大生命傷害",price:95},{name:"無限輪迴",type:"fullheal",cost:3,rarity:"legend",desc:"回滿生命並抽滿手牌",price:130},{name:"治癒術",type:"heal",heal:8,cost:1,rarity:"common",desc:"恢復8生命",price:35},{name:"盾擊",type:"atkblock",dmg:8,block:8,cost:1,rarity:"common",desc:"造成8傷害並獲得8護甲",price:40},{name:"吸血斬",type:"lifesteal",dmg:12,heal:6,cost:2,rarity:"rare",desc:"造成12傷害並恢復6生命",price:60},{name:"狂暴",type:"buff",strength:5,cost:2,rarity:"epic",desc:"獲得5力量",price:70},{name:"風暴連斬",type:"multi",hits:6,dmg:4,cost:3,rarity:"epic",desc:"攻擊6次",price:80},{name:"神之怒",type:"atk",dmg:100,cost:6,rarity:"legend",desc:"造成100傷害",price:85},{name:"滅世風暴",type:"multi",hits:10,dmg:8,cost:5,rarity:"legend",desc:"攻擊10次",price:120},{name:"聖光治療",type:"heal",heal:20,cost:2,rarity:"rare",desc:"恢復20生命",price:60},{name:"生命虹吸",type:"lifesteal",dmg:20,heal:10,cost:3,rarity:"epic",desc:"造成20傷害並恢復10生命",price:80},{name:"暴風劍雨",type:"multi",hits:12,dmg:5,cost:5,rarity:"legend",desc:"攻擊12次",price:140},{name:"審判之劍",type:"atk",dmg:150,cost:8,rarity:"legend",desc:"造成150傷害",price:160},{name:"奇蹟恢復",type:"fullheal",cost:4,rarity:"legend",desc:"完全恢復生命",price:180},{name:"超載魔力",type:"energy",gain:5,draw:3,cost:0,rarity:"legend",desc:"+5能量並抽3張",price:170},{name:"暗殺",type:"atkblock",dmg:888,block:100,cost:5,rarity:"mystery",desc:"造成8888傷害並獲得100護甲",price:400}];
const curseCardPool = [ { name:"疲勞詛咒", type:"curse", cost:0, rarity:"curse", desc:"每回合抽牌數 -1", effect:()=>{ state.drawReduce = (state.drawReduce || 0) + 1; log("😫 疲勞詛咒：每回合抽牌數 -1"); }, once:true }, { name:"脆弱詛咒", type:"curse", cost:0, rarity:"curse", desc:"每回合開始時受到 3 傷害", effect:()=>{ state.curseDamage = (state.curseDamage || 0) + 3; log("💔 脆弱詛咒：每回合受到 3 傷害"); }, once:true }, { name:"貪婪詛咒", type:"curse", cost:0, rarity:"curse", desc:"商店價格 +20%", effect:()=>{ state.shopDiscount = (state.shopDiscount || 1) * 1.2; log("💰 貪婪詛咒：商店價格 +20%"); }, once:true } ];
const hiddenCardPool = { paladin: [{name:"制裁",type:"atk",dmg:75,cost:3,rarity:"legend",desc:"造成75傷害並施加20易傷", vulnerable:20},{name:"聖光術",type:"heal",heal:60,cost:2,rarity:"legend",desc:"恢復60生命"}], ranger: [{name:"連射",type:"multi",hits:2,dmg:35,cost:2,rarity:"legend",desc:"造成35傷害2次"},{name:"陷阱",type:"debuff",cost:3,rarity:"legend",desc:"敵人下回合攻擊 -50%", effect:()=>{ if(state.enemy) state.enemy.nextTurnAtkMod = 0.5; log("🗡️ 陷阱生效，下回合敵人攻擊減半"); }}], vampire: [{name:"緋紅之噬",type:"lifesteal",dmg:80,heal:30,cost:3,rarity:"legend",desc:"造成80傷害並恢復30生命"},{name:"紅蓮解體",type:"atk",dmg:300,cost:9,rarity:"legend",desc:"造成300傷害"}] };
const relicPool = [ {name:"尖刺護甲",desc:"被攻擊時反傷20%",rarity:"common",weight:8,effect:(type,dmg)=>{if(type==="hit"&&state.enemy){let thorns=Math.max(1,Math.floor(dmg*0.2));state.enemy.hp-=thorns;log(`🩸 尖刺護甲反傷 ${thorns}`);}}}, {name:"遠古卷軸",desc:"每回合額外抽1張牌",rarity:"common",weight:8,turnStart:()=>draw(1)}, {name:"力量護符",desc:"永久獲得20力量",rarity:"common",weight:8,onGet:()=>{state.strength+=20;log("💪 力量護符 +20 力量");}}, {name:"生命水晶",desc:"最大生命+10",rarity:"common",weight:8,onGet:()=>{state.maxHp+=10;state.hp+=10;log("❤️ 最大生命 +10");}}, {name:"魔力核心",desc:"最大能量 +1",rarity:"rare",weight:3,onGet:()=>{state.maxEnergy++; log("✨ 最大能量 +1");},battleStart:()=>{}}, {name:"鮮血戒指",desc:"攻擊後恢復10生命",rarity:"rare",weight:3,effect:(type)=>{if(type==="attack"){heal(10);}}}, {name:"毒蛇雕像",desc:"每回合開始時對敵人施加30中毒",rarity:"rare",weight:3,turnStart:()=>{if(state.enemy){state.enemy.poison+=30;log("🐍 毒蛇雕像施加30中毒");}}}, {name:"幸運幣",desc:"商店價格降低10%",rarity:"rare",weight:3,onGet:()=>{state.shopDiscount=0.9;log("💰 商店價格 -10%");}}, {name:"龍心",desc:"最大生命+25",rarity:"epic",weight:1,onGet:()=>{state.maxHp+=25;state.hp+=25;log("❤️ 龍心 +25 最大生命");}}, {name:"風暴披風",desc:"每回合開始時獲得20護甲",rarity:"epic",weight:1,turnStart:()=>{state.block+=20;log("🌬️ 風暴披風 +20 護甲");}}, {name:"時間沙漏",desc:"每場戰鬥首回合 +2 能量",rarity:"epic",weight:1,battleStart:()=>{state.firstTurnBonusEnergy = (state.firstTurnBonusEnergy||0)+2;log("⏳ 首回合額外 +2 能量");}}, {name:"巨龍之心",desc:"每回合開始獲得 20 力量（戰鬥內）",rarity:"epic",weight:1,turnStart:()=>{state.tempStrength = (state.tempStrength||0)+20; log("🐉 巨龍之心：本回合力量 +20");}}, {name:"刺客斗篷",desc:"暴擊傷害提升至 2 倍",rarity:"epic",weight:1,onGet:()=>{state.critBonusMult=2; log("🗡️ 刺客斗篷：暴擊傷害變為 2 倍");}}, {name:"法師之眼",desc:"每回合額外抽 1 張牌（限一次）",rarity:"epic",weight:1,turnStart:()=>{state.extraDrawUsed=false; log("👁️ 法師之眼：本回合可額外抽一張牌");}}, {name:"聖騎士徽章",desc:"每回合開始時恢復 30 生命",rarity:"epic",weight:1,turnStart:()=>{heal(30); log("🛡️ 聖騎士徽章：恢復 30 生命");}}, {name:"吸血鬼之牙",desc:"吸血比例 +10%",rarity:"epic",weight:1,onGet:()=>{state.vampireHealBonus=(state.vampireHealBonus||0)+0.1; log("🦇 吸血鬼之牙：吸血比例增加 10%");}} ];

// ========= 稀有度裝備系統 =========
const RARITY = { common:0, rare:1, epic:2, legend:3 ,mystery:4 };
const RARITY_NAME = ["普通","稀有","史詩","傳說","超級罕見"];
const RARITY_COST = [0, 5000, 8000, 10000];
const EQUIP_STATS = {
    weapon: { strength: [60, 150, 300, 500] },
    armor:  { maxHp: [100, 200, 350, 550] },
    pants:  { maxHp: [50, 100, 180, 300] },
    boots:  { strength: [2, 8, 18, 35] }
};
function getEquipStatsByRarity(slot, rarityIndex){
    let stat = EQUIP_STATS[slot];
    if(!stat) return {};
    let result = {};
    if(stat.strength) result.strength = stat.strength[rarityIndex];
    if(stat.maxHp) result.maxHp = stat.maxHp[rarityIndex];
    return result;
}
function getUpgradeCost(currentRarity){ if(currentRarity >= 3) return -1; return RARITY_COST[currentRarity+1]; }
function upgradeEquipmentRarity(slot){
    if(!state.equipmentUnlocked){ log("裝備系統未解鎖"); return false; }
    let equip = state.equipment[slot];
    if(!equip){ log(`尚未購買${slot}裝備`); return false; }
    let currentIdx = equip.rarity;
    if(currentIdx >= 3){ log("已達傳說品質，無法再升級"); return false; }
    let cost = getUpgradeCost(currentIdx);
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
    if(state.equipmentUnlocked){ log("裝備已解鎖"); return; }
    if(state.floor < 100){ log("需要達到 100 層才能解鎖裝備"); return; }
    if(state.gold < 5000){ log("魂石不足 5000"); return; }
    state.gold -= 5000;
    state.equipmentUnlocked = true;
    log("🔓 裝備系統已解鎖！現在可以購買裝備並用魂石提升稀有度（普通→稀有5000石→史詩8000石→傳說10000石）");
    render();
    if(document.getElementById("equipmentModal").style.display === "flex") renderEquipmentModal();
}
function openEquipmentModal(){
    if(!state.equipmentUnlocked){
        let container = document.getElementById("equipmentSlots");
        container.innerHTML = `<div style="text-align:center; padding:20px;"><p>🔒 裝備系統尚未解鎖</p><p>需要達到 100 層並花費 5000 魂石</p><button class="btn" onclick="unlockEquipment(); closeEquipmentModal();">立即解鎖 (5000石)</button><button class="btn" onclick="closeEquipmentModal()">取消</button></div>`;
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
            } else {
                upgradeBtn = `<button class="btn" disabled>⭐ 已傳說</button>`;
            }
        }
        let buyOrUnequip = "";
        if(has){
            buyOrUnequip = `<button class="btn" onclick="unequipItem('${slot}'); closeEquipmentModal();">卸下</button>`;
        } else {
            buyOrUnequip = `<button class="btn" onclick="purchaseEquipment('${slot}'); closeEquipmentModal();">購買 (1000石)</button>`;
        }
        let name = has ? `${equip.name} (${rarityName})` : (slot==="weapon"?"⚔️武器":slot==="armor"?"🧥衣服":slot==="pants"?"👖褲子":"👟鞋子");
        let rarityColor = has ? (rarityIdx===0?"#9ca3af":rarityIdx===1?"#3b82f6":rarityIdx===2?"#c026d3":"#facc15") : "#aaa";
        html += `<div class="slot-item"><div class="slot-name" style="color:${rarityColor};">${name}</div><div class="slot-stats">${statsText || "無屬性"}</div><div class="slot-rarity">${has?`稀有度：${rarityName}`:"未購買"}</div><div style="display:flex; gap:8px; margin-top:8px;">${buyOrUnequip} ${upgradeBtn}</div></div>`;
    }
    container.innerHTML = html;
}

// ================= 遊戲核心狀態 =================
let state = {
playerName: "勇者",
hp:80,maxHp:80,energy:3,maxEnergy:3,block:0,gold:60,floor:1,job:"warrior",strength:0,poison:0,
deck:[],hand:[],discard:[],enemy:null,map:[],relics:[],inBattle:false,usedOnceCards:[],unlockedCardNames:[],
ownedCardNames:[],
shopDiscount:1,evolutionPoints:0,evolved:false,permanentStrength:0,gameStarted:false,
firstTurnBonusEnergy:0,firstTurnOfBattle:true,rangerFirstAttackFree:false,
vampireHealRatio:0.4,tempStrength:0,extraDrawUsed:false,critBonusMult:1.5,vampireHealBonus:0,
drawReduce:0,curseDamage:0,equipmentUnlocked:false,equipment:{ weapon: null, armor: null, pants: null, boots: null },
blackMarketCards: null,
shopCards: null,
};

// 🆕 更新玩家名字
function updatePlayerName(newName) {
    state.playerName = newName.trim() || "勇者";
    saveGame();
}

// 辅助函数
function copyCardFromPool(pool,name){ let c=pool.find(x=>x.name===name); return JSON.parse(JSON.stringify(c)); }
function copyCard(card){ return JSON.parse(JSON.stringify(card)); }
function shuffle(arr){ let a=[...arr]; for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
function log(text){ let div=document.createElement("div");div.innerHTML=text;document.getElementById("log").prepend(div);while(document.getElementById("log").children.length>80) document.getElementById("log").removeChild(document.getElementById("log").lastChild); }
function heal(v){ state.hp=Math.min(state.maxHp,state.hp+v); }
function getNormalCards(){ return [...baseCardPool, ...existingExtraCardPool]; }
function getUnlockedCardObjects(){ return state.unlockedCardNames.map(name=>{let card=drawOnlyCardPool.find(c=>c.name===name); if(card) return copyCard(card); return null;}).filter(c=>c!==null); }
function getInitialDeck(){ let deck=[]; for(let i=0;i<5;i++) deck.push(copyCardFromPool(baseCardPool,"打擊")); for(let i=0;i<5;i++) deck.push(copyCardFromPool(baseCardPool,"防禦")); if(state.job==="mage") deck.push(copyCardFromPool(baseCardPool,"集中")); if(state.job==="assassin") deck.push(copyCardFromPool(baseCardPool,"毒刃")); if(state.job==="paladin"){ deck.push(copyCard(hiddenCardPool.paladin[0])); deck.push(copyCard(hiddenCardPool.paladin[1]));} else if(state.job==="ranger"){ deck.push(copyCard(hiddenCardPool.ranger[0])); deck.push(copyCard(hiddenCardPool.ranger[1]));} else if(state.job==="vampire"){ deck.push(copyCard(hiddenCardPool.vampire[0])); deck.push(copyCard(hiddenCardPool.vampire[1]));} return shuffle(deck); }
function getBaseJobStats(){ let baseHp=100, baseEnergy=4; if(state.job==="warrior"){ baseHp=120; baseEnergy=4; } else if(state.job==="mage"){ baseHp=100; baseEnergy=5; } else if(state.job==="assassin"){ baseHp=100; baseEnergy=4; } else if(state.job==="paladin"){ baseHp=150; baseEnergy=4; } else if(state.job==="ranger"){ baseHp=120; baseEnergy=4; } else if(state.job==="vampire"){ baseHp=130; baseEnergy=5; } return {baseHp, baseEnergy}; }
function applyEvolution(){ let {baseHp, baseEnergy}=getBaseJobStats(); if(state.evolved){ switch(state.job){ case "warrior": baseHp=350; baseEnergy=7; break; case "mage": baseHp=250; baseEnergy=8; break; case "assassin": baseHp=300; baseEnergy=4; break; case "paladin": baseHp=400; baseEnergy=4; break; case "ranger": baseHp=350; baseEnergy=4; break; case "vampire": baseHp=350; baseEnergy=5; break; } } return {baseHp,baseEnergy}; }
function setJob(job,keepProgress=false){ if(!keepProgress && state.gameStarted && !(job==="paladin"||job==="ranger"||job==="vampire")){ log("❌ 遊戲已開始，無法更換基礎職業！"); return; } state.job=job; if(!keepProgress){ state.evolved=false; state.evolutionPoints=0; state.permanentStrength=0; state.strength=0; state.relics=[]; state.unlockedCardNames=[]; state.shopDiscount=1; let {baseHp,baseEnergy}=getBaseJobStats(); state.maxHp=baseHp; state.maxEnergy=baseEnergy; state.hp=state.maxHp; state.energy=state.maxEnergy; state.block=0; state.poison=0; state.deck=getInitialDeck(); state.hand=[]; state.discard=[]; state.drawReduce=0; state.curseDamage=0; state.equipmentUnlocked=false; state.equipment={ weapon: null, armor: null, pants: null, boots: null }; state.blackMarketCards=null; state.shopCards=null; }else{ let {baseHp,baseEnergy}=getBaseJobStats(); state.maxHp=Math.max(state.maxHp,baseHp); state.maxEnergy=Math.max(state.maxEnergy,baseEnergy); state.hp=Math.min(state.hp,state.maxHp); state.energy=Math.min(state.energy,state.maxEnergy); let newCards=[]; if(job==="paladin") newCards=hiddenCardPool.paladin; else if(job==="ranger") newCards=hiddenCardPool.ranger; else if(job==="vampire") newCards=hiddenCardPool.vampire; for(let card of newCards) if(!state.deck.some(c=>c.name===card.name)) state.deck.push(copyCard(card)); state.rangerFirstAttackFree=false; } generateMap(); render(); log(`🎭 切換職業：${job}${keepProgress?"（保留進度）":""}`); }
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
}
function dealDamage(dmg) {
    let isCrit = false;
    if (state.job === "assassin" && Math.random() < 0.2) {
        dmg = Math.floor(dmg * state.critBonusMult);
        isCrit = true;
    }
    if (state.enemy.vulnerable > 0) {
        dmg = Math.floor(dmg * 1.5);
        state.enemy.vulnerable--;   // ✅ 每次觸發易傷後消耗 1 層
        log(`💥 易傷觸發！傷害 x1.5，剩餘 ${state.enemy.vulnerable} 層`);
    }
    state.enemy.hp -= dmg;
    log(`⚔️ 造成 ${dmg} 傷害${isCrit ? " 暴擊" : ""}`);
    for (let r of state.relics) if (r.effect) r.effect("attack");
    let enemyDiv = document.getElementById("enemyBox");
    if (enemyDiv) {
        enemyDiv.classList.add("damage");
        setTimeout(() => {
            enemyDiv.classList.remove("damage");
        }, 180);
    }
}function playCard(i){ if(!state.enemy) return; let card=state.hand[i]; if(!card) return; let energyCost=card.cost; if(state.job==="ranger" && card.type==="atk" && !state.rangerFirstAttackFree){ energyCost=0; state.rangerFirstAttackFree=true; log("🏹 遊俠被動：首次攻擊不消耗能量"); }     // ⭐ 战术调整：本回合首次攻击免费（模块2）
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
    dealDamage(atkDmg); if(card.vulnerable) state.enemy.vulnerable+=card.vulnerable; break; case "block": state.block+=card.block; log(`🛡️ 獲得 ${card.block} 護甲`); break; case "poison": let poisonDmg=card.dmg+state.strength+state.tempStrength; dealDamage(poisonDmg); state.enemy.poison+=card.poison; log(`☠️ 敵人中毒 ${card.poison}`); break; case "multi": let multiBase=card.dmg+state.strength+state.tempStrength; for(let x=0;x<card.hits;x++) dealDamage(multiBase); break; case "energy": state.energy+=card.gain; draw(card.draw); log(`⚡ +${card.gain} 能量`); break; case "vul": state.enemy.vulnerable+=card.vulnerable; log(`💥 敵人易傷 ${card.vulnerable}`); break; case "buff": state.strength+=card.strength; log(`💪 力量 +${card.strength}`); break; case "poisonburst": let dmg=(state.enemy.poison||0)*3; state.enemy.hp-=dmg; state.enemy.poison=0; log(`💣 毒爆造成 ${dmg} 傷害，中毒清除`); break; case "percentdmg": let percentDmg=Math.floor(state.enemy.maxHp*card.percent); state.enemy.hp-=percentDmg; log(`🌑 深淵降臨造成 ${percentDmg} 傷害`); break; case "fullheal": state.hp=state.maxHp; log(`❤️ 生命已回滿`); let targetHandSize=10; while(state.hand.length<targetHandSize && (state.deck.length>0||state.discard.length>0)) draw(1); log(`🃏 抽滿手牌`); break; case "lifesteal": dealDamage(card.dmg+state.strength+state.tempStrength); heal(card.heal); log(`🩸 恢復 ${card.heal} HP`); break; case "heal": heal(card.heal); log(`❤️ 恢復 ${card.heal} HP`); break; case "atkblock": let abDmg=card.dmg+state.strength+state.tempStrength; dealDamage(abDmg); state.block+=card.block; log(`🛡️ 獲得 ${card.block} 護甲`); break; case "debuff": if(card.effect) card.effect(); break; } if(state.job==="vampire" && (card.type==="atk"||card.type==="multi") && card.type!=="lifesteal"){ let totalDamage=0; if(card.type==="atk") totalDamage=card.dmg+state.strength+state.tempStrength; if(card.type==="multi") totalDamage=(card.dmg+state.strength+state.tempStrength)*card.hits; let healAmount=Math.floor(totalDamage*(state.vampireHealRatio+(state.vampireHealBonus||0))); heal(healAmount); log(`🩸 吸血鬼被動：吸血 ${healAmount}`); } state.discard.push(card); if(state.enemy && state.enemy.hp<=0){ victory(); return; } render(); }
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

    if (state.hp <= 0) {
        die();
        return;
    }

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
function cardHtml(card){ return `<div class="energy">${card.cost}</div><div><div style="font-size:18px;font-weight:bold">${card.name}</div><div class="small">${rarityText(card.rarity)}</div></div><div><div style="margin-top:10px">${card.desc}</div></div>`; }
function rarityText(r){ if(r==="common") return "普通"; if(r==="rare") return "稀有"; if(r==="epic") return "史詩"; if(r==="legend") return "傳說"; if(r==="mystery") return "超級罕見"; return ""; }
function getCardTooltip(card){ let lines=[`${card.name} (${rarityText(card.rarity)})`,`費用: ${card.cost}`]; if(card.dmg) lines.push(`傷害: ${card.dmg}`); if(card.block) lines.push(`護甲: ${card.block}`); if(card.heal) lines.push(`治療: ${card.heal}`); if(card.hits) lines.push(`攻擊次數: ${card.hits}`); if(card.poison) lines.push(`中毒: ${card.poison}`); if(card.strength) lines.push(`力量: ${card.strength}`); if(card.gain) lines.push(`獲得能量: ${card.gain}`); if(card.draw) lines.push(`抽牌: ${card.draw}`); lines.push(card.desc); return lines.join("\n"); }
function die(){
    log("💀 你死亡了");
    state.floor=1;
    state.gold=60;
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
// 转盘（战斗中禁用）
let wheelCanvas, wheelCtx, wheelSegments=[], isSpinning=false, spinAnimationId, spinStartTime, spinDuration=2000, spinStartAngle, spinTargetAngle, spinCurrentAngle;
function drawWheel(angleRad){ if(!wheelCtx) return; const w=wheelCanvas.width, h=wheelCanvas.height, cx=w/2, cy=h/2, radius=w/2-12; wheelCtx.clearRect(0,0,w,h); const segCount=wheelSegments.length; if(segCount===0) return; const angleStep=Math.PI*2/segCount; for(let i=0;i<segCount;i++){ const start=i*angleStep+angleRad, end=(i+1)*angleStep+angleRad; wheelCtx.beginPath(); wheelCtx.moveTo(cx,cy); wheelCtx.arc(cx,cy,radius,start,end); wheelCtx.closePath(); wheelCtx.fillStyle=i%2===0?'#2a3a2a':'#1a2a1a'; wheelCtx.fill(); wheelCtx.save(); wheelCtx.translate(cx,cy); wheelCtx.rotate(start+angleStep/2); wheelCtx.textAlign="center"; wheelCtx.textBaseline="middle"; wheelCtx.font="bold 18px 'Segoe UI','Noto Sans TC'"; wheelCtx.fillStyle="#ffffff"; let name=wheelSegments[i].name; if(name.length>6) name=name.slice(0,5)+"…"; wheelCtx.fillText(name,radius*0.68,0); wheelCtx.restore(); wheelCtx.beginPath(); wheelCtx.moveTo(cx,cy); wheelCtx.arc(cx,cy,radius,start,end); wheelCtx.lineTo(cx,cy); wheelCtx.strokeStyle="#2dff7a"; wheelCtx.lineWidth=2; wheelCtx.stroke(); } wheelCtx.beginPath(); wheelCtx.arc(cx,cy,24,0,Math.PI*2); wheelCtx.fillStyle="#1a2a1a"; wheelCtx.fill(); wheelCtx.strokeStyle="#2dff7a"; wheelCtx.lineWidth=3; wheelCtx.stroke(); }
function initWheelSegments(){ let pool=[...getNormalCards(),...getUnlockedCardObjects()]; if(pool.length===0) return []; let segments=[]; let shuffled=shuffle([...pool]); for(let i=0;i<8 && i<shuffled.length;i++) segments.push(shuffled[i]); while(segments.length<8) segments.push(segments[0]); return shuffle(segments); }
function openWheelModal(){ if(state.inBattle){ log("⚔️ 戰鬥中無法使用轉盤！"); return; } if(state.gold<60){ log("💰 魂石不足 60"); return; } wheelSegments=initWheelSegments(); spinCurrentAngle=0; if(wheelCanvas) drawWheel(0); document.getElementById("wheelResultText").innerHTML=""; document.getElementById("wheelModal").style.display="flex"; const spinBtn=document.getElementById("wheelSpinBtn"); if(spinBtn) spinBtn.disabled=false; }
function closeWheelModal(){ document.getElementById("wheelModal").style.display="none"; if(isSpinning){ cancelAnimationFrame(spinAnimationId); isSpinning=false; } }
function startWheel(){ if(isSpinning) return; if(state.gold<60){ log("💰 魂石不足 60"); closeWheelModal(); return; } state.gold-=60; render(); wheelSegments=initWheelSegments(); spinCurrentAngle=0; drawWheel(0); const rounds=5+Math.random()*5, targetAngleDelta=Math.PI*2*rounds, extraRandom=Math.random()*Math.PI*2; const targetAngle=spinCurrentAngle+targetAngleDelta+extraRandom; spinStartAngle=spinCurrentAngle; spinTargetAngle=targetAngle; spinStartTime=performance.now(); isSpinning=true; const spinBtn=document.getElementById("wheelSpinBtn"); if(spinBtn) spinBtn.disabled=true; function animateSpin(now){ let t=Math.min(1,(now-spinStartTime)/spinDuration); const ease=1-Math.pow(1-t,3); const newAngle=spinStartAngle+(spinTargetAngle-spinStartAngle)*ease; spinCurrentAngle=newAngle; drawWheel(newAngle); if(t<1){ spinAnimationId=requestAnimationFrame(animateSpin); } else{ const finalAngle=spinCurrentAngle%(Math.PI*2); let pointerAngle=(Math.PI*3/2)%(Math.PI*2); let diff=pointerAngle-finalAngle; if(diff<0) diff+=Math.PI*2; const segCount=wheelSegments.length, angleStep=Math.PI*2/segCount; let segIndex=Math.floor(diff/angleStep)%segCount; const wonCard=wheelSegments[segIndex]; state.deck.push(copyCard(wonCard)); log(`🎡 轉盤獲得：${wonCard.name}（${rarityText(wonCard.rarity)}），已加入牌組`); document.getElementById("wheelResultText").innerHTML=`獲得：${wonCard.name}`; isSpinning=false; if(spinBtn) spinBtn.disabled=false; render(); } } spinAnimationId=requestAnimationFrame(animateSpin); }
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
