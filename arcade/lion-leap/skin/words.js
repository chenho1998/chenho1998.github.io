// Every word the player reads, in every language. To add a language, copy one block, translate it and give it a line in `pick`.
// {key|tap}: the first is for a keyboard, the second for a touch screen. colon, gap and stop1 join two texts.
const time = t => t >= 10 ? t.toFixed(0) : t >= 3 ? String(+t.toFixed(1)) : t.toFixed(2);

const en = {
  save: 'Save name', quit: 'End run', pause: 'Pause',
    early: 'Wait for gold', perfect: 'Perfect!',
  hint: '{Use arrows or WASD on the beat|Tap in time with the gold ring}',
  own: 'English', colon: ': ', gap: ' ', stop1: '. ', title: ['Lion', 'Leap'], name: 'Lion Leap',
  graphics: ['Graphics quality','Basic','Luxury'],
  scene: 'A lion dance on high poles above a festival in an old town. The lion hops to the next pole each time you press the right key.',
  language: 'Language', loading: 'Loading', start: 'Play', back: 'Back', yourName: 'Your name', badName: 'Use 3 to 12 characters.', player: 'Player', mute: 'Mute sound',
  beat: s => `Score to beat: ${s}`,
  howTo: 'How to play', gotIt: 'Got it', keysAs: 'Arrow keys and WASD both work. Show them as',
  how: ['{Press the matching direction|Tap the matching button} as it enters the gold ring.', 'One wrong move or missed beat ends the run. You keep half your points.', 'Keep the beat to earn up to ×8 points. On the golden stairs, hit five each way.', 'Every fifth round saves a checkpoint. Pause to bank its score and finish.'],
  thumbs: 'Green: left thumb. Red: right thumb.', online: 'Everyone can see your name and best score.',
  dirs: { up: 'Up', right: 'Right', down: 'Down', left: 'Left' },
  sec: t => t.toFixed(2) + 's', round: n => `Round ${n}`, task: (n, t) => `${n} {keys|taps} in ${time(t)}s`,
  places: [{ name: 'Courtyard', tip: 'Hit the beat in the gold ring' }, { name: 'Rooftops', tip: 'Look one {key|tap} ahead' }, { name: 'Lantern river', tip: 'Read them in pairs' }, { name: 'Above the clouds', tip: 'Eight {keys|taps}. Keep a steady beat' }, { name: 'The moon', tip: 'Follow the beat' }],
  ready: 'Ready', late: 'Missed beat', wrong: 'Wrong {key|tap}', slips: 'The lion slips', clean: 'Clean!', good: 'Good!', close: 'Close!', cleared: n => `Round ${n} cleared`, lettuce: 'You got the lettuce!', scroll: ['caught the', 'lettuce!'],
  stairs: { name: 'Golden stairs', tip: '5 one way, then 5 the other', bonus: t => `Bonus: ${t} seconds`, jumps: n => `${n} ${n === 1 ? 'jump' : 'jumps'} up the golden stairs` },
  average: 'Average reaction', fastest: 'Fastest reaction', inRow: 'Most in a row', none: 'None',
  bank: (n, s) => `Bank ${s} · Round ${n}`, score: (n, s) => `Round ${n} cleared. Score ${s}.`,
  fell: n => `The lion fell in round ${n}`, stopped: n => `You stopped after round ${n}`, keep: s => `Watch an ad: keep all ${s} points`, half: s => `${s} cut in half.`, whole: 'You kept every point.', record: ' New best on this device.', still: s => ` Your best is still ${s}.`,
  again: 'Play again', menu: 'Menu', copy: 'Copy result', copied: 'Copied', paused: 'Paused', resume: 'Resume',
  share: (who, s, fell, n, row, fast) => `Lion Leap: ${who} scored ${s} and ${fell ? 'fell in' : 'stopped after'} round ${n}, ${row} right in a row${fast ? `, fastest reaction ${fast}` : ''}.`,
  board: 'Leaderboard', place: 'Your place', local: 'On this device', sending: 'Sending your score', offline: "The leaderboard can't be reached", number: n => `You are number ${n}`, climbing: 'Keep climbing',
  empty: 'No scores yet. Be the first.', robots: 'You against the robots.', bestHere: 'Best on this device.', emptyHere: 'No scores on this device yet.', rivals: ['Robot Gold', 'Robot Silver', 'Robot Bronze'],
  short: n => n >= 1e6 ? (n / 1e6).toFixed(3) + 'M' : n >= 1e5 ? Math.floor(n / 1e3) + 'K' : n.toLocaleString('en-US'), best3: 'The three best scores', checking: 'Checking', taken: 'That name is taken. Try another.', takenNow: 'Another player has this name, so the score stays on this device', prize: 'The best three play in gold, silver and bronze.', crown: ['You are number 1! The pure gold lion is yours.', 'You are number 2! The silver lion is yours.', 'You are number 3! The bronze lion is yours.'],
};

