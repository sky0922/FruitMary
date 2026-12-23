let state, chip = S.chips[0], bets = {}, busy = false;
const tiles = [], fields = {}, controls = [];
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionPreference.matches || (S.debug && S.skipAnimation);
let unlimited = false;

// 依識別碼尋找介面元素。
function el(id) {
    return document.getElementById(id);
}

// 建立可操作的按鈕。
function button(parent, text, action) {
    const node = document.createElement('button');
    node.textContent = text;
    node.onclick = action;
    el(parent).append(node);
    return node;
}

// 沿盤面四邊順時針配置。
function makeTile(id, index) {
    const tile = document.createElement('div');
    const side = Math.floor(index / 6);
    const offset = index % 6;
    tile.style.gridRow = [1,1+offset,7,7-offset][side];
    tile.style.gridColumn = [1+offset,7,7-offset,1][side];
    tile.className = 'tile ' + (isNormal(id) ? '' : 'special ') + id;
    tile.textContent = S.prizes[id].icon;
    el('board').append(tile);
    tiles.push(tile);
}

// 顯示金額與可操作狀態。
function refresh() {
    const locked = busy || !!state.round;
    for (const node of controls) node.disabled = locked;
    el('spin').disabled = locked || !total(bets);
    el('gold').textContent = unlimited ? '∞' : state.gold.toLocaleString();
    el('tools').disabled = locked;
    el('amount').textContent = total(bets);
    el('sound').textContent = state.sound ? T.sound : T.mute;
    for (const id of normal) fields[id].textContent = bets[id] || 0;
    for (const node of el('chips').children) node.classList.toggle('selected', +node.textContent === chip);
}

// 顯示當前提示。
function message(text) {
    el('msg').textContent = text;
}

// 檢查是否足夠支付本局押注。
function place(next) {
    if (state.round || busy) return;
    if (!unlimited && total(next) > state.gold) return message(T.poor);
    if (total(next) > S.totalLimit || Math.max(0,...Object.values(next)) > S.itemLimit) return message(T.limit);
    bets = next;
    el('win').textContent = 0;
    message(total(bets) ? T.start : T.ready);
    refresh();
}

// 移除上一個動作的按鈕，避免連點。
function clearActions() {
    el('choices').replaceChildren();
    el('face').hidden = false;
}

// 等待動畫結束，尊重減少動態效果設定。
function pause(ms) {
    return new Promise(function wait(resolve) {
        // 減少動態效果時保留短暫提示。
        setTimeout(resolve, reduced ? 30 : ms);
    });
}

// 清除上一輪的亮燈。
function darken() {
    for (const tile of tiles) tile.classList.remove('active');
}

// 依時間曲線逐格減速，最後準確停在已抽出的格子。
async function spinTo(stop) {
    const start = state.position;
    const steps = S.rounds * 24 + (stop - start + 24) % 24;
    const begin = performance.now();
    for (let n = reduced ? steps : 1; n <= steps; n++) {
        const t = n / steps;
        const due = begin + S.spinMs * (.55*t + .45*t**7);
        if (!reduced && due > performance.now()) await pause(due - performance.now());
        darken();
        const pos = (start + n) % 24;
        tiles[pos].classList.add('active');
        tone(340 + pos * 9,.045);
    }
    state.position = stop;
}

// 從中央射出星光或落下金幣，播放後移除節點。
function burst(grand, ms) {
    if (reduced) return;
    for (let i = 0; i < (grand ? 105 : 26); i++) {
        const part = document.createElement('span');
        const angle = i * 2.4;
        part.textContent = grand && i % 3 ? '$' : '✨';
        part.style.cssText = 'position:absolute;pointer-events:none;z-index:3;font-size:5cqw';
        part.style.left = grand ? Math.random()*94+'%' : '47%';
        part.style.top = grand ? '0' : '46%';
        if (part.textContent === '$') part.className = 'coin';
        el('board').append(part);
        const end = grand ? 'translateY(90cqw) rotate(600deg)' :
            'translate('+Math.cos(angle)*42+'cqw,'+Math.sin(angle)*42+'cqw)';
        const anim = part.animate([{opacity:1},{transform:end,opacity:0}], {
            duration:ms*.5, delay:Math.random()*ms*.48,fill:'backwards'
        });
        anim.onfinish = function removeParticle() {
            // 釋放動畫元素。
            part.remove();
        };
    }
}

// 顯示特殊事件，皇冠及全盤中獎使用長版演出。
async function celebrate(label, grand = false, prize = state.round.win) {
    const ms = grand ? S.jackpotMs : S.eventMs;
    el('center').className = grand ? 'grand' : 'event';
    burst(grand,ms);
    const count = reduced ? 1 : grand ? 40 : 6;
    for (let n = 1; n <= count; n++) {
        const value = Math.floor(prize*n/count);
        message(label + (grand ? '\n+' + value.toLocaleString() : ''));
        if (grand) el('win').textContent = value;
        tone([523,659,784,1047,1318,1568][(n-1)%6],.24);
        await pause(ms/count);
    }
    el('center').className = '';
}

