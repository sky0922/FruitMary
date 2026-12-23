// 在平台選定存檔之前辨識本機測試入口。
if (location.protocol === 'file:' && location.hash === '#debug') S.debug = true;

// 依設定建立測試控制項。
function setupDeveloper() {
    const panel = el('developer');
    panel.hidden = false;
    panel.open = !compactPanel();
    for (const id of [...Object.keys(S.prizes),'all','free']) {
        el('force').add(new Option(T.names[id] || T[id],id));
    }
    el('force').value = S.force;
    el('force').onchange = selectResult;
    el('preview').onclick = preview;
    el('unlimited').onchange = toggleUnlimited;
    el('skip').checked = S.skipAnimation;
    el('skip').onchange = toggleSkip;
    for (const n of S.testCredits) button('credits','+' + n.toLocaleString(),credit.bind(null,n));
    for (const n of S.simulationSizes) button('samples',n/10000+' 萬局',simulate.bind(null,n));
    selectResult();
}

// 判斷是否以浮動抽屜呈現。
function compactPanel() {
    return matchMedia('(max-width: 1199px)').matches;
}

// 更新後續手動回合使用的指定獎項。
function selectResult() {
    S.force = el('force').value;
    el('preview').disabled = !S.force;
}

// 只增加目前測試存檔的餘額。
function credit(n) {
    state.gold += n;
    save(state);
    refresh();
    message(T.test + ' +' + n.toLocaleString());
}

// 無限模式保留原餘額，關閉時撤掉超出可用餘額的押注。
function toggleUnlimited() {
    unlimited = el('unlimited').checked;
    if (!unlimited && total(bets) > state.gold) place({});
    refresh();
}

// 略過動畫時仍尊重作業系統的減少動態偏好。
function toggleSkip() {
    S.skipAnimation = el('skip').checked;
    reduced = motionPreference.matches || S.skipAnimation;
}

// 使用示範押注播放特效，不建立待領獎金或寫入回合。
async function preview() {
    if (busy || state.round || !S.force) return;
    const demo = roll(sampleBets(), S.force);
    const previous = [el('msg').textContent,el('win').textContent,reduced];
    const lit = document.querySelectorAll('.tile.active');
    if (compactPanel()) el('developer').open = false;
    busy = true;
    reduced = motionPreference.matches;
    refresh();
    try {
        darken();
        tiles[demo.stop].classList.add('active');
        const grand = S.force === 'all' || S.force === 'crown';
        const label = S.force === 'crown' ? T.jackpot : el('force').selectedOptions[0].text;
        if (demo.id === 'star') {
            for (const pos of demo.hits) tiles[pos].classList.add('active');
        }
        await celebrate(label + (demo.factor > 1 ? ' ×'+demo.factor : ''),grand,demo.win);
    } finally {
        darken();
        for (const tile of lit) tile.classList.add('active');
        message(previous[0]);
        el('win').textContent = previous[1];
        reduced = previous[2];
        busy = false;
        refresh();
    }
}

// 固定模擬開始時的押注配置。
function sampleBets() {
    if (total(bets)) return {...bets};
    const sample = {};
    for (const id of normal) sample[id] = Math.min(...S.chips);
    return sample;
}

// 分批模擬，讓瀏覽器能更新進度與處理操作。
async function simulate(count) {
    const sample = sampleBets();
    const stake = total(sample);
    const counts = {};
    for (const id of Object.keys(S.prizes)) counts[id] = 0;
    let won = 0;
    let hits = 0;
    for (const node of el('samples').children) node.disabled = true;
    try {
        for (let i = 0; i < count; i++) {
            const round = roll(sample);
            counts[round.id]++;
            won += round.win;
            if (round.win) hits++;
            if ((i+1) % S.batchSize === 0) {
                el('report').textContent = Math.floor((i+1)*100/count) + '%';
                await new Promise(requestAnimationFrame);
            }
        }
        const lines = [
            count.toLocaleString()+' 局 · 每局 '+stake,
            '總押注 '+(stake*count).toLocaleString()+' · 派獎 '+won.toLocaleString(),
            '回報率 '+(100*won/count/stake).toFixed(2)+'%',
            '有獎局 '+hits.toLocaleString()+' · '+(100*hits/count).toFixed(2)+'%',
            '首次停格次數'
        ];
        for (const [id,n] of Object.entries(counts)) {
            lines.push(T.names[id]+'  '+n.toLocaleString()+'  ('+(100*n/count).toFixed(2)+'%)');
        }
        el('report').textContent = lines.join('\n');
    } finally {
        for (const node of el('samples').children) node.disabled = false;
    }
}
