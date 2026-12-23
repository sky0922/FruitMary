// 純遊戲規則，不存取畫面或存檔。
const normal = Object.keys(S.prizes).filter(isNormal);

// 可下注的圖案具有派獎倍率。
function isNormal(id) {
    return S.prizes[id].pay > 0;
}

// 檢查抽獎表與盤面是否一致。
function validate() {
    const probabilities = [];
    for (const [id, prize] of Object.entries(S.prizes)) {
        if (!S.board.includes(id)) throw Error(id);
        probabilities.push([id, prize.chance]);
        if ('pay' in prize && !Number.isSafeInteger(prize.pay)) throw Error(id);
    }
    for (const table of [probabilities, S.lucky, S.bonus, S.doubles]) {
        let sum = 0;
        for (const [, weight] of table) {
            if (!Number.isFinite(weight) || weight < 0) throw Error('chance');
            sum += weight;
        }
        if (Math.abs(sum - 100) > 1e-8) throw Error('100%');
    }
    if (S.board.length !== 24 || !S.chips.length) throw Error('board');
    for (const chip of S.chips) {
        if (!Number.isSafeInteger(chip) || chip <= 0) throw Error('chips');
    }
}

// 依相對權重抽選，免費局重新依普通獎權重分配。
function draw(table) {
    let weight = 0;
    for (const [, n] of table) weight += n;
    let ticket = Math.random() * weight;
    for (const [value, n] of table) {
        ticket -= n;
        if (ticket < 0) return value;
    }
    throw Error('chance');
}

// 取得所有符合條件的停格編號。
function slots(id) {
    const list = [];
    S.board.forEach(function collect(key, index) {
        // 未指定圖案時收集全部普通格。
        if (id ? key === id : isNormal(key)) list.push(index);
    });
    return list;
}

// 隨機移除並回傳一格，避免同一格重複得獎。
function take(list) {
    return list.splice(Math.floor(Math.random() * list.length), 1)[0];
}

// 加總本局所有押注。
function total(bets) {
    let sum = 0;
    for (const id of normal) sum += bets[id] || 0;
    return sum;
}

// 抽出本局所有結果，保存後才播放動畫。
function roll(bets, forced = '') {
    const table = [];
    for (const [id, prize] of Object.entries(S.prizes)) table.push([id, prize.chance]);
    const override = ['all','free'].includes(forced);
    const id = override ? 'star' : forced || draw(table);
    const round = { id, stop:take(slots(id)), hits:[], win:0, tries:0, bets, factor:1 };
    if (id === 'crown') round.win = total(bets) * S.jackpot;
    if (id === 'gift') {
        round.factor = draw(S.bonus);
        round.win = total(bets) * round.factor;
    }
    if (isNormal(id)) round.hits.push(round.stop);
    if (id === 'star') {
        round.mode = override ? forced : draw(S.lucky);
        const pool = slots();
        if (round.mode === 'all') {
            for (const key of normal) round.hits.push(...slots(key));
        } else {
            for (let i = 0; i < round.mode && pool.length; i++) round.hits.push(take(pool));
        }
    }
    if (id === 'double' || round.mode === 'free') {
        if (id === 'double') round.factor = draw(S.doubles);
        const choices = [];
        for (const key of normal) choices.push([key, S.prizes[key].chance]);
        round.extra = take(slots(draw(choices)));
        round.hits.push(round.extra);
    }
    const paid = new Set();
    for (const index of round.hits) {
        const key = S.board[index];
        if (round.mode === 'all' && paid.has(key)) continue;
        paid.add(key);
        round.win += (bets[key] || 0) * S.prizes[key].pay * round.factor;
    }
    return round;
}
