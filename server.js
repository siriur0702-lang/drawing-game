'use strict';
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' }, maxHttpBufferSize: 4e6, pingInterval: 25000, pingTimeout: 20000 });
app.use(express.static(path.join(__dirname, 'public')));

// ═══════════════════════════════════════════════════════════════
//  詞庫  { emoji, words: [{w, d, syn}] }  d=1易 2中 3難
// ═══════════════════════════════════════════════════════════════
const BUILTIN = {
  '動物': { emoji:'🐾', words:[
    {w:'狗',d:1,syn:['小狗','犬']},{w:'貓',d:1,syn:['小貓']},{w:'魚',d:1},{w:'鳥',d:1},
    {w:'兔子',d:1,syn:['兔']},{w:'熊貓',d:1,syn:['貓熊']},{w:'大象',d:1},{w:'老虎',d:1},
    {w:'獅子',d:1},{w:'猴子',d:1},{w:'蛇',d:1},{w:'青蛙',d:1},{w:'蝴蝶',d:2},
    {w:'螃蟹',d:2},{w:'海豚',d:2},{w:'鯨魚',d:2,syn:['鯨']},{w:'企鵝',d:2},
    {w:'無尾熊',d:2},{w:'長頸鹿',d:2},{w:'斑馬',d:2},{w:'烏龜',d:2},{w:'蜘蛛',d:2},
    {w:'蜜蜂',d:2},{w:'螞蟻',d:2},{w:'蜥蜴',d:2},{w:'鱷魚',d:2},{w:'鸚鵡',d:2},
    {w:'貓頭鷹',d:3},{w:'松鼠',d:2},{w:'狐狸',d:2},{w:'狼',d:2},{w:'熊',d:1},
    {w:'鹿',d:2},{w:'犀牛',d:3},{w:'河馬',d:2},{w:'羊',d:1},{w:'牛',d:1},
    {w:'豬',d:1},{w:'雞',d:1},{w:'鴨',d:1},{w:'孔雀',d:2},{w:'老鷹',d:2},
    {w:'海豹',d:2},{w:'海馬',d:2},{w:'章魚',d:2},{w:'水母',d:2},{w:'龍蝦',d:2},
    {w:'飛魚',d:3},{w:'變色龍',d:3},{w:'羊駝',d:3,syn:['草泥馬']},{w:'穿山甲',d:3},
    // 新增
    {w:'天鵝',d:1},{w:'鴿子',d:1},{w:'麻雀',d:1},{w:'燕子',d:2},{w:'蝸牛',d:1},
    {w:'袋鼠',d:1},{w:'駱駝',d:1},{w:'刺蝟',d:2},{w:'火烈鳥',d:2},{w:'浣熊',d:2},
    {w:'大猩猩',d:2},{w:'蜻蜓',d:2},{w:'蝙蝠',d:2},{w:'海獺',d:2},{w:'土撥鼠',d:2},
    {w:'金魚',d:1},{w:'錦鯉',d:2},{w:'蚯蚓',d:1},{w:'壁虎',d:2},{w:'烏鴉',d:2},
    {w:'仙鶴',d:2,syn:['鶴']},{w:'黑熊',d:2},{w:'北極熊',d:2},{w:'水牛',d:1},
  ]},
  '食物': { emoji:'🍔', words:[
    {w:'披薩',d:1,syn:['比薩']},{w:'漢堡',d:1},{w:'壽司',d:1},{w:'拉麵',d:1},
    {w:'火鍋',d:1},{w:'炒飯',d:1},{w:'冰淇淋',d:1,syn:['冰激凌']},{w:'蛋糕',d:1},
    {w:'巧克力',d:1},{w:'草莓',d:1},{w:'西瓜',d:1},{w:'香蕉',d:1},{w:'蘋果',d:1},
    {w:'葡萄',d:1},{w:'番茄',d:1,syn:['蕃茄','西紅柿']},{w:'紅蘿蔔',d:1,syn:['胡蘿蔔']},
    {w:'花椰菜',d:2,syn:['花菜']},{w:'珍珠奶茶',d:1,syn:['珍奶','波霸奶茶']},
    {w:'可樂',d:1},{w:'咖啡',d:1},{w:'麵包',d:1},{w:'牛排',d:1},{w:'炸雞',d:1},
    {w:'薯條',d:1},{w:'三明治',d:1,syn:['三文治']},{w:'沙拉',d:1},
    {w:'起司',d:1,syn:['乾酪','起士']},{w:'布丁',d:1},{w:'甜甜圈',d:2},
    {w:'泡芙',d:2},{w:'馬卡龍',d:2},{w:'鬆餅',d:1},{w:'泡麵',d:1},{w:'雞腿',d:1},
    {w:'茶葉蛋',d:1},{w:'豆腐',d:1},{w:'豆漿',d:1},{w:'饅頭',d:1},{w:'包子',d:1},
    {w:'餃子',d:1,syn:['水餃']},{w:'小籠包',d:1},{w:'春捲',d:2,syn:['春卷']},
    {w:'地瓜',d:1,syn:['番薯']},{w:'玉米',d:1},{w:'香腸',d:1},{w:'培根',d:1},
    {w:'蝦子',d:1},{w:'排骨',d:1},{w:'豬血糕',d:2},{w:'臭豆腐',d:1},
    // 新增
    {w:'湯圓',d:1},{w:'月餅',d:1},{w:'粽子',d:1},{w:'鳳梨',d:1},{w:'芒果',d:1},
    {w:'木瓜',d:1},{w:'椰子',d:1},{w:'荔枝',d:2},{w:'火龍果',d:2},{w:'榴槤',d:2},
    {w:'奇異果',d:2},{w:'藍莓',d:2},{w:'雞蛋',d:1},{w:'吐司',d:1},{w:'果凍',d:1},
    {w:'棉花糖',d:1},{w:'爆米花',d:1},{w:'芋頭',d:1},{w:'花生',d:1},{w:'鍋貼',d:1},
    {w:'煎餃',d:1},{w:'燒賣',d:2},{w:'叉燒包',d:2},{w:'蛋撻',d:1},{w:'牛軋糖',d:2},
    {w:'芭樂',d:1},{w:'蓮霧',d:2},{w:'楊桃',d:2},{w:'百香果',d:2},{w:'石榴',d:2},
  ]},
  '台灣小吃': { emoji:'🍜', words:[
    {w:'滷肉飯',d:1},{w:'蚵仔煎',d:1},{w:'牛肉麵',d:1},{w:'臭豆腐',d:1},
    {w:'鹹酥雞',d:1},{w:'蚵仔麵線',d:1,syn:['麵線']},{w:'花枝羹',d:2},
    {w:'潤餅',d:2},{w:'割包',d:2},{w:'蘿蔔糕',d:2,syn:['菜頭粿']},{w:'米糕',d:2},
    {w:'甜不辣',d:2,syn:['關東煮']},{w:'棺材板',d:2},{w:'大腸麵線',d:1},
    {w:'肉圓',d:1,syn:['肉丸']},{w:'碗粿',d:2},{w:'筒仔米糕',d:2},{w:'赤肉羹',d:2},
    {w:'蝦仁飯',d:2},{w:'涼麵',d:1},{w:'炒米粉',d:2},{w:'蛋餅',d:1},
    {w:'麻辣鍋',d:2},{w:'三杯雞',d:2},{w:'薑母鴨',d:2},{w:'羊肉爐',d:2},
    {w:'豆花',d:1},{w:'愛玉',d:2},{w:'仙草凍',d:2},{w:'粉圓',d:2},
    {w:'糖葫蘆',d:2},{w:'車輪餅',d:2},{w:'雞蛋糕',d:1},{w:'雞排',d:1},
    {w:'大雞排',d:1},{w:'珍珠奶茶',d:1,syn:['珍奶']},{w:'鐵蛋',d:2},
    {w:'蚵嗲',d:3},{w:'芋圓',d:2},{w:'地瓜球',d:2},{w:'炸芋頭',d:2},
    {w:'蔥油餅',d:1},{w:'胡椒餅',d:2},{w:'鹽水意麵',d:2},{w:'擔仔麵',d:2},
    {w:'虱目魚粥',d:2},{w:'石鍋拌飯',d:2},{w:'葱抓餅',d:2},{w:'紅豆餅',d:1},
    // 新增
    {w:'花生湯',d:1},{w:'木瓜牛奶',d:1},{w:'甘蔗汁',d:2},{w:'烤玉米',d:1},
    {w:'炸花枝',d:2},{w:'魚丸湯',d:1},{w:'貢丸湯',d:1},{w:'豬腳飯',d:1},
    {w:'炸春捲',d:1},{w:'鳳梨酥',d:1},{w:'牛舌餅',d:2},{w:'麻糬',d:1},
    {w:'湯包',d:1},{w:'炒花枝',d:2},{w:'蛤蜊湯',d:2},{w:'烤香腸',d:1},
  ]},
  '日常用品': { emoji:'🏠', words:[
    {w:'手機',d:1,syn:['行動電話']},{w:'電腦',d:1},{w:'電視',d:1,syn:['電視機']},
    {w:'冰箱',d:1},{w:'洗衣機',d:1},{w:'吹風機',d:1},{w:'雨傘',d:1},
    {w:'眼鏡',d:1},{w:'帽子',d:1},{w:'書包',d:1},{w:'剪刀',d:1},{w:'鑰匙',d:1},
    {w:'錢包',d:1},{w:'鬧鐘',d:1},{w:'枕頭',d:1},{w:'牙刷',d:1},{w:'梳子',d:1},
    {w:'鏡子',d:1},{w:'燈泡',d:1},{w:'電池',d:1},{w:'鉛筆',d:1},
    {w:'橡皮擦',d:1,syn:['橡皮']},{w:'膠帶',d:1},{w:'相機',d:1},{w:'耳機',d:1},
    {w:'充電器',d:1},{w:'保溫杯',d:1},{w:'毛巾',d:1},{w:'肥皂',d:1},
    {w:'拖把',d:1},{w:'掃把',d:1,syn:['掃帚']},{w:'垃圾桶',d:1},{w:'鍋子',d:1},
    {w:'碗',d:1},{w:'筷子',d:1},{w:'湯匙',d:1},{w:'叉子',d:1},{w:'微波爐',d:2},
    {w:'烤箱',d:1},{w:'電鍋',d:1},{w:'熱水壺',d:1},{w:'榨汁機',d:2},
    {w:'體溫計',d:2},{w:'望遠鏡',d:2},{w:'雨衣',d:1},{w:'購物袋',d:1},
    {w:'衛生紙',d:1},{w:'洗碗精',d:1},{w:'夾子',d:1},{w:'訂書機',d:2},
    // 新增
    {w:'書',d:1},{w:'原子筆',d:1},{w:'蠟燭',d:1},{w:'打火機',d:2},{w:'便利貼',d:1},
    {w:'行李箱',d:1},{w:'安全帽',d:1},{w:'拖鞋',d:1},{w:'地球儀',d:2},{w:'溫度計',d:2},
    {w:'急救箱',d:2},{w:'花盆',d:1},{w:'澆花器',d:2},{w:'電風扇',d:1},{w:'冷氣',d:1},
    {w:'洗手台',d:2},{w:'馬桶',d:1},{w:'樓梯',d:1},{w:'電梯',d:2},{w:'信箱',d:1},
    {w:'時鐘',d:1},{w:'日曆',d:1},{w:'風扇',d:1},{w:'椅子',d:1},{w:'桌子',d:1},
    {w:'書架',d:2},{w:'床',d:1},{w:'沙發',d:1},{w:'窗戶',d:1},{w:'門',d:1},
  ]},
  '職業': { emoji:'👷', words:[
    {w:'醫生',d:1,syn:['大夫','醫師']},{w:'護士',d:1,syn:['護理師']},
    {w:'老師',d:1,syn:['教師']},{w:'廚師',d:1},{w:'消防員',d:1},{w:'警察',d:1},
    {w:'工程師',d:1},{w:'歌手',d:1},{w:'演員',d:1},{w:'農夫',d:1,syn:['農民']},
    {w:'漁夫',d:1,syn:['漁民']},{w:'飛行員',d:2,syn:['機師']},
    {w:'太空人',d:2,syn:['宇航員']},{w:'魔術師',d:2},{w:'法官',d:2},
    {w:'律師',d:2},{w:'記者',d:2},{w:'攝影師',d:2},{w:'設計師',d:2},
    {w:'建築師',d:2},{w:'清潔工',d:1},{w:'快遞員',d:1},{w:'理髮師',d:2},
    {w:'牙醫',d:1},{w:'獸醫',d:2},{w:'水電工',d:1},{w:'畫家',d:1},
    {w:'作家',d:2},{w:'麵包師',d:1},{w:'調酒師',d:2},{w:'外科醫師',d:2},
  ]},
  '運動': { emoji:'⚽', words:[
    {w:'足球',d:1},{w:'籃球',d:1},{w:'棒球',d:1},{w:'網球',d:1},{w:'游泳',d:1},
    {w:'滑雪',d:2},{w:'衝浪',d:2},{w:'跆拳道',d:2},{w:'體操',d:2},{w:'跑步',d:1},
    {w:'跳繩',d:1},{w:'舉重',d:2},{w:'射箭',d:2},{w:'高爾夫',d:2},{w:'保齡球',d:2},
    {w:'桌球',d:1,syn:['乒乓球']},{w:'羽球',d:1,syn:['羽毛球']},{w:'排球',d:1},
    {w:'橄欖球',d:2},{w:'拳擊',d:2},{w:'柔道',d:2},{w:'溜冰',d:2,syn:['滑冰']},
    {w:'滑板',d:2},{w:'攀岩',d:2},{w:'腳踏車',d:1,syn:['單車','自行車']},
    {w:'馬術',d:3},{w:'划船',d:2},{w:'跳水',d:2},{w:'撐竿跳',d:3},
    {w:'鐵人三項',d:3},{w:'射擊',d:2},
    // 新增
    {w:'瑜伽',d:2},{w:'伏地挺身',d:2},{w:'仰臥起坐',d:2},{w:'跳高',d:2},{w:'跳遠',d:2},
    {w:'馬拉松',d:2},{w:'空手道',d:2},{w:'相撲',d:1},{w:'擊劍',d:2},{w:'呼拉圈',d:1},
    {w:'飛盤',d:1},{w:'躲避球',d:2},{w:'壘球',d:2},{w:'風箏',d:1},{w:'陀螺',d:1},
    {w:'彈珠',d:1},{w:'跳房子',d:2},{w:'拔河',d:1},{w:'角力',d:2},{w:'水上摩托車',d:2},
    {w:'滑翔翼',d:2},{w:'跳傘',d:3},{w:'潛水',d:2},{w:'健身',d:1},{w:'爬山',d:1},
  ]},
  '交通工具': { emoji:'🚗', words:[
    {w:'汽車',d:1,syn:['車','小客車']},{w:'機車',d:1,syn:['摩托車']},
    {w:'腳踏車',d:1,syn:['單車','自行車']},{w:'公車',d:1,syn:['巴士']},
    {w:'火車',d:1},{w:'捷運',d:1,syn:['地鐵']},{w:'飛機',d:1},
    {w:'直升機',d:2},{w:'船',d:1},{w:'潛水艇',d:2},
    {w:'計程車',d:1,syn:['出租車','的士']},{w:'救護車',d:1},{w:'消防車',d:1},
    {w:'警車',d:1},{w:'卡車',d:1},{w:'推土機',d:2},{w:'三輪車',d:2},
    {w:'滑板車',d:2},{w:'拖拉機',d:2},{w:'熱氣球',d:2},{w:'賽車',d:2},
    {w:'坦克',d:2},{w:'太空梭',d:3},{w:'獨木舟',d:3},{w:'帆船',d:2},
    {w:'渡輪',d:2},{w:'纜車',d:2},{w:'雪橇',d:2},{w:'挖掘機',d:2,syn:['挖土機']},
    {w:'起重機',d:3},
    // 新增
    {w:'高鐵',d:1},{w:'電車',d:2},{w:'雙層巴士',d:2},{w:'無人機',d:2},{w:'太空船',d:2},
    {w:'貨船',d:2},{w:'軍艦',d:2},{w:'戰鬥機',d:2},{w:'拖車',d:2},{w:'垃圾車',d:1},
    {w:'校車',d:1},{w:'越野車',d:2},{w:'跑車',d:2},{w:'敞篷車',d:2},{w:'廂型車',d:2},
    {w:'水上飛機',d:3},{w:'氣墊船',d:3},{w:'摩天輪',d:2},{w:'雲霄飛車',d:2},
  ]},
  '水電工具': { emoji:'🔧', words:[
    {w:'板手',d:1,syn:['扳手']},{w:'螺絲起子',d:1,syn:['螺絲刀']},{w:'電鑽',d:1},
    {w:'水管',d:1},{w:'電線',d:1,syn:['電纜']},{w:'開關',d:1},{w:'插座',d:1},
    {w:'水龍頭',d:1},{w:'馬桶',d:1},{w:'蓮蓬頭',d:1,syn:['沐浴頭']},{w:'水泥',d:1},
    {w:'磁磚',d:1},{w:'油漆',d:1},{w:'刷子',d:1},{w:'鉗子',d:1},{w:'捲尺',d:2},
    {w:'水平尺',d:2},{w:'熱熔膠槍',d:2},{w:'砂紙',d:1},{w:'釘子',d:1},
    {w:'錘子',d:1,syn:['鐵鎚']},{w:'電表',d:2},{w:'斷路器',d:3},{w:'焊槍',d:2},
    {w:'電磁閥',d:3},{w:'逆止閥',d:3},{w:'閘閥',d:3},{w:'浮球閥',d:3},
    {w:'漏電斷路器',d:3},{w:'PVC管',d:2},{w:'矽利康',d:2,syn:['矽膠']},
  ]},
};