const hans = {
  save: '保存名字', quit: '结束本局', pause: '暂停',   early: '等到金圈亮起', perfect: '完美！',
  hint: '{跟着节拍按方向键或 WASD|图标进入金环时点按对应按钮}',
  own: '简体中文', colon: '：', gap: '', stop1: '。', font: 'Noto Serif SC', title: ['醒狮', '跳桩'], name: '醒狮跳桩',
  graphics: ['画质','基础','豪华'],
  scene: '老城庙会上的高桩醒狮。每按对一个键，狮子就跳上下一根桩。',
  language: '语言', loading: '加载中', start: '开始', back: '返回', yourName: '你的名字', badName: '请输入 2 到 12 个字。', player: '玩家', mute: '静音',
  beat: s => `目标分数：${s}`,
  howTo: '怎么玩', gotIt: '知道了', keysAs: '方向键和 WASD 都能用，画面显示为',
  how: ['图标进入金环时，{按下对应的方向键|点按对应的按钮}。', '按错一次或漏掉一拍，本局结束，保留一半分数。', '连续踩准节拍，得分最高 ×8。黄金阶梯每按 5 次就换边。', '每五关自动记录分数。暂停后可选择以最近一次记录结算。'],
  thumbs: '绿色用左手拇指，红色用右手拇指。', online: '你的名字和最高分会显示在排行榜上，所有人都能看到。',
  dirs: { up: '上', right: '右', down: '下', left: '左' },
  sec: t => t.toFixed(2) + ' 秒', round: n => `第 ${n} 关`, task: (n, t) => `${time(t)} 秒内{按 ${n} 个键|点 ${n} 下}`,
  places: [{ name: '庭院', tip: '图标进入金环时踩准节拍' }, { name: '屋顶', tip: '提前看下一个' }, { name: '灯笼河', tip: '两个两个一起看' }, { name: '云上石林', tip: '一次八个，保持节奏' }, { name: '月宫', tip: '跟紧节拍' }],
  ready: '准备', late: '漏了一拍', wrong: '{按错了|点错了}', slips: '狮子失足了', clean: '漂亮！', good: '不错！', close: '好险！', cleared: n => `第 ${n} 关过关`, lettuce: '采青成功！', scroll: ['采青', '成功！'],
  stairs: { name: '黄金阶梯', tip: '先往一边 5 次，再往另一边 5 次', bonus: t => `奖励关：${t} 秒`, jumps: n => `在黄金阶梯上跳了 ${n} 次` },
  average: '平均反应', fastest: '最快反应', inRow: '最多连对', none: '无',
  bank: (n, s) => `结算第 ${n} 关的 ${s} 分`, score: (n, s) => `第 ${n} 关过关，得分 ${s}。`,
  fell: n => `狮子在第 ${n} 关掉下来了`, stopped: n => `你在第 ${n} 关后收手`, keep: s => `看广告，保留全部 ${s} 分`, half: s => `${s} 分减半。`, whole: '分数全部保留。', record: '刷新了本机最高分。', still: s => `你的最高分仍是 ${s}。`,
  again: '再玩一次', menu: '菜单', copy: '复制成绩', copied: '已复制', paused: '已暂停', resume: '继续',
  share: (who, s, fell, n, row, fast) => `醒狮跳桩：${who} 拿到 ${s} 分，${fell ? `第 ${n} 关掉了下来` : `跳完第 ${n} 关收手`}，最多连对 ${row} 次${fast ? `，最快反应 ${fast}` : ''}。`,
  board: '排行榜', place: '你的名次', local: '本机记录', sending: '正在提交分数', offline: '连不上排行榜', number: n => `你排第 ${n} 名`, climbing: '继续加油',
  empty: '还没有分数，来当第一个吧。', robots: '和机器人比一比。', bestHere: '本机最高分。', emptyHere: '本机还没有分数。', rivals: ['金牌机器人', '银牌机器人', '铜牌机器人'],
  short: n => n >= 1e5 ? (n / 1e4).toFixed(1) + '万' : n.toLocaleString('en-US'), best3: '最高的三个分数', checking: '检查中', taken: '这个名字有人用了，换一个吧。', takenNow: '这个名字已有其他玩家使用，分数只留在本机', prize: '前三名会变成金狮、银狮和铜狮。', crown: ['你是第 1 名！纯金狮子归你了。', '你是第 2 名！银狮归你了。', '你是第 3 名！铜狮归你了。'],
};

