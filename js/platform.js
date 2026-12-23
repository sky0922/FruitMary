// 本機平台介面，測試與正常存檔分離。
const saveKey = 'fruitMary.v1' + (S.debug ? '.test' : '');
let audioContext;

// 讀回未結算的回合，避免重整後重扣。
function restore() {
    return JSON.parse(localStorage.getItem(saveKey)) ||
        { gold:S.initialGold, last:{}, round:null, sound:true, position:0 };
}

// 使用單一快照同步保存餘額及待領獎金。
function save(snapshot) {
    localStorage.setItem(saveKey, JSON.stringify(snapshot));
}

// 透過使用者操作啟用音效。
function unlockAudio() {
    if (!window.AudioContext) return;
    audioContext ??= new AudioContext();
    if (audioContext.state === 'suspended') audioContext.resume();
}

// 合成短音並淡出，頻率單位為赫茲。
function tone(hz, seconds = .09) {
    if (!audioContext || !state.sound) return;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.frequency.value = hz;
    gain.gain.value = S.volume;
    gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + seconds);
    osc.connect(gain).connect(audioContext.destination);
    osc.start();
    osc.stop(audioContext.currentTime + seconds);
}