// ═══════════════════════════════════════════════════════════════
//  工具
// ═══════════════════════════════════════════════════════════════
function genCode() {
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function normalize(s) {
  return (s || '').trim()
    .replace(/\s+/g, '')
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .toLowerCase();
}

function editDist(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({length:m+1}, (_,i) => Array.from({length:n+1}, (_,j) => i||j));
  for (let i=1;i<=m;i++) for (let j=1;j<=n;j++)
    dp[i][j] = a[i-1]===b[j-1] ? dp[i-1][j-1] : 1+Math.min(dp[i-1][j],dp[i][j-1],dp[i-1][j-1]);
  return dp[m][n];
}

function shuffle(arr) {
  for (let i=arr.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]; }
  return arr;
}

function wordMask(w) { return [...w].map(()=>'_').join(' '); }
function wordHint(w)  { return [...w].map((c,i)=>i===0?c:'_').join(' '); }

// ═══════════════════════════════════════════════════════════════
//  房間
// ═══════════════════════════════════════════════════════════════
const rooms = new Map();

function newRoom() {
  let code; do { code=genCode(); } while (rooms.has(code));
  const room = {
    code, phase:'lobby', hostId:null,
    players: new Map(),   // id → {name,score,streak,connected,dcAt}
    order: [],
    drawerIdx:0, round:1, maxRounds:3, drawTime:80,
    cur:null,         // {word,cat,syn,contribId,d}
    opts:null,        // [{word,cat,d,syn,contribId}]
    used: new Set(),
    guessed: new Set(),
    timer:null, timeLeft:0,
    history:[], snap:null,
    contrib: new Map(), // id → {name, cats:{catName:[{w,syn}]}}
    selCats:'all',
    isLastTurn:false,
    mode:'normal',       // 'normal' | 'quick' | 'team'
    hintEnabled:false,
    wrongPenalty:0,      // 猜錯扣分（0=關閉，10=扣10分）
    teamCount:2,         // 2-4 隊
    teams:null,          // {socketId:'A'|'B'|'C'|'D'}
    teamOrder:[],        // 隊伍輪替順序 ['A','B',...]
    teamTurnIdx:0,       // 當前輪到哪隊
    votes:{},            // {socketId: wordIndex} 投票
    lastAct: Date.now(),
  };
  rooms.set(code, room);
  return room;
}