// 播放已保存的回合；重整後可以重播，但不再抽獎或扣款。
async function play() {
    busy = true;
    refresh();
    const r = state.round;
    if (r.revealed) return offer(r.note);
    message(T.spinning);
    el('win').textContent = 0;
    await spinTo(r.stop);
    if (r.id === 'gift') {
        await celebrate(T.pick);
        el('face').hidden = true;
        for (let i = 0; i < 3; i++) button('choices','🎁',openGift);
        return;
    }
    if (r.id === 'crown') await celebrate(T.jackpot,true);
    if (r.extra !== undefined) {
        const label = T.free + ' ×' + r.factor;
        await celebrate(label);
        message(label);
        await spinTo(r.extra);
    } else if (r.id === 'star') {
        await celebrate(T.names.star);
        for (const index of r.hits) {
            tiles[index].classList.add('active');
            tone(550 + index*22);
            await pause(100);
        }
        if (r.mode === 'all') await celebrate(T.all,true);
    }
    offer(r.mode === 'all' ? T.all : T.names[r.id] + (r.extra !== undefined ? ' ×'+r.factor : ''));
}

// 三個寶箱用來揭曉同一份預先抽出的獎勵。
async function openGift() {
    clearActions();
    const label = T.names.gift + ' ×' + state.round.factor;
    await celebrate(label);
    offer(label);
}

// 保存待領獎金，提供領取或挑戰。
function offer(note) {
    clearActions();
    const r = state.round;
    r.revealed = true;
    r.note = note;
    save(state);
    el('win').textContent = r.win;
    if (!r.win || r.id === 'crown' || r.tries >= S.gambleAttempts) return bank();
    message(note + '\n+' + r.win);
    tone(880,.28);
    el('face').hidden = true;
    button('choices',T.bank,bank);
    button('choices',T.risk,chooseDice);
}

// 選大小前仍可領回本局獎金。
function chooseDice() {
    clearActions();
    el('face').hidden = true;
    message(T.dice + ' · ' + (state.round.tries+1) + '/' + S.gambleAttempts);
    button('choices',T.small,dice.bind(null,false));
    button('choices',T.big,dice.bind(null,true));
    button('choices',T.bank,bank);
}

// 兩骰合計七點平手，不消耗挑戰次數。
function dice(big) {
    const a = 1 + Math.floor(Math.random()*6);
    const b = 1 + Math.floor(Math.random()*6);
    const r = state.round;
    const label = a + ' + ' + b + ' = ' + (a+b);
    if (a+b === 7) return offer(label + ' ' + T.tie);
    r.tries++;
    r.win = (a+b > 7) === big ? r.win*2 : 0;
    offer(label);
}

// 以單一存檔更新餘額及清除未完成回合。
function bank() {
    const r = state.round;
    if (!r) return;
    if (!r.unlimited) state.gold += r.win;
    state.round = null;
    save(state);
    clearActions();
    message(r.win ? T.paid + ' +' + r.win : r.note + '\n' + T.lost);
    if (!unlimited && state.gold < Math.min(...S.chips)) message(T.poor);
    bets = {};
    busy = false;
    refresh();
}

// 開局前固定押注和結果。
function start() {
    if (busy || state.round || !total(bets) || (!unlimited && total(bets) > state.gold)) return;
    state.round = roll(bets,S.debug ? S.force : '');
    state.round.unlimited = unlimited;
    if (!unlimited) state.gold -= total(bets);
    state.last = bets;
    save(state);
    play();
}

// 重用上局押注。
function repeat() {
    if (!total(state.last)) return message(T.empty);
    place({...state.last});
}

// 切換本機音效。
function toggleSound() {
    state.sound = !state.sound;
    save(state);
    refresh();
    tone(700);
}

// 要求確認後才清除目前遊戲的存檔。
function reset() {
    if (confirm(T.reset)) {
        localStorage.removeItem(saveKey);
        location.reload();
    }
}

// 初始化畫面、設定與平台事件。
function init() {
    validate();
    state = restore();
    if (S.debug) setupDeveloper();
    save(state);
    document.addEventListener('pointerdown',unlockAudio);
    S.board.forEach(makeTile);
    controls.push(el('spin'),el('clear'),el('repeat'));
    for (const value of S.chips) {
        // 更換籌碼面額。
        controls.push(button('chips',value,function selectChip() {
            chip = value;
            refresh();
        }));
    }
    for (const [id,p] of Object.entries(S.prizes)) {
        const row = document.createElement('div');
        const multiplier = p.pay || (id === 'crown' ? S.jackpot : '');
        row.textContent = p.icon+' '+T.names[id]+' · '+p.chance+'% '+(multiplier ? ' ×'+multiplier : '');
        el('odds').append(row);
        if (!p.pay) continue;
        // 只增加選取圖案的押注。
        const node = button('items','',function addChip() {
            place({...bets,[id]:(bets[id] || 0) + chip});
        });
        node.className = 'bet';
        node.setAttribute('aria-label',T.names[id]);
        const icon = document.createElement('span');
        icon.textContent = p.icon;
        fields[id] = document.createElement('b');
        node.append(icon,'×'+p.pay,fields[id]);
        controls.push(node);
    }
    const dialog = document.querySelector('dialog');
    el('help').onclick = dialog.showModal.bind(dialog);
    el('closeHelp').onclick = dialog.close.bind(dialog);
    el('reset').onclick = reset;
    el('spin').onclick = start;
    el('clear').onclick = place.bind(null,{});
    el('repeat').onclick = repeat;
    el('sound').onclick = toggleSound;
    message(S.debug ? T.test : state.gold < Math.min(...S.chips) ? T.poor : T.ready);
    refresh();
    if (state.round) {
        bets = state.round.bets;
        play();
    }
}

try {
    init();
} catch (error) {
    message(T.error + ' ' + error.message);
    el('spin').disabled = true;
}