const hant = {
  save: '儲存名字', quit: '結束本局', pause: '暫停',   early: '等到金圈亮起', perfect: '完美！',
  hint: '{跟著節拍按方向鍵或 WASD|圖示進入金環時點按對應按鈕}',
  own: '繁體中文', colon: '：', gap: '', stop1: '。', font: 'Noto Serif TC', title: ['醒獅', '跳樁'], name: '醒獅跳樁',
  graphics: ['畫質','基礎','豪華'],
  scene: '老城廟會上的高樁醒獅。每按對一個鍵，獅子就跳上下一根樁。',
  language: '語言', loading: '載入中', start: '開始', back: '返回', yourName: '你的名字', badName: '請輸入 2 到 12 個字。', player: '玩家', mute: '靜音',
  beat: s => `目標分數：${s}`,
  howTo: '怎麼玩', gotIt: '知道了', keysAs: '方向鍵和 WASD 都能用，畫面顯示為',
  how: ['圖示進入金環時，{按下對應的方向鍵|點按對應的按鈕}。', '按錯一次或漏掉一拍，本局結束，保留一半分數。', '連續踩準節拍，得分最高 ×8。黃金階梯每按 5 次就換邊。', '每五關自動記錄分數。暫停後可選擇以最近一次紀錄結算。'],
  thumbs: '綠色用左手拇指，紅色用右手拇指。', online: '你的名字和最高分會顯示在排行榜上，所有人都能看到。',
  dirs: { up: '上', right: '右', down: '下', left: '左' },
  sec: t => t.toFixed(2) + ' 秒', round: n => `第 ${n} 關`, task: (n, t) => `${time(t)} 秒內{按 ${n} 個鍵|點 ${n} 下}`,
  places: [{ name: '庭院', tip: '圖示進入金環時踩準節拍' }, { name: '屋頂', tip: '提前看下一個' }, { name: '燈籠河', tip: '兩個兩個一起看' }, { name: '雲上石林', tip: '一次八個，保持節奏' }, { name: '月宮', tip: '跟緊節拍' }],
  ready: '準備', late: '漏了一拍', wrong: '{按錯了|點錯了}', slips: '獅子失足了', clean: '漂亮！', good: '不錯！', close: '好險！', cleared: n => `第 ${n} 關過關`, lettuce: '採青成功！', scroll: ['採青', '成功！'],
  stairs: { name: '黃金階梯', tip: '先往一邊 5 次，再往另一邊 5 次', bonus: t => `獎勵關：${t} 秒`, jumps: n => `在黃金階梯上跳了 ${n} 次` },
  average: '平均反應', fastest: '最快反應', inRow: '最多連對', none: '無',
  bank: (n, s) => `結算第 ${n} 關的 ${s} 分`, score: (n, s) => `第 ${n} 關過關，得分 ${s}。`,
  fell: n => `獅子在第 ${n} 關掉下來了`, stopped: n => `你在第 ${n} 關後收手`, keep: s => `看廣告，保留全部 ${s} 分`, half: s => `${s} 分減半。`, whole: '分數全部保留。', record: '刷新了本機最高分。', still: s => `你的最高分仍是 ${s}。`,
  again: '再玩一次', menu: '選單', copy: '複製成績', copied: '已複製', paused: '已暫停', resume: '繼續',
  share: (who, s, fell, n, row, fast) => `醒獅跳樁：${who} 拿到 ${s} 分，${fell ? `第 ${n} 關掉了下來` : `跳完第 ${n} 關收手`}，最多連對 ${row} 次${fast ? `，最快反應 ${fast}` : ''}。`,
  board: '排行榜', place: '你的名次', local: '本機紀錄', sending: '正在提交分數', offline: '連不上排行榜', number: n => `你排第 ${n} 名`, climbing: '繼續加油',
  empty: '還沒有分數，來當第一個吧。', robots: '和機器人比一比。', bestHere: '本機最高分。', emptyHere: '本機還沒有分數。', rivals: ['金牌機器人', '銀牌機器人', '銅牌機器人'],
  short: n => n >= 1e5 ? (n / 1e4).toFixed(1) + '萬' : n.toLocaleString('en-US'), best3: '最高的三個分數', checking: '檢查中', taken: '這個名字有人用了，換一個吧。', takenNow: '這個名字已有其他玩家使用，分數只留在本機', prize: '前三名會變成金獅、銀獅和銅獅。', crown: ['你是第 1 名！純金獅子歸你了。', '你是第 2 名！銀獅歸你了。', '你是第 3 名！銅獅歸你了。'],
};

export const WORDS = { en, 'zh-Hans': hans, 'zh-Hant': hant };

/** The language for a list of wishes, best first: what the player chose, what the game site says, what the browser says. */
export function pick(...wishes) {
  for (const w of wishes.flat()) { const s = String(w || ''); if (Object.hasOwn(WORDS, s)) return s; if (/^zh\b/i.test(s)) return /hant|tw|hk|mo/i.test(s) ? 'zh-Hant' : 'zh-Hans'; if (/^en\b/i.test(s)) return 'en'; }
  return 'en';
}

/** Every Chinese character a language uses, so its title font can be fetched with those alone. */
export const glyphs = lang => { const all = v => typeof v === 'object' ? Object.values(v).map(all).join('') : String(v); return [...new Set(('福' + all(WORDS[lang])).match(/[\u3000-\u9fff\uff00-\uffef]/g) || [])].sort().join(''); };
export const fontLink = lang => WORDS[lang].font ? '' : '';