setInterval(()=>{
  const now=Date.now();
  for (const [code,r] of rooms) {
    if ([...r.players.values()].every(p=>!p.connected) && now-r.lastAct>7200000) {
      clearInterval(r.timer); rooms.delete(code);
    }
  }
}, 600000);

// ─── 詞池 ────────────────────────────────────────────────────
function buildPool(r) {
  const result=[];
  const cats = r.selCats==='all'
    ? [...Object.keys(BUILTIN), ...[...r.contrib.values()].flatMap(c=>Object.keys(c.cats))]
    : r.selCats;
  const seen = new Set();
  for (const cat of cats) {
    if (BUILTIN[cat]) {
      for (const e of BUILTIN[cat].words) {
        const key=cat+'|'+e.w;
        if (!r.used.has(e.w)&&!seen.has(key)) { seen.add(key); result.push({w:e.w,cat,d:e.d,syn:e.syn||[],contribId:null}); }
      }
    }
    for (const [pid,pc] of r.contrib) {
      if (pc.cats[cat]) {
        for (const e of pc.cats[cat]) {
          const key=cat+'|'+pid+'|'+e.w;
          if (!r.used.has(e.w)&&!seen.has(key)) { seen.add(key); result.push({w:e.w,cat,d:1,syn:e.syn||[],contribId:pid}); }
        }
      }
    }
  }
  return result;
}

