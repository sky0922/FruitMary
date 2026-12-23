// 可直接修改。機率單位為百分比，時間單位為毫秒。
const S = {
    initialGold: 1000,
    chips: [10, 50, 100],
    itemLimit: 500,
    totalLimit: 1000,
    // 從左上順時針排列，使用下方獎項代號
    board: [
        'bell','melon','cherry','crown','cherry','gem','orange',
        'cherry','orange','gift','gem','bell',
        'cherry','orange','melon','double','cherry','orange','seven',
        'cherry','melon','star','bell','orange'
    ],
    prizes: {
        cherry: { icon:'🍒', chance:30, pay:3 },
        orange: { icon:'🍊', chance:22.5, pay:4 },
        melon:  { icon:'🍉', chance:15, pay:6 },
        bell:   { icon:'🔔', chance:10, pay:9 },
        gem:    { icon:'💎', chance:5, pay:18 },
        seven:  { icon:'7', chance:2, pay:45 },
        star:   { icon:'⭐', chance:6 },
        gift:   { icon:'🎁', chance:5.4 },
        double: { icon:'×2', chance:4 },
        crown:  { icon:'👑', chance:0.1 }
    },
    jackpot: 100,
    // 左為格數或倍率，右為條件機率
    lucky: [[2,40],[3,25],[5,15],[8,8],['free',10],['all',2]],
    bonus: [[1,40],[2,30],[3,15],[5,10],[10,4],[20,1]],
    doubles: [[2,75],[3,20],[5,5]],
    gambleAttempts: 3,
    rounds: 3,
    spinMs: 4300,
    eventMs: 1400,
    jackpotMs: 6500,
    volume: 0.12,
    // 測試模式使用獨立存檔，force 可填獎項代號或 all、free
    debug: false,
    testCredits: [1000, 10000, 100000],
    simulationSizes: [10000, 100000, 1000000],
    batchSize: 3000,
    force: '',
    skipAnimation: false
};