function pickOpts(r) {
  let pool=buildPool(r);
  if (pool.length<3) { r.used.clear(); pool=buildPool(r); }
  const byCat=new Map();
  for (const item of pool) { if(!byCat.has(item.cat)) byCat.set(item.cat,[]); byCat.get(item.cat).push(item); }
  const cats=shuffle([...byCat.keys()]);
  const opts=[];
  for (const cat of cats) {
    if (opts.length>=3) break;
    const ws=byCat.get(cat);
    opts.push(ws[Math.floor(Math.random()*ws.length)]);
  }
  while (opts.length<3 && pool.length>0) {
    const item=pool[Math.floor(Math.random()*pool.length)];
    if (!opts.some(o=>o.w===item.w)) opts.push(item);
  }
  return opts;
}

function checkAnswer(guess, cur) {
  const g=normalize(guess), w=normalize(cur.word);
  if (g===w) return true;
  return cur.syn.some(s=>normalize(s)===g);
}

function isNear(guess, cur, r) {
  const g=normalize(guess), w=normalize(cur.word);
  if (g===w) return false;
  if (editDist(g,w)===1) return true;
  // same category word
  const pool=buildPool(r);
  return pool.some(p=>p.cat===cur.cat && normalize(p.w)===g);
}

// ─── 投票勝者 ─────────────────────────────────────────────────
function getVoteWinner(r){
  if(!r.opts?.length) return r.opts[0].w;
  const counts=[0,0,0];
  for(const v of Object.values(r.votes)) if(v>=0&&v<r.opts.length) counts[v]++;
  const max=Math.max(...counts);
  const tied=counts.map((c,i)=>c===max?i:-1).filter(i=>i>=0);
  const winIdx=tied[Math.floor(Math.random()*tied.length)];
  return r.opts[Math.min(winIdx,r.opts.length-1)].w;
}

// ─── Phase 2：計算是否最後一題 ────────────────────────────────
function calcIsLastTurn(r) {
  if(r.round < r.maxRounds) return false;
  if(r.mode==='team'&&r.teamOrder.length>0){
    return r.teamTurnIdx===r.teamOrder.length-1;
  }
  for(let i=r.drawerIdx+1; i<r.order.length; i++)
    if(r.players.get(r.order[i])?.connected) return false;
  return true;
}

// ─── 廣播 ────────────────────────────────────────────────────
function bcastPlayers(r) {
  const drawingTeam=r.mode==='team'&&r.teams?r.teamOrder[r.teamTurnIdx]:null;
  const drawerId=r.order[r.drawerIdx]||null;
  const list=[...r.players.entries()].filter(([,p])=>p.connected).map(([id,p])=>({
    id, name:p.name, score:p.score, streak:p.streak||0, avatar:p.avatar||p.name,
    isDrawing: drawingTeam ? r.teams[id]===drawingTeam : id===drawerId,
    isHost:id===r.hostId,
    team: r.teams?.[id]||null,
  }));
  io.to(r.code).emit('players',list);
}

// ─── 遊戲邏輯 ────────────────────────────────────────────────
function roomSock(code) { return io.to(code); }

function tick(r, dur, onTick, onEnd) {
  clearInterval(r.timer);
  r.timeLeft=dur;
  onTick(dur);
  r.timer=setInterval(()=>{ r.timeLeft--; onTick(r.timeLeft); if(r.timeLeft<=0){clearInterval(r.timer);onEnd();} },1000);
}

function startWordSelect(r) {
  r.phase='wordSelect'; r.guessed=new Set(); r.history=[]; r.snap=null; r.votes={};
  r.isLastTurn=calcIsLastTurn(r);
  r.opts=pickOpts(r);
  const selTime = r.mode==='quick' ? 8 : 15;

  if(r.mode==='team'&&r.teams&&r.teamOrder.length>0){
    // 團隊模式：整隊輪流，所有隊員可以投票
    const drawingTeam=r.teamOrder[r.teamTurnIdx];
    const teamPlayers=[...r.players.entries()].filter(([id,p])=>p.connected&&r.teams[id]===drawingTeam);
    if(teamPlayers.length===0){advanceTurn(r);return;}
    const drawerId=teamPlayers[0][0];
    r.drawerIdx=r.order.indexOf(drawerId); if(r.drawerIdx<0) r.drawerIdx=0;
    const wordOpts=r.opts.map(o=>({word:o.w,cat:o.cat,d:o.d,catEmoji:(BUILTIN[o.cat]?.emoji||'📝')}));
    roomSock(r.code).emit('phase',{phase:'wordSelect',drawerId,drawerName:r.players.get(drawerId)?.name,mode:r.mode,drawingTeam});
    for(const [id] of teamPlayers) io.to(id).emit('wordOpts',wordOpts);
    tick(r, selTime,
      t=>{ for(const [id] of teamPlayers) if(r.players.get(id)?.connected) io.to(id).emit('timer',t); },
      ()=>beginDraw(r,getVoteWinner(r))
    );
  } else {
    // 一般/快問模式：只有當前畫手選
    while (r.drawerIdx<r.order.length && !r.players.get(r.order[r.drawerIdx])?.connected) r.drawerIdx++;
    if (r.drawerIdx>=r.order.length) { endGame(r); return; }
    const drawerId=r.order[r.drawerIdx];
    roomSock(r.code).emit('phase',{phase:'wordSelect',drawerId,drawerName:r.players.get(drawerId).name,mode:r.mode,drawingTeam:null});
    io.to(drawerId).emit('wordOpts', r.opts.map(o=>({word:o.w,cat:o.cat,d:o.d,catEmoji:(BUILTIN[o.cat]?.emoji||'📝')})));
    tick(r, selTime, t=>io.to(drawerId).emit('timer',t), ()=>beginDraw(r,r.opts[0].w));
  }
}

function beginDraw(r, word) {
  clearInterval(r.timer);
  const item=r.opts?.find(o=>o.w===word)||{w:word,cat:'?',syn:[],contribId:null};
  r.cur={word:item.w, cat:item.cat, syn:item.syn||[], contribId:item.contribId, d:item.d||1};
  r.used.add(word);
  r.phase='drawing';
  const actualDrawTime = r.mode==='quick' ? 25 : r.drawTime;

  // 決定 drawerId（代表本隊的第一個連線玩家）
  let drawerId=r.order[r.drawerIdx];
  let drawingTeam=null;
  if(r.mode==='team'&&r.teams&&r.teamOrder.length>0){
    drawingTeam=r.teamOrder[r.teamTurnIdx];
    const rep=[...r.players.entries()].find(([id,p])=>p.connected&&r.teams[id]===drawingTeam);
    if(rep){ drawerId=rep[0]; r.drawerIdx=r.order.indexOf(drawerId); if(r.drawerIdx<0) r.drawerIdx=0; }
  }

  // 傳題目給有答案權限的人（同隊）
  if(r.mode==='team'&&r.teams&&drawingTeam){
    for(const [id,p] of r.players){
      if(p.connected&&r.teams[id]===drawingTeam)
        io.to(id).emit('yourWord',{word,cat:item.cat,catEmoji:(BUILTIN[item.cat]?.emoji||'📝'),d:item.d||1});
    }
  } else {
    io.to(drawerId).emit('yourWord',{word,cat:item.cat,catEmoji:(BUILTIN[item.cat]?.emoji||'📝'),d:item.d||1});
  }

  // 其他人只收類別+長度+掩碼
  roomSock(r.code).emit('phase',{
    phase:'drawing', drawerId, drawerName:r.players.get(drawerId)?.name, drawingTeam,
    cat:item.cat, catEmoji:(BUILTIN[item.cat]?.emoji||'📝'), len:word.length, mask:wordMask(word),
    d:item.d||1, isLastTurn:r.isLastTurn, drawTime:actualDrawTime, mode:r.mode,
  });
  let hinted=false;
  tick(r, actualDrawTime,
    t=>{
      roomSock(r.code).emit('timer',t);
      if(r.hintEnabled && !hinted && t<=Math.floor(actualDrawTime/2)){hinted=true; roomSock(r.code).emit('hint',wordHint(word));}
    },
    ()=>endTurn(r,false)
  );
}

function checkAllGuessed(r) {
  const drawingTeam=r.mode==='team'&&r.teams?r.teamOrder[r.teamTurnIdx]:null;
  const drawerId=r.order[r.drawerIdx];
  let others=r.order.filter(id=>r.players.get(id)?.connected);
  if(drawingTeam){
    others=others.filter(id=>r.teams[id]!==drawingTeam);
  } else {
    others=others.filter(id=>id!==drawerId);
  }
  return others.length>0 && others.every(id=>r.guessed.has(id));
}

function endTurn(r, allGuessed) {
  clearInterval(r.timer);
  r.phase='roundEnd';
  const drawerId=r.order[r.drawerIdx];

  // Phase 2：沒人猜中，畫手扣 50 分
  let drawerPenalty=0;
  if(r.guessed.size===0) {
    const dp=r.players.get(drawerId);
    if(dp) { drawerPenalty=50; dp.score=Math.max(0,dp.score-drawerPenalty); }
  }

  // Phase 2：未猜中的玩家重置連猜紀錄
  const others=r.order.filter(id=>id!==drawerId&&r.players.get(id)?.connected);
  for(const id of others) {
    if(!r.guessed.has(id)) { const p=r.players.get(id); if(p) p.streak=0; }
  }

  // 計算團隊總分（支援 2-4 隊）
  let teamScores=null;
  if(r.teams&&r.teamOrder.length>0){
    const totals={};
    for(const t of r.teamOrder) totals[t]=0;
    for(const [id,p] of r.players) if(r.teams[id]) totals[r.teams[id]]=(totals[r.teams[id]]||0)+p.score;
    teamScores=totals;
  }
  roomSock(r.code).emit('roundEnd',{
    word: r.cur?.word, cat: r.cur?.cat, drawerPenalty,
    scores:[...r.players.entries()].filter(([,p])=>p.connected).map(([id,p])=>({id,name:p.name,score:p.score,streak:p.streak||0,team:r.teams?.[id]||null})),
    teamScores,
  });
  const roundEndDelay = r.mode==='quick' ? 2000 : 5000;
  setTimeout(()=>advanceTurn(r), roundEndDelay);
}

function advanceTurn(r) {
  if(r.mode==='team'&&r.teams&&r.teamOrder.length>0){
    r.teamTurnIdx=(r.teamTurnIdx+1)%r.teamOrder.length;
    if(r.teamTurnIdx===0){
      r.round++;
      if(r.round>r.maxRounds){ endGame(r); return; }
      roomSock(r.code).emit('newRound',{round:r.round,maxRounds:r.maxRounds});
    }
  } else {
    r.drawerIdx++;
    if(r.drawerIdx>=r.order.length){
      r.drawerIdx=0; r.round++;
      if(r.round>r.maxRounds){ endGame(r); return; }
      roomSock(r.code).emit('newRound',{round:r.round,maxRounds:r.maxRounds});
    }
  }
  startWordSelect(r);
}

function endGame(r) {
  clearInterval(r.timer); r.phase='gameEnd';
  const scores=[...r.players.entries()]
    .filter(([,p])=>p.connected).map(([id,p])=>({id,name:p.name,score:p.score}))
    .sort((a,b)=>b.score-a.score);
  roomSock(r.code).emit('gameEnd',{scores});
  setTimeout(()=>{
    r.phase='lobby'; r.round=1; r.drawerIdx=0; r.cur=null;
    for(const p of r.players.values()) p.score=0;
    roomSock(r.code).emit('phase',{phase:'lobby'});
    bcastPlayers(r);
  },15000);
}

// ═══════════════════════════════════════════════════════════════
//  Socket.io
// ═══════════════════════════════════════════════════════════════
io.on('connection', socket=>{
  let R=null; // current room ref

  function emit(ev,data){ socket.emit(ev,data); }
  function bcast(ev,data){ socket.to(R.code).emit(ev,data); }

  socket.on('createRoom',({name,avatar})=>{
    if(!name?.trim()) return;
    R=newRoom();
    R.hostId=socket.id;
    const n=name.trim().slice(0,12);
    const av=String(avatar||n).slice(0,20);
    R.players.set(socket.id,{name:n,score:0,streak:0,avatar:av,connected:true,dcAt:null});
    R.order=[socket.id];
    socket.join(R.code);
    emit('joined',{id:socket.id,roomCode:R.code,isHost:true,
      phase:'lobby',settings:{maxRounds:R.maxRounds,drawTime:R.drawTime,mode:R.mode,hintEnabled:R.hintEnabled,wrongPenalty:R.wrongPenalty,teamCount:R.teamCount},
      builtinCats:Object.entries(BUILTIN).map(([n,v])=>({name:n,emoji:v.emoji,words:v.words.map(w=>w.w)})),
    });
    bcastPlayers(R);
  });

  socket.on('joinRoom',({name,roomCode,contribute,avatar})=>{
    const code=(roomCode||'').trim().toUpperCase();
    if(!name?.trim()) return;
    const room=rooms.get(code);
    if(!room) { emit('err','找不到房間，請確認房號'); return; }
    // 強制將同名的舊連線標記為斷線（zombie connection 處理）
    for(const [oldId,p] of room.players) {
      if(p.name===name.trim() && oldId!==socket.id && p.connected) {
        p.connected=false; p.dcAt=p.dcAt||Date.now();
      }
    }
    // reconnect check
    for(const [oldId,p] of room.players) {
      if(p.name===name.trim() && !p.connected && oldId!==socket.id) {
        room.players.delete(oldId);
        const oi=room.order.indexOf(oldId);
        if(oi>=0) room.order[oi]=socket.id;
        if(room.hostId===oldId) room.hostId=socket.id;
        room.players.set(socket.id,{...p,connected:true,dcAt:null});
        socket.join(code); R=room;
        emit('joined',{id:socket.id,roomCode:code,isHost:socket.id===room.hostId,
          phase:room.phase,settings:{maxRounds:room.maxRounds,drawTime:room.drawTime,mode:room.mode,hintEnabled:room.hintEnabled,wrongPenalty:room.wrongPenalty,teamCount:room.teamCount},
          builtinCats:Object.entries(BUILTIN).map(([n,v])=>({name:n,emoji:v.emoji,words:v.words.map(w=>w.w)})),
          reconnected:true,score:p.score,
        });
        if(room.phase==='wordSelect'){
          const drawerId=room.order[room.drawerIdx];
          emit('phase',{phase:'wordSelect',drawerId,drawerName:room.players.get(drawerId)?.name});
          emit('timer',room.timeLeft);
        } else if(room.phase==='drawing'){
          if(room.snap) emit('canvasSnap',room.snap);
          else if(room.history.length) emit('canvasHistory',room.history);
          const drawerId=room.order[room.drawerIdx];
          emit('phase',{phase:'drawing',drawerId,drawerName:room.players.get(drawerId)?.name,
            cat:room.cur.cat,catEmoji:(BUILTIN[room.cur.cat]?.emoji||'📝'),
            len:room.cur.word.length,mask:wordMask(room.cur.word)});
          emit('timer',room.timeLeft);
        }
        bcastPlayers(room);
        io.to(code).emit('chat',{type:'system',text:`${p.name} 重新連線 🔄`});
        return;
      }
    }
    // new join
    const n=name.trim().slice(0,12);
    R=room;
    socket.join(code);
    const av=String(avatar||n).slice(0,20);
    room.players.set(socket.id,{name:n,score:0,streak:0,avatar:av,connected:true,dcAt:null});
    if(!room.hostId) room.hostId=socket.id;
    if(room.phase==='lobby') room.order=([...room.players.keys()].filter(id=>room.players.get(id)?.connected));
    // accept contributed words
    if(contribute && typeof contribute==='object') {
      const cleanCats={};
      for(const [cat,words] of Object.entries(contribute)) {
        if(typeof cat!=='string'||!Array.isArray(words)) continue;
        const catName=cat.slice(0,20);
        cleanCats[catName]=words.slice(0,300).map(e=>({w:String(e.w||e||'').slice(0,10).trim(),syn:(e.syn||[]).map(s=>String(s).slice(0,10))})).filter(e=>e.w.length>=1);
      }
      if(Object.keys(cleanCats).length>0) room.contrib.set(socket.id,{name:n,cats:cleanCats});
    }
    emit('joined',{id:socket.id,roomCode:code,isHost:socket.id===room.hostId,
      phase:room.phase,settings:{maxRounds:room.maxRounds,drawTime:room.drawTime,mode:room.mode,hintEnabled:room.hintEnabled,wrongPenalty:room.wrongPenalty,teamCount:room.teamCount},
      builtinCats:Object.entries(BUILTIN).map(([n,v])=>({name:n,emoji:v.emoji,words:v.words.map(w=>w.w)})),
    });
    if(room.phase==='wordSelect'){
      const drawerId=room.order[room.drawerIdx];
      emit('phase',{phase:'wordSelect',drawerId,drawerName:room.players.get(drawerId)?.name});
    } else if(room.phase==='drawing'){
      if(room.snap) emit('canvasSnap',room.snap);
      else if(room.history.length) emit('canvasHistory',room.history);
      const drawerId=room.order[room.drawerIdx];
      emit('phase',{phase:'drawing',drawerId,drawerName:room.players.get(drawerId)?.name,
        cat:room.cur.cat,catEmoji:(BUILTIN[room.cur.cat]?.emoji||'📝'),
        len:room.cur.word.length,mask:wordMask(room.cur.word)});
      emit('timer',room.timeLeft);
    }
    bcastPlayers(room);
    io.to(code).emit('chat',{type:'system',text:`${n} 加入了遊戲 🎉`});
    // tell new player who else is here for WebRTC
    for(const [pid,p] of room.players) {
      if(pid!==socket.id&&p.connected) emit('rtcNewPeer',{id:pid,name:p.name});
    }
    bcast('rtcNewPeer',{id:socket.id,name:n});
  });

  socket.on('startGame',()=>{
    if(!R||socket.id!==R.hostId||R.phase!=='lobby') return;
    const online=[...R.players.entries()].filter(([,p])=>p.connected);
    if(online.length<2){emit('err','至少需要 2 位玩家');return;}
    R.order=online.map(([id])=>id); R.round=1; R.drawerIdx=0; R.teamTurnIdx=0; R.votes={};
    for(const p of R.players.values()) p.score=0;
    // 團隊模式：分配隊伍（支援 2-4 隊）
    if(R.mode==='team'){
      R.teams={};
      const labels=['A','B','C','D'].slice(0,Math.min(R.teamCount,R.order.length));
      R.teamOrder=labels;
      R.order.forEach((id,i)=>{ R.teams[id]=labels[i%labels.length]; });
    } else { R.teams=null; R.teamOrder=[]; }
    roomSock(R.code).emit('gameStart',{round:1,maxRounds:R.maxRounds,mode:R.mode,teamOrder:R.teamOrder||[]});
    startWordSelect(R);
  });

  socket.on('selectWord',({word})=>{
    if(!R||R.phase!=='wordSelect') return;
    if(R.mode==='team') return; // 團隊模式用 voteWord
    if(socket.id!==R.order[R.drawerIdx]) return;
    beginDraw(R,word);
  });

  socket.on('voteWord',({wordIndex})=>{
    if(!R||R.phase!=='wordSelect'||R.mode!=='team') return;
    if(!R.teams||!R.teamOrder.length) return;
    const drawingTeam=R.teamOrder[R.teamTurnIdx];
    if(R.teams[socket.id]!==drawingTeam) return;
    if(typeof wordIndex!=='number'||wordIndex<0||wordIndex>=R.opts.length) return;
    R.votes[socket.id]=wordIndex;
    // 廣播票數給畫手隊伍
    const counts=[0,0,0];
    for(const v of Object.values(R.votes)) if(v>=0&&v<3) counts[v]++;
    for(const [id,p] of R.players) if(p.connected&&R.teams[id]===drawingTeam) io.to(id).emit('voteUpdate',counts);
    // 全隊投完就直接開始
    const teamPlayers=[...R.players.entries()].filter(([id,p])=>p.connected&&R.teams[id]===drawingTeam);
    if(teamPlayers.every(([id])=>R.votes[id]!==undefined)){
      clearInterval(R.timer);
      beginDraw(R,getVoteWinner(R));
    }
  });

  // 判斷是否有畫圖權限（自己是畫手，或團隊模式下同隊）
  function canDraw(){
    if(!R||R.phase!=='drawing') return false;
    if(R.mode==='team'&&R.teams&&R.teamOrder.length>0){
      const drawingTeam=R.teamOrder[R.teamTurnIdx];
      return R.teams[socket.id]===drawingTeam;
    }
    return socket.id===R.order[R.drawerIdx];
  }

  socket.on('draw',(batch)=>{
    if(!canDraw()) return;
    R.history.push(batch);
    if(R.history.length>3000) R.history=R.history.slice(-1500);
    bcast('draw',batch);
    R.lastAct=Date.now();
  });

  socket.on('clearCanvas',()=>{
    if(!R||!canDraw()) return;
    R.history=[]; R.snap=null;
    bcast('clearCanvas');
  });

  socket.on('canvasSnap',(dataUrl)=>{
    if(!canDraw()) return;
    R.snap=dataUrl; R.history=[];
  });

  socket.on('guess',({text})=>{
    if(!R||R.phase!=='drawing'||!text?.trim()) return;
    const drawerId=R.order[R.drawerIdx];
    if(socket.id===drawerId||R.guessed.has(socket.id)) return;
    // 團隊模式：同隊不能猜
    if(R.mode==='team'&&R.teams&&R.teams[socket.id]&&R.teams[drawerId]&&R.teams[socket.id]===R.teams[drawerId]){
      emit('chat',{type:'system',text:'同隊不能猜哦 😄'}); return;
    }
    const name=R.players.get(socket.id)?.name||'?';
    if(checkAnswer(text,R.cur)){
      R.guessed.add(socket.id);
      // 是自己貢獻的詞不給分
      const isOwnWord = R.cur.contribId===socket.id;
      const curStreak = R.players.get(socket.id)?.streak||0;
      const newStreak = curStreak+1;
      // Phase 2 計分倍率
      const diffMult = R.cur.d===3?1.5:R.cur.d===2?1.25:1;    // 難度加成
      const streakMult = newStreak>=3?1.5:1;                    // 連猜加成
      const lastMult = R.isLastTurn?2:1;                        // 最後一題×2
      const basePts = Math.max(10,Math.round((R.timeLeft/R.drawTime)*150));
      const pts = isOwnWord ? 0 : Math.round(basePts*diffMult*streakMult*lastMult);
      const drawerPts = Math.round(30*diffMult*lastMult);
      if(pts>0) R.players.get(socket.id).score+=pts;
      if(pts>0 && R.players.get(drawerId)) R.players.get(drawerId).score+=drawerPts;
      if(!isOwnWord && R.players.get(socket.id)) R.players.get(socket.id).streak=newStreak;
      roomSock(R.code).emit('chat',{type:'correct',playerId:socket.id,name,pts,isOwnWord,
        streak:newStreak,diffMult,streakMult,lastMult});
      emit('youGuessed',{word:R.cur.word,pts,isOwnWord,streak:newStreak,isLastTurn:R.isLastTurn,diffMult,streakMult});
      bcastPlayers(R);
      if(checkAllGuessed(R)) endTurn(R,true);
    } else if(isNear(text,R.cur,R)){
      emit('chat',{type:'near',text:'接近了！繼續猜 🔥'});
      bcast('chat',{type:'guess',name,text:text.trim()});
    } else {
      roomSock(R.code).emit('chat',{type:'guess',name,text:text.trim()});
      if(R.wrongPenalty>0){
        const wp=R.players.get(socket.id);
        if(wp){ wp.score=Math.max(0,wp.score-R.wrongPenalty); bcastPlayers(R); }
        emit('chat',{type:'system',text:`猜錯扣 ${R.wrongPenalty} 分 😬`});
      }
    }
  });

  // 客戶端可以請求重新同步遊戲狀態
  socket.on('syncState',()=>{
    if(!R) return;
    if(R.phase==='wordSelect'){
      const drawerId=R.order[R.drawerIdx];
      emit('phase',{phase:'wordSelect',drawerId,drawerName:R.players.get(drawerId)?.name});
      emit('timer',R.timeLeft);
    } else if(R.phase==='drawing'){
      if(R.snap) emit('canvasSnap',R.snap);
      else if(R.history.length) emit('canvasHistory',R.history);
      const drawerId=R.order[R.drawerIdx];
      emit('phase',{phase:'drawing',drawerId,drawerName:R.players.get(drawerId)?.name,
        cat:R.cur.cat,catEmoji:(BUILTIN[R.cur.cat]?.emoji||'📝'),
        len:R.cur.word.length,mask:wordMask(R.cur.word),d:R.cur.d,isLastTurn:R.isLastTurn});
      emit('timer',R.timeLeft);
      if(socket.id===R.order[R.drawerIdx])
        emit('yourWord',{word:R.cur.word,cat:R.cur.cat,catEmoji:(BUILTIN[R.cur.cat]?.emoji||'📝'),d:R.cur.d});
    }
    bcastPlayers(R);
  });

  socket.on('updateSettings',({maxRounds,drawTime,selCats,mode,hintEnabled,wrongPenalty,teamCount})=>{
    if(!R||socket.id!==R.hostId||R.phase!=='lobby') return;
    if(maxRounds>=1&&maxRounds<=10) R.maxRounds=+maxRounds;
    if(drawTime>=30&&drawTime<=180) R.drawTime=+drawTime;
    if(selCats) R.selCats=selCats;
    if(['normal','quick','team'].includes(mode)) R.mode=mode;
    if(typeof hintEnabled==='boolean') R.hintEnabled=hintEnabled;
    if(typeof wrongPenalty==='number'&&wrongPenalty>=0) R.wrongPenalty=wrongPenalty;
    if(typeof teamCount==='number'&&[2,3,4].includes(teamCount)) R.teamCount=teamCount;
    roomSock(R.code).emit('settings',{maxRounds:R.maxRounds,drawTime:R.drawTime,selCats:R.selCats,mode:R.mode,hintEnabled:R.hintEnabled,wrongPenalty:R.wrongPenalty,teamCount:R.teamCount});
  });

  // WebRTC signaling relay
  socket.on('rtcOffer',({to,offer})=>{ io.to(to).emit('rtcOffer',{from:socket.id,offer}); });
  socket.on('rtcAnswer',({to,answer})=>{ io.to(to).emit('rtcAnswer',{from:socket.id,answer}); });
  socket.on('rtcIce',({to,candidate})=>{ io.to(to).emit('rtcIce',{from:socket.id,candidate}); });
  socket.on('rtcReady',()=>{
    // 玩家開啟語音後通知同房其他人來建立連線
    if(!R) return;
    socket.to(R.code).emit('rtcNewPeer',{id:socket.id,name:R.players.get(socket.id)?.name});
  });

  socket.on('disconnect',()=>{
    if(!R) return;
    const p=R.players.get(socket.id);
    if(!p) return;
    p.connected=false; p.dcAt=Date.now();
    if(socket.id===R.hostId){
      // 30秒寬限：手機切出APP再回來不馬上換房主
      const dcId=socket.id;
      setTimeout(()=>{
        if(!R||R.players.get(dcId)?.connected) return; // 已重連，不換
        const next=[...R.players.entries()].find(([id,pp])=>id!==dcId&&pp.connected);
        if(R.hostId===dcId){
          R.hostId=next?next[0]:null;
          if(R.hostId) io.to(R.hostId).emit('becameHost');
        }
      },30000);
    }
    roomSock(R.code).emit('chat',{type:'system',text:`${p.name} 離線了`});
    roomSock(R.code).emit('rtcPeerLeft',{id:socket.id});
    bcastPlayers(R);
    if(R.phase==='drawing'||R.phase==='wordSelect'){
      const drawerId=R.order[R.drawerIdx];
      if(socket.id===drawerId){
        clearInterval(R.timer);
        roomSock(R.code).emit('chat',{type:'system',text:'畫手離線，跳過本回合'});
        setTimeout(()=>advanceTurn(R),2000);
      } else if(checkAllGuessed(R)) endTurn(R,true);
    }
  });
});

const PORT=process.env.PORT||3000;
server.listen(PORT,'0.0.0.0',()=>{
  const os=require('os');
  console.log('\n🎨 畫猜遊戲伺服器啟動！');
  console.log(`   本機：http://localhost:${PORT}`);
  for(const ifaces of Object.values(os.networkInterfaces()))
    for(const i of ifaces) if(i.family==='IPv4'&&!i.internal)
      console.log(`   區網：http://${i.address}:${PORT}`);
  console.log('\n將網址傳給朋友即可一起玩！\n');
});
