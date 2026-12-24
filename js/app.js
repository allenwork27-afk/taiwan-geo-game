/**
 * 《台灣小旅行！板橋出發去宜蘭》主程式邏輯
 * 全遊戲介面文字皆使用台灣國小標準注音，並支援語音朗讀與本機進度存檔。
 */
(function (global) {
  'use strict';

  const ZY = global.ZY;
  const SFX = global.SFX;
  const { REGIONS, COUNTIES, COUNTY_MAP } = global.TAIWAN_DATA;
  const { ROUTES } = global.TRIP_DATA;
  const { QUESTIONS } = global.QUIZ_DATA;
  const MAP = global.TAIWAN_MAP;

  const STORAGE_KEY = 'taiwan_geo_game_v1';

  // ===== 遊戲持久化進度 =====
  let progress = loadProgress();

  // ===== 畫面狀態 =====
  const state = {
    view: 'home', // home | trip | explore | find | quiz | passport
    largeText: false,
    hideZhuyin: false,

    // 模式一：板橋→宜蘭小旅行
    tripRouteId: null, // null（選擇路線）| 'train' | 'car'
    tripStopIndex: 0,
    tripAnswered: false,
    tripFeedback: null,
    tripOptions: [],
    tripFinished: false,

    // 模式二：台灣地圖探索
    exploreRegion: 'all',
    exploreSelected: 'yilan',
    exploreHovered: null,

    // 模式三：地圖找找看
    findDifficulty: 'easy', // easy | all
    findQueue: [],
    findIndex: 0,
    findScore: 0,
    findSolved: false,
    findFeedback: null,
    findFinished: false,

    // 模式四：特色與交通大考驗
    quizQueue: [],
    quizIndex: 0,
    quizScore: 0,
    quizAnswered: false,
    quizFeedback: null,
    quizCurrentOptions: [],
    quizFinished: false
  };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          stars: Number(parsed.stars) || 0,
          explored: Array.isArray(parsed.explored) ? parsed.explored : [],
          stamps: Array.isArray(parsed.stamps) ? parsed.stamps : [],
          completedRoutes: Array.isArray(parsed.completedRoutes) ? parsed.completedRoutes : []
        };
      }
    } catch (e) {}
    return { stars: 0, explored: [], stamps: [], completedRoutes: [] };
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (e) {}
  }

  function addStars(n) {
    progress.stars += n;
    saveProgress();
    renderTopBar();
  }

  function markExplored(countyId) {
    if (!progress.explored.includes(countyId)) {
      progress.explored.push(countyId);
      progress.stars += 1;
      saveProgress();
      renderTopBar();
      return true;
    }
    return false;
  }

  function earnStamp(stampId) {
    if (!progress.stamps.includes(stampId)) {
      progress.stamps.push(stampId);
      progress.stars += 2;
      saveProgress();
      renderTopBar();
      return true;
    }
    return false;
  }

  function markRouteComplete(routeId) {
    if (!progress.completedRoutes.includes(routeId)) {
      progress.completedRoutes.push(routeId);
      progress.stars += 5;
      saveProgress();
      renderTopBar();
    }
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ===== 撒花特效 =====
  function launchConfetti(count) {
    const layer = document.getElementById('confetti-layer');
    if (!layer) return;
    const colors = ['#FF7043', '#FFCA28', '#66BB6A', '#42A5F5', '#AB47BC', '#EC407A'];
    const total = count || 36;
    for (let i = 0; i < total; i++) {
      const el = document.createElement('div');
      el.className = 'confetti-piece';
      el.style.left = `${Math.random() * 100}%`;
      el.style.background = colors[i % colors.length];
      el.style.animationDelay = `${Math.random() * 0.45}s`;
      el.style.width = `${8 + Math.random() * 8}px`;
      el.style.height = `${8 + Math.random() * 10}px`;
      layer.appendChild(el);
      setTimeout(() => el.remove(), 2700);
    }
  }

  // ===== 切換畫面 =====
  function go(view) {
    SFX.stopSpeak();
    SFX.click();
    state.view = view;
    renderTopBar();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ===== 頂部導覽列 =====
  function renderTopBar() {
    const el = document.getElementById('top-bar');
    const muted = SFX.isMuted();

    el.innerHTML = `
      <button class="brand-btn" id="btn-home" type="button">
        <span class="brand-emoji">🚂</span>
        <span>${ZY.render('台(ㄊㄞˊ)灣(ㄨㄢ)小(ㄒㄧㄠˇ)旅(ㄌㄩˇ)行(ㄒㄧㄥˊ)！')}</span>
      </button>
      <div class="top-controls">
        <button class="star-counter" id="btn-passport" type="button" title="旅行護照">
          <span>⭐ ${progress.stars}</span>
          <span>${ZY.render('護(ㄏㄨˋ)照(ㄓㄠˋ)')}</span>
        </button>
        <button class="icon-toggle ${!state.hideZhuyin ? 'is-on' : ''}" id="btn-toggle-zy" type="button">
          ${ZY.render(state.hideZhuyin ? '注(ㄓㄨˋ)音(ㄧㄣ)：關(ㄍㄨㄢ)' : '注(ㄓㄨˋ)音(ㄧㄣ)：開(ㄎㄞ)')}
        </button>
        <button class="icon-toggle ${state.largeText ? 'is-on' : ''}" id="btn-toggle-size" type="button">
          ${ZY.render(state.largeText ? '大(ㄉㄚˋ)字(ㄗˋ)：開(ㄎㄞ)' : '大(ㄉㄚˋ)字(ㄗˋ)')}
        </button>
        <button class="icon-toggle ${!muted ? 'is-on' : ''}" id="btn-toggle-mute" type="button">
          ${muted ? '🔇 ' + ZY.render('靜(ㄐㄧㄥˋ)音(ㄧㄣ)') : '🔊 ' + ZY.render('聲(ㄕㄥ)音(ㄧㄣ)')}
        </button>
      </div>
    `;

    document.getElementById('btn-home').addEventListener('click', () => go('home'));
    document.getElementById('btn-passport').addEventListener('click', () => go('passport'));
    document.getElementById('btn-toggle-zy').addEventListener('click', () => {
      SFX.click();
      state.hideZhuyin = !state.hideZhuyin;
      document.body.classList.toggle('hide-zhuyin', state.hideZhuyin);
      renderTopBar();
    });
    document.getElementById('btn-toggle-size').addEventListener('click', () => {
      SFX.click();
      state.largeText = !state.largeText;
      document.body.classList.toggle('large-text', state.largeText);
      renderTopBar();
    });
    document.getElementById('btn-toggle-mute').addEventListener('click', () => {
      SFX.setMuted(!SFX.isMuted());
      if (!SFX.isMuted()) SFX.click();
      renderTopBar();
    });
  }

  // ===== 主畫面分派 =====
  function renderMain() {
    const main = document.getElementById('main-view');
    if (state.view === 'home') renderHome(main);
    else if (state.view === 'trip') renderTrip(main);
    else if (state.view === 'explore') renderExplore(main);
    else if (state.view === 'find') renderFind(main);
    else if (state.view === 'quiz') renderQuiz(main);
    else if (state.view === 'passport') renderPassport(main);
  }

  // =========================================================
  // 畫面 0：首頁大廳
  // =========================================================
  function renderHome(main) {
    const exploredCount = progress.explored.length;
    const stampCount = progress.stamps.length;
    const totalStamps = Object.values(ROUTES).reduce((sum, r) => sum + r.stops.length, 0);

    main.innerHTML = `
      <section class="home-hero">
        <div class="hero-text">
          <div class="hero-badge">🎉 ${ZY.render('這(ㄓㄜˋ)週(ㄓㄡ)入(ㄖㄨˋ)住(ㄓㄨˋ)宜(ㄧˊ)蘭(ㄌㄢˊ)美(ㄇㄟˇ)滿(ㄇㄢˇ)小(ㄒㄧㄠˇ)窩(ㄨㄛ)囉(˙ㄌㄨㄛ)！')}</div>
          <h1 class="hero-title">${ZY.render('小(ㄒㄧㄠˇ)一(ㄧ)台(ㄊㄞˊ)灣(ㄨㄢ)地(ㄉㄧˋ)理(ㄌㄧˇ)大(ㄉㄚˋ)冒(ㄇㄠˋ)險(ㄒㄧㄢˇ)')}</h1>
          <p class="hero-desc">
            ${ZY.render('從(ㄘㄨㄥˊ)板(ㄅㄢˇ)橋(ㄑㄧㄠˊ)出(ㄔㄨ)發(ㄈㄚ)住(ㄓㄨˋ)進(ㄐㄧㄣˋ)「宜(ㄧˊ)蘭(ㄌㄢˊ)美(ㄇㄟˇ)滿(ㄇㄢˇ)小(ㄒㄧㄠˇ)窩(ㄨㄛ)」，還(ㄏㄞˊ)要(ㄧㄠˋ)去(ㄑㄩˋ)玩(ㄨㄢˊ)溪(ㄒㄧ)和(ㄏㄜˊ)水(ㄕㄨㄟˇ)產(ㄔㄢˇ)、奇(ㄑㄧˊ)麗(ㄌㄧˋ)灣(ㄨㄢ)珍(ㄓㄣ)奶(ㄋㄞˇ)和(ㄏㄢˋ)蠟(ㄌㄚˋ)筆(ㄅㄧˇ)城(ㄔㄥˊ)堡(ㄅㄠˇ)，順(ㄕㄨㄣˋ)便(ㄅㄧㄢˋ)認(ㄖㄣˋ)識(ㄕˋ)全(ㄑㄩㄢˊ)台(ㄊㄞˊ)灣(ㄨㄢ)喔(˙ㄛ)！')}
          </p>
        </div>
        <div class="hero-visual">
          <div class="hero-route-icons">🏰 🦑 🧋 🖍️ 🫧</div>
          <button class="btn btn-primary" id="hero-start-trip" type="button">
            ${ZY.render('馬(ㄇㄚˇ)上(ㄕㄤˋ)去(ㄑㄩˋ)宜(ㄧˊ)蘭(ㄌㄢˊ)探(ㄊㄢˋ)險(ㄒㄧㄢˇ)！')}
          </button>
        </div>
      </section>

      <section class="mode-grid">
        <button class="mode-card card-trip" id="card-go-trip" type="button">
          <div class="mode-card-head">
            <span class="mode-emoji">🏰</span>
            <span class="mode-ribbon">⭐ ${ZY.render('本(ㄅㄣˇ)週(ㄓㄡ)專(ㄓㄨㄢ)屬(ㄕㄨˇ)')} (${stampCount}/${totalStamps})</span>
          </div>
          <div class="mode-title">${ZY.render('美(ㄇㄟˇ)滿(ㄇㄢˇ)小(ㄒㄧㄠˇ)窩(ㄨㄛ)＆蘇(ㄙㄨ)澳(ㄠˋ)觀(ㄍㄨㄢ)光(ㄍㄨㄤ)工(ㄍㄨㄥ)廠(ㄔㄤˇ)小(ㄒㄧㄠˇ)旅(ㄌㄩˇ)行(ㄒㄧㄥˊ)')}</div>
          <div class="mode-desc">${ZY.render('三(ㄙㄢ)條(ㄊㄧㄠˊ)路(ㄌㄨˋ)線(ㄒㄧㄢˋ)：觀(ㄍㄨㄢ)光(ㄍㄨㄤ)工(ㄍㄨㄥ)廠(ㄔㄤˇ)尋(ㄒㄩㄣˊ)寶(ㄅㄠˇ)（溪(ㄒㄧ)和(ㄏㄜˊ)・奇(ㄑㄧˊ)麗(ㄌㄧˋ)灣(ㄨㄢ)・蠟(ㄌㄚˋ)筆(ㄅㄧˇ)城(ㄔㄥˊ)堡(ㄅㄠˇ)）、開(ㄎㄞ)車(ㄔㄜ)過(ㄍㄨㄛˋ)雪(ㄒㄩㄝˇ)隧(ㄙㄨㄟˋ)、搭(ㄉㄚ)火(ㄏㄨㄛˇ)車(ㄔㄜ)看(ㄎㄢˋ)海(ㄏㄞˇ)！')}</div>
          <div class="mode-cta">
            <span>${ZY.render('點(ㄉㄧㄢˇ)我(ㄨㄛˇ)出(ㄔㄨ)發(ㄈㄚ)')} ➔</span>
          </div>
        </button>

        <button class="mode-card card-explore" id="card-go-explore" type="button">
          <div class="mode-card-head">
            <span class="mode-emoji">🗺️</span>
            <span class="mode-ribbon">${ZY.render('已(ㄧˇ)認(ㄖㄣˋ)識(ㄕˋ)')} ${exploredCount}/22</span>
          </div>
          <div class="mode-title">${ZY.render('台(ㄊㄞˊ)灣(ㄨㄢ)環(ㄏㄨㄢˊ)島(ㄉㄠˇ)地(ㄉㄧˋ)圖(ㄊㄨˊ)探(ㄊㄢˋ)索(ㄙㄨㄛˇ)')}</div>
          <div class="mode-desc">${ZY.render('點(ㄉㄧㄢˇ)點(ㄉㄧㄢˇ)台(ㄊㄞˊ)灣(ㄨㄢ) 22 個(˙ㄍㄜ)縣(ㄒㄧㄢˋ)市(ㄕˋ)，聽(ㄊㄧㄥ)聽(ㄊㄧㄥ)各(ㄍㄜˋ)地(ㄉㄧˋ)好(ㄏㄠˇ)吃(ㄔ)美(ㄇㄟˇ)食(ㄕˊ)、好(ㄏㄠˇ)玩(ㄨㄢˊ)景(ㄐㄧㄥˇ)點(ㄉㄧㄢˇ)和(ㄏㄢˋ)地(ㄉㄧˋ)理(ㄌㄧˇ)小(ㄒㄧㄠˇ)故(ㄍㄨˋ)事(ㄕˋ)！')}</div>
          <div class="mode-cta">
            <span>${ZY.render('打(ㄉㄚˇ)開(ㄎㄞ)台(ㄊㄞˊ)灣(ㄨㄢ)地(ㄉㄧˋ)圖(ㄊㄨˊ)')} ➔</span>
          </div>
        </button>

        <button class="mode-card card-find" id="card-go-find" type="button">
          <div class="mode-card-head">
            <span class="mode-emoji">🧭</span>
            <span class="mode-ribbon">${ZY.render('認(ㄖㄣˋ)識(ㄕˋ)方(ㄈㄤ)位(ㄨㄟˋ)')}</span>
          </div>
          <div class="mode-title">${ZY.render('地(ㄉㄧˋ)圖(ㄊㄨˊ)找(ㄓㄠˇ)找(ㄓㄠˇ)看(ㄎㄢˋ)在(ㄗㄞˋ)哪(ㄋㄚˇ)裡(ㄌㄧˇ)？')}</div>
          <div class="mode-desc">${ZY.render('宜(ㄧˊ)蘭(ㄌㄢˊ)、新(ㄒㄧㄣ)北(ㄅㄟˇ)、台(ㄊㄞˊ)中(ㄓㄨㄥ)、屏(ㄆㄧㄥˊ)東(ㄉㄨㄥ)在(ㄗㄞˋ)哪(ㄋㄚˇ)裡(ㄌㄧˇ)呢(˙ㄋㄜ)？點(ㄉㄧㄢˇ)錯(ㄘㄨㄛˋ)會(ㄏㄨㄟˋ)提(ㄊㄧˊ)示(ㄕˋ)東(ㄉㄨㄥ)西(ㄒㄧ)南(ㄋㄢˊ)北(ㄅㄟˇ)方(ㄈㄤ)向(ㄒㄧㄤˋ)喔(˙ㄛ)！')}</div>
          <div class="mode-cta">
            <span>${ZY.render('開(ㄎㄞ)始(ㄕˇ)找(ㄓㄠˇ)找(ㄓㄠˇ)看(ㄎㄢˋ)')} ➔</span>
          </div>
        </button>

        <button class="mode-card card-quiz" id="card-go-quiz" type="button">
          <div class="mode-card-head">
            <span class="mode-emoji">🎒</span>
            <span class="mode-ribbon">${ZY.render('賺(ㄓㄨㄢˋ)星(ㄒㄧㄥ)星(ㄒㄧㄥ)')} ⭐</span>
          </div>
          <div class="mode-title">${ZY.render('台(ㄊㄞˊ)灣(ㄨㄢ)特(ㄊㄜˋ)色(ㄙㄜˋ)＆交(ㄐㄧㄠ)通(ㄊㄨㄥ)大(ㄉㄚˋ)考(ㄎㄠˇ)驗(ㄧㄢˋ)')}</div>
          <div class="mode-desc">${ZY.render('高(ㄍㄠ)鐵(ㄊㄧㄝˇ)、火(ㄏㄨㄛˇ)車(ㄔㄜ)、雪(ㄒㄩㄝˇ)山(ㄕㄢ)隧(ㄙㄨㄟˋ)道(ㄉㄠˋ)、蘇(ㄙㄨ)澳(ㄠˋ)冷(ㄌㄥˇ)泉(ㄑㄩㄢˊ)……三(ㄙㄢ)選(ㄒㄩㄢˇ)一(ㄧ)趣(ㄑㄩˋ)味(ㄨㄟˋ)問(ㄨㄣˋ)答(ㄉㄚˊ)拿(ㄋㄚˊ)獎(ㄐㄧㄤˇ)牌(ㄆㄞˊ)！')}</div>
          <div class="mode-cta">
            <span>${ZY.render('挑(ㄊㄧㄠˇ)戰(ㄓㄢˋ)大(ㄉㄚˋ)考(ㄎㄠˇ)驗(ㄧㄢˋ)')} ➔</span>
          </div>
        </button>
      </section>
    `;

    document.getElementById('hero-start-trip').addEventListener('click', () => {
      state.tripRouteId = null;
      go('trip');
    });
    document.getElementById('card-go-trip').addEventListener('click', () => {
      state.tripRouteId = null;
      go('trip');
    });
    document.getElementById('card-go-explore').addEventListener('click', () => go('explore'));
    document.getElementById('card-go-find').addEventListener('click', () => {
      startFindGame(state.findDifficulty);
      go('find');
    });
    document.getElementById('card-go-quiz').addEventListener('click', () => {
      startQuizGame();
      go('quiz');
    });
  }

  // =========================================================
  // 模式一：板橋出發！宜蘭羅東、蘇澳小旅行
  // =========================================================
  function startTripRoute(routeId) {
    state.tripRouteId = routeId;
    state.tripStopIndex = 0;
    state.tripFinished = false;
    setupTripStop(0);
    if (routeId === 'train') SFX.train();
    else SFX.car();
    renderMain();
  }

  function setupTripStop(index) {
    const route = ROUTES[state.tripRouteId];
    const stop = route.stops[index];
    state.tripStopIndex = index;
    state.tripAnswered = false;
    state.tripFeedback = null;
    state.tripOptions = shuffle(stop.options);
  }

  function renderTrip(main) {
    if (!state.tripRouteId) {
      renderTripRoutePicker(main);
      return;
    }

    const route = ROUTES[state.tripRouteId];

    if (state.tripFinished) {
      const routeIds = ['factory', 'car', 'train'];
      const nextRouteId = routeIds[(routeIds.indexOf(state.tripRouteId) + 1) % routeIds.length];
      const otherRoute = ROUTES[nextRouteId];
      main.innerHTML = `
        <div class="section-header">
          <h2 class="section-title">${route.icon} ${ZY.render(route.title)}</h2>
          <button class="btn btn-soft btn-sm" id="btn-trip-back" type="button">⬅️ ${ZY.render('回(ㄏㄨㄟˊ)選(ㄒㄩㄢˇ)路(ㄌㄨˋ)線(ㄒㄧㄢˋ)')}</button>
        </div>
        <div class="celebrate-card">
          <div class="celebrate-trophy">🏆</div>
          <h2 class="celebrate-title">${ZY.render('太(ㄊㄞˋ)棒(ㄅㄤˋ)了(˙ㄌㄜ)！這(ㄓㄜˋ)條(ㄊㄧㄠˊ)路(ㄌㄨˋ)線(ㄒㄧㄢˋ)全(ㄑㄩㄢˊ)破(ㄆㄛˋ)關(ㄍㄨㄢ)囉(˙ㄌㄨㄛ)！')}</h2>
          <p class="celebrate-desc">
            ${ZY.render('你(ㄋㄧˇ)成(ㄔㄥˊ)功(ㄍㄨㄥ)收(ㄕㄡ)集(ㄐㄧˊ)了(˙ㄌㄜ)這(ㄓㄜˋ)條(ㄊㄧㄠˊ)路(ㄌㄨˋ)線(ㄒㄧㄢˋ)的(˙ㄉㄜ)全(ㄑㄩㄢˊ)部(ㄅㄨˋ)旅(ㄌㄩˇ)行(ㄒㄧㄥˊ)紀(ㄐㄧˋ)念(ㄋㄧㄢˋ)章(ㄓㄤ)！這(ㄓㄜˋ)週(ㄓㄡ)住(ㄓㄨˋ)進(ㄐㄧㄣˋ)美(ㄇㄟˇ)滿(ㄇㄢˇ)小(ㄒㄧㄠˇ)窩(ㄨㄛ)、去(ㄑㄩˋ)玩(ㄨㄢˊ)觀(ㄍㄨㄢ)光(ㄍㄨㄤ)工(ㄍㄨㄥ)廠(ㄔㄤˇ)時(ㄕˊ)，記(ㄐㄧˋ)得(˙ㄉㄜ)找(ㄓㄠˇ)找(ㄓㄠˇ)剛(ㄍㄤ)剛(ㄍㄤ)學(ㄒㄩㄝˊ)過(ㄍㄨㄛˋ)的(˙ㄉㄜ)地(ㄉㄧˋ)方(ㄈㄤ)喔(˙ㄛ)！')}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            <button class="btn btn-blue" id="btn-try-other" type="button">
              ${otherRoute.icon} ${ZY.render('換(ㄏㄨㄢˋ)玩(ㄨㄢˊ)')}：${ZY.render(otherRoute.title)}
            </button>
            <button class="btn btn-primary" id="btn-replay-route" type="button">
              🔁 ${ZY.render('再(ㄗㄞˋ)玩(ㄨㄢˊ)一(ㄧ)次(ㄘˋ)')}
            </button>
            <button class="btn btn-soft" id="btn-go-home" type="button">
              🏠 ${ZY.render('回(ㄏㄨㄟˊ)首(ㄕㄡˇ)頁(ㄧㄝˋ)')}
            </button>
          </div>
        </div>
      `;
      document.getElementById('btn-trip-back').addEventListener('click', () => {
        state.tripRouteId = null;
        renderMain();
      });
      document.getElementById('btn-try-other').addEventListener('click', () => startTripRoute(nextRouteId));
      document.getElementById('btn-replay-route').addEventListener('click', () => startTripRoute(state.tripRouteId));
      document.getElementById('btn-go-home').addEventListener('click', () => go('home'));
      return;
    }

    const stop = route.stops[state.tripStopIndex];
    const isLast = state.tripStopIndex === route.stops.length - 1;

    // 組合動態路線 SVG
    const routeSvg = buildTripRouteSvg(route, state.tripStopIndex);

    // 集章列
    const stampsHtml = route.stops
      .map((s) => {
        const has = progress.stamps.includes(s.id);
        return `<span class="stamp-pill ${has ? 'earned' : ''}">${has ? s.icon : '⭕'} ${ZY.render(s.stampName)}</span>`;
      })
      .join('');

    // 問答選項
    const optionsHtml = state.tripOptions
      .map((opt, idx) => {
        let cls = 'option-btn';
        if (state.tripAnswered && opt.correct) cls += ' is-correct';
        return `<button class="${cls}" data-idx="${idx}" type="button" ${state.tripAnswered ? 'disabled' : ''}>${ZY.render(opt.text)}</button>`;
      })
      .join('');

    const feedbackHtml = state.tripFeedback
      ? `<div class="feedback-banner ${state.tripFeedback.ok ? 'ok' : 'try'}">${ZY.render(state.tripFeedback.msg)}</div>`
      : '';

    const nextBtnHtml = state.tripAnswered
      ? `<div style="margin-top:14px;display:flex;justify-content:flex-end;">
           <button class="btn btn-green" id="btn-next-stop" type="button">
             ${isLast ? '🏆 ' + ZY.render('領(ㄌㄧㄥˇ)取(ㄑㄩˇ)旅(ㄌㄩˇ)行(ㄒㄧㄥˊ)大(ㄉㄚˋ)獎(ㄐㄧㄤˇ)牌(ㄆㄞˊ)！') : route.icon + ' ' + ZY.render('開(ㄎㄞ)往(ㄨㄤˇ)下(ㄒㄧㄚˋ)一(ㄧ)站(ㄓㄢˋ)！') + ' ➔'}
           </button>
         </div>`
      : '';

    main.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">${route.icon} ${ZY.render(route.title)}</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-soft btn-sm" id="btn-switch-route" type="button">🔄 ${ZY.render('換(ㄏㄨㄢˋ)交(ㄐㄧㄠ)通(ㄊㄨㄥ)工(ㄍㄨㄥ)具(ㄐㄩˋ)')}</button>
          <button class="btn btn-soft btn-sm" id="btn-back-home" type="button">🏠 ${ZY.render('回(ㄏㄨㄟˊ)首(ㄕㄡˇ)頁(ㄧㄝˋ)')}</button>
        </div>
      </div>

      <div class="trip-layout">
        <div class="trip-map-card">
          ${routeSvg}
          <div class="stamp-tray">
            ${stampsHtml}
          </div>
        </div>

        <div class="trip-story-card">
          <div class="stop-header">
            <span class="stop-badge">${ZY.render('第(ㄉㄧˋ)')} ${state.tripStopIndex + 1} / ${route.stops.length} ${ZY.render('站(ㄓㄢˋ)')}・${ZY.render(stop.county)}</span>
            <button class="btn btn-speak btn-sm" id="btn-speak-stop" type="button">🔊 ${ZY.render('唸(ㄋㄧㄢˋ)給(ㄍㄟˇ)我(ㄨㄛˇ)聽(ㄊㄧㄥ)')}</button>
          </div>
          <h3 class="stop-name">${stop.icon} ${ZY.render(stop.name)}</h3>

          <div class="story-bubble">${ZY.render(stop.story)}</div>
          <div class="geo-tip-box">${ZY.render(stop.geoTip)}</div>

          <div class="mini-quiz-box">
            <div class="mini-quiz-q">🎯 ${ZY.render('集(ㄐㄧˊ)章(ㄓㄤ)小(ㄒㄧㄠˇ)任(ㄖㄣˋ)務(ㄨˋ)：')}${ZY.render(stop.question)}</div>
            <div class="option-list">${optionsHtml}</div>
            ${feedbackHtml}
            ${nextBtnHtml}
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-switch-route').addEventListener('click', () => {
      SFX.stopSpeak();
      SFX.click();
      state.tripRouteId = null;
      renderMain();
    });
    document.getElementById('btn-back-home').addEventListener('click', () => go('home'));
    document.getElementById('btn-speak-stop').addEventListener('click', () => {
      SFX.speak(`${stop.name}。${stop.story} ${stop.geoTip} 小任務：${stop.question}`);
    });

    // 點擊地圖上的站點可以直接切換回看
    main.querySelectorAll('.trip-station-node').forEach((node) => {
      node.addEventListener('click', () => {
        const idx = Number(node.getAttribute('data-stop-idx'));
        if (!Number.isNaN(idx) && idx !== state.tripStopIndex) {
          SFX.pop();
          setupTripStop(idx);
          renderMain();
        }
      });
    });

    // 選項點擊
    main.querySelectorAll('.option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-idx'));
        const opt = state.tripOptions[idx];
        if (opt.correct) {
          SFX.correct();
          SFX.stamp();
          state.tripAnswered = true;
          const isNew = earnStamp(stop.id);
          state.tripFeedback = {
            ok: true,
            msg: (isNew ? '🎉 蓋(ㄍㄞˋ)章(ㄓㄤ)成(ㄔㄥˊ)功(ㄍㄨㄥ)！+2 ⭐ ' : '🎉 ') + stop.correctMsg
          };
          launchConfetti(20);
          renderMain();
        } else {
          SFX.wrong();
          btn.classList.add('is-wrong');
          state.tripFeedback = {
            ok: false,
            msg: '😊 差(ㄔㄚ)一(ㄧ)點(ㄉㄧㄢˇ)點(ㄉㄧㄢˇ)喔(˙ㄛ)！看(ㄎㄢˋ)看(ㄎㄢˋ)上(ㄕㄤˋ)面(ㄇㄧㄢˋ)的(˙ㄉㄜ)小(ㄒㄧㄠˇ)故(ㄍㄨˋ)事(ㄕˋ)，再(ㄗㄞˋ)選(ㄒㄩㄢˇ)一(ㄧ)次(ㄘˋ)吧(˙ㄅㄚ)！'
          };
          const fb = main.querySelector('.feedback-banner');
          if (fb) {
            fb.className = 'feedback-banner try';
            fb.innerHTML = ZY.render(state.tripFeedback.msg);
          } else {
            const box = main.querySelector('.mini-quiz-box');
            const div = document.createElement('div');
            div.className = 'feedback-banner try';
            div.innerHTML = ZY.render(state.tripFeedback.msg);
            box.appendChild(div);
          }
        }
      });
    });

    const nextBtn = document.getElementById('btn-next-stop');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        SFX.stopSpeak();
        if (isLast) {
          SFX.fanfare();
          markRouteComplete(route.id);
          state.tripFinished = true;
          launchConfetti(60);
          renderMain();
        } else {
          if (route.id === 'train') SFX.train();
          else SFX.car();
          setupTripStop(state.tripStopIndex + 1);
          renderMain();
        }
      });
    }
  }

  function renderTripRoutePicker(main) {
    const facDone = progress.completedRoutes.includes('factory');
    const carDone = progress.completedRoutes.includes('car');
    const trainDone = progress.completedRoutes.includes('train');

    main.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🧳 ${ZY.render('板(ㄅㄢˇ)橋(ㄑㄧㄠˊ)出(ㄔㄨ)發(ㄈㄚ)！美(ㄇㄟˇ)滿(ㄇㄢˇ)小(ㄒㄧㄠˇ)窩(ㄨㄛ)＆蘇(ㄙㄨ)澳(ㄠˋ)觀(ㄍㄨㄢ)光(ㄍㄨㄤ)工(ㄍㄨㄥ)廠(ㄔㄤˇ)')}</h2>
        <button class="btn btn-soft btn-sm" id="btn-picker-home" type="button">🏠 ${ZY.render('回(ㄏㄨㄟˊ)首(ㄕㄡˇ)頁(ㄧㄝˋ)')}</button>
      </div>

      <div class="route-picker-grid">
        <div class="route-choice-card route-factory" id="pick-factory" role="button" tabindex="0">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:2.9rem;">🏰</span>
            ${facDone ? `<span class="mode-ribbon">🏆 ${ZY.render('已(ㄧˇ)完(ㄨㄢˊ)成(ㄔㄥˊ)')}</span>` : `<span class="mode-ribbon">⭐ ${ZY.render('本(ㄅㄣˇ)週(ㄓㄡ)必(ㄅㄧˋ)玩(ㄨㄢˊ)')}</span>`}
          </div>
          <h3 style="margin:0;font-size:1.35rem;line-height:1.5;">${ZY.render(ROUTES.factory.title)}</h3>
          <div style="color:#7b1fa2;font-weight:700;font-size:1.02rem;">${ZY.render(ROUTES.factory.subtitle)}</div>
          <p style="margin:0;font-size:1.05rem;line-height:1.82;color:#475569;">${ZY.render(ROUTES.factory.desc)}</p>
          <div style="margin-top:auto;padding-top:8px;">
            <span class="btn btn-purple" style="width:100%;">🖍️ ${ZY.render('觀(ㄍㄨㄢ)光(ㄍㄨㄤ)工(ㄍㄨㄥ)廠(ㄔㄤˇ)尋(ㄒㄩㄣˊ)寶(ㄅㄠˇ)！')}</span>
          </div>
        </div>

        <div class="route-choice-card route-car" id="pick-car" role="button" tabindex="0">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:2.9rem;">🚗</span>
            ${carDone ? `<span class="mode-ribbon">🏆 ${ZY.render('已(ㄧˇ)完(ㄨㄢˊ)成(ㄔㄥˊ)')}</span>` : `<span class="mode-ribbon">${ZY.render('5 個(˙ㄍㄜ)印(ㄧㄣˋ)章(ㄓㄤ)')}</span>`}
          </div>
          <h3 style="margin:0;font-size:1.35rem;line-height:1.5;">${ZY.render(ROUTES.car.title)}</h3>
          <div style="color:#1565c0;font-weight:700;font-size:1.02rem;">${ZY.render(ROUTES.car.subtitle)}</div>
          <p style="margin:0;font-size:1.05rem;line-height:1.82;color:#475569;">${ZY.render(ROUTES.car.desc)}</p>
          <div style="margin-top:auto;padding-top:8px;">
            <span class="btn btn-blue" style="width:100%;">🚗 ${ZY.render('開(ㄎㄞ)車(ㄔㄜ)過(ㄍㄨㄛˋ)雪(ㄒㄩㄝˇ)隧(ㄙㄨㄟˋ)！')}</span>
          </div>
        </div>

        <div class="route-choice-card route-train" id="pick-train" role="button" tabindex="0">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:2.9rem;">🚆</span>
            ${trainDone ? `<span class="mode-ribbon">🏆 ${ZY.render('已(ㄧˇ)完(ㄨㄢˊ)成(ㄔㄥˊ)')}</span>` : `<span class="mode-ribbon">${ZY.render('6 個(˙ㄍㄜ)印(ㄧㄣˋ)章(ㄓㄤ)')}</span>`}
          </div>
          <h3 style="margin:0;font-size:1.35rem;line-height:1.5;">${ZY.render(ROUTES.train.title)}</h3>
          <div style="color:#c2410c;font-weight:700;font-size:1.02rem;">${ZY.render(ROUTES.train.subtitle)}</div>
          <p style="margin:0;font-size:1.05rem;line-height:1.82;color:#475569;">${ZY.render(ROUTES.train.desc)}</p>
          <div style="margin-top:auto;padding-top:8px;">
            <span class="btn btn-primary" style="width:100%;">🚆 ${ZY.render('搭(ㄉㄚ)火(ㄏㄨㄛˇ)車(ㄔㄜ)出(ㄔㄨ)發(ㄈㄚ)！')}</span>
          </div>
        </div>
      </div>

      <div class="trip-compare-box">
        <strong>💡 ${ZY.render('本(ㄅㄣˇ)週(ㄓㄡ)旅(ㄌㄩˇ)行(ㄒㄧㄥˊ)小(ㄒㄧㄠˇ)地(ㄉㄧˋ)圖(ㄊㄨˊ)說(ㄕㄨㄛ)明(ㄇㄧㄥˊ)：')}</strong><br>
        ${ZY.render('先(ㄒㄧㄢ)從(ㄘㄨㄥˊ)板(ㄅㄢˇ)橋(ㄑㄧㄠˊ)穿(ㄔㄨㄢ)過(ㄍㄨㄛˋ)雪(ㄒㄩㄝˇ)山(ㄕㄢ)隧(ㄙㄨㄟˋ)道(ㄉㄠˋ)或(ㄏㄨㄛˋ)搭(ㄉㄚ)火(ㄏㄨㄛˇ)車(ㄔㄜ)到(ㄉㄠˋ)宜(ㄧˊ)蘭(ㄌㄢˊ)，入(ㄖㄨˋ)住(ㄓㄨˋ)冬(ㄉㄨㄥ)山(ㄕㄢ)鄉(ㄒㄧㄤ)的(˙ㄉㄜ)「美(ㄇㄟˇ)滿(ㄇㄢˇ)小(ㄒㄧㄠˇ)窩(ㄨㄛ)」，再(ㄗㄞˋ)去(ㄑㄩˋ)玩(ㄨㄢˊ)靠(ㄎㄠˋ)近(ㄐㄧㄣˋ)海(ㄏㄞˇ)邊(ㄅㄧㄢ)的(˙ㄉㄜ)五(ㄨˇ)結(ㄐㄧㄝˊ)「溪(ㄒㄧ)和(ㄏㄜˊ)水(ㄕㄨㄟˇ)產(ㄔㄢˇ)」、蘇(ㄙㄨ)澳(ㄠˋ)「奇(ㄑㄧˊ)麗(ㄌㄧˋ)灣(ㄨㄢ)珍(ㄓㄣ)奶(ㄋㄞˇ)」和(ㄏㄢˋ)「蠟(ㄌㄚˋ)筆(ㄅㄧˇ)城(ㄔㄥˊ)堡(ㄅㄠˇ)」喔(˙ㄛ)！')}
      </div>
    `;

    document.getElementById('btn-picker-home').addEventListener('click', () => go('home'));
    document.getElementById('pick-factory').addEventListener('click', () => startTripRoute('factory'));
    document.getElementById('pick-car').addEventListener('click', () => startTripRoute('car'));
    document.getElementById('pick-train').addEventListener('click', () => startTripRoute('train'));
  }

  /**
   * 繪製專屬童趣繪本路線圖 SVG：
   *   - mapType === 'local'：冬山美滿小窩 ➔ 五結溪和 ➔ 蘇澳奇麗灣 ➔ 蘇澳蠟筆城堡 ➔ 南方澳 放大地圖
   *   - mapType === 'north'：板橋 ➔ 雪隧/東北角 ➔ 宜蘭・羅東・冬山・蘇澳 交通路線圖
   */
  function buildTripRouteSvg(route, activeIdx) {
    const stops = route.stops;
    const activeStop = stops[activeIdx];
    const pathD = stops.map((s, i) => `${i === 0 ? 'M' : 'L'} ${s.x},${s.y}`).join(' ');

    const nodesHtml = stops
      .map((s, i) => {
        const isCurrent = i === activeIdx;
        const isEarned = progress.stamps.includes(s.id);
        const r = isCurrent ? 22 : 17;
        const fill = isCurrent ? '#FFF8E1' : isEarned ? '#E8F5E9' : '#FFFFFF';
        const stroke = isCurrent ? '#FF5722' : isEarned ? '#43A047' : '#64B5F6';
        return `
          <g class="trip-station-node" data-stop-idx="${i}">
            <circle cx="${s.x}" cy="${s.y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${isCurrent ? 4.5 : 3}" />
            <text x="${s.x}" y="${s.y + 1}" text-anchor="middle" dominant-baseline="middle" font-size="${isCurrent ? 20 : 16}">${s.icon}</text>
            ${isEarned ? `<text x="${s.x + 14}" y="${s.y - 14}" font-size="13">⭐</text>` : ''}
          </g>
        `;
      })
      .join('');

    // 全注音站點名稱 HTML 浮層
    const htmlLabels = stops
      .map((s, i) => {
        const rawLeft = (s.x / 500) * 100;
        const leftPct = Math.max(17, Math.min(82, rawLeft));
        const dy = route.mapType === 'local'
          ? (i === 1 ? -30 : 30)
          : (i === 1 && route.id === 'train' ? -30 : 30);
        const topPct = Math.max(10, Math.min(92, ((s.y + dy) / 400) * 100));
        const labelStr = s.shortLabel || s.name.split('・')[0].split('＆')[0];
        return `<div class="trip-map-label ${i === activeIdx ? 'is-current' : ''}" style="left:${leftPct}%;top:${topPct}%;">${ZY.render(labelStr)}</div>`;
      })
      .join('');

    if (route.mapType === 'local') {
      // 冬山 → 五結 → 蘇澳 觀光工廠專屬放大繪本地圖
      return `
        <div class="trip-route-svg-wrap">
          <svg class="trip-route-svg" viewBox="0 0 500 400" xmlns="http://www.w3.org/2000/svg">
            <!-- 陸地（冬山、五結、蘇澳海岸線） -->
            <path d="M 16,24 L 386,24 L 402,115 L 414,205 L 408,285 L 426,342 L 406,386 L 16,386 Z"
                  fill="#DCEDC8" stroke="#81C784" stroke-width="3" />
            <!-- 西南邊冬山與蘇澳山丘 -->
            <g fill="#A5D6A7" stroke="#66BB6A" stroke-width="2">
              <polygon points="28,330 74,242 122,330" />
              <polygon points="88,358 142,265 196,358" />
            </g>
            <!-- 冬山河蜿蜒流入太平洋 -->
            <path d="M 45,195 Q 150,180 225,135 T 396,82"
                  fill="none" stroke="#81D4FA" stroke-width="14" stroke-linecap="round" opacity="0.85" />
            <!-- 國道五號（往南到蘇澳交流道） -->
            <path d="M 218,28 L 228,155 L 240,274"
                  fill="none" stroke="#90A4AE" stroke-width="8" stroke-dasharray="10 6" opacity="0.55" />
            <!-- 太平洋海浪與可愛漁船 -->
            <path d="M 432,125 Q 445,118 458,125 T 484,125" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.8" />
            <path d="M 436,248 Q 449,241 462,248 T 488,248" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.8" />
            <text x="458" y="316" text-anchor="middle" font-size="22">⛵</text>
            <!-- 稻田小裝飾 -->
            <text x="64" y="88" font-size="18">🌾</text>
            <text x="155" y="218" font-size="18">🌾</text>

            <!-- 尋寶路線 -->
            <path d="${pathD}" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" />
            <path d="${pathD}" fill="none" stroke="${route.color}" stroke-width="6" stroke-dasharray="8 6" stroke-linecap="round" stroke-linejoin="round" />

            ${nodesHtml}

            <!-- 移動中的家庭出遊小車 -->
            <g class="trip-vehicle-token" transform="translate(${activeStop.x}, ${activeStop.y - 28})">
              <circle cx="0" cy="0" r="16" fill="#FFFFFF" stroke="${route.color}" stroke-width="3" />
              <text x="0" y="2" text-anchor="middle" dominant-baseline="middle" font-size="20">🚗</text>
            </g>
          </svg>

          <!-- 放大地圖地標全注音標籤 -->
          <div class="trip-map-label" style="left:45%;top:11%;background:#e3f2fd;border-color:#64b5f6;">${ZY.render('國(ㄍㄨㄛˊ)道(ㄉㄠˋ)五(ㄨˇ)號(ㄏㄠˋ)')}</div>
          <div class="trip-map-label" style="left:26%;top:50%;background:#e1f5fe;border-color:#4fc3f7;">${ZY.render('冬(ㄉㄨㄥ)山(ㄕㄢ)河(ㄏㄜˊ)')}</div>
          <div class="trip-map-label" style="left:90%;top:42%;background:rgba(255,255,255,0.85);border-color:#42a5f5;">${ZY.render('太(ㄊㄞˋ)平(ㄆㄧㄥˊ)洋(ㄧㄤˊ)')}</div>
          ${htmlLabels}
        </div>
      `;
    }

    // 另一條跨縣市路線當淡淡參考線（比較海線 vs 雪隧）
    const otherRoute = route.id === 'train' ? ROUTES.car : ROUTES.train;
    const otherPathD = otherRoute.stops.map((s, i) => `${i === 0 ? 'M' : 'L'} ${s.x},${s.y}`).join(' ');

    return `
      <div class="trip-route-svg-wrap">
        <svg class="trip-route-svg" viewBox="0 0 500 400" xmlns="http://www.w3.org/2000/svg">
          <!-- 北台灣與宜蘭陸地輪廓（繪本風格） -->
          <path d="M 18,40 L 210,36 L 315,52 L 368,94 L 394,155 L 382,232 L 424,312 L 430,382 L 18,382 Z"
                fill="#C8E6C9" stroke="#81C784" stroke-width="3" />
          <!-- 蘭陽平原亮綠區 -->
          <path d="M 285,220 Q 345,180 382,215 L 408,308 L 320,320 Q 280,285 285,220 Z"
                fill="#DCEDC8" opacity="0.9" />
          <!-- 雪山山脈可愛山峰 -->
          <g fill="#81C784" stroke="#4CAF50" stroke-width="2">
            <polygon points="155,215 190,145 225,215" />
            <polygon points="195,235 236,158 278,235" />
            <polygon points="130,275 172,198 215,275" />
            <polygon points="190,145 180,165 200,165" fill="#FFFFFF" stroke="none" />
            <polygon points="236,158 225,178 247,178" fill="#FFFFFF" stroke="none" />
          </g>
          <!-- 雪山隧道山洞拱門 -->
          <path d="M 218,176 A 14,14 0 0 1 244,176 L 244,185 L 218,185 Z" fill="#455A64" stroke="#FFFFFF" stroke-width="2" />

          <!-- 可愛龜山島 -->
          <g transform="translate(448, 148)">
            <ellipse cx="0" cy="4" rx="22" ry="11" fill="#81C784" stroke="#FFFFFF" stroke-width="2" />
            <circle cx="-16" cy="2" r="7" fill="#81C784" stroke="#FFFFFF" stroke-width="1.5" />
            <text x="0" y="-12" text-anchor="middle" font-size="18">🐢</text>
          </g>

          <!-- 淡淡的另一條路線（方便比較海線 vs 雪隧） -->
          <path d="${otherPathD}" fill="none" stroke="rgba(100,116,139,0.28)" stroke-width="5" stroke-dasharray="6 6" stroke-linecap="round" stroke-linejoin="round" />

          <!-- 目前選擇的主要路線 -->
          <path d="${pathD}" fill="none" stroke="#FFFFFF" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" />
          <path d="${pathD}" fill="none" stroke="${route.color}" stroke-width="6" stroke-dasharray="${route.id === 'train' ? '10 6' : 'none'}" stroke-linecap="round" stroke-linejoin="round" />

          ${nodesHtml}

          <!-- 移動中的小火車 / 小汽車 -->
          <g class="trip-vehicle-token" transform="translate(${activeStop.x}, ${activeStop.y - 28})">
            <circle cx="0" cy="0" r="16" fill="#FFFFFF" stroke="${route.color}" stroke-width="3" />
            <text x="0" y="2" text-anchor="middle" dominant-baseline="middle" font-size="20">${route.icon}</text>
          </g>
        </svg>

        <!-- 地圖地標全注音標籤 -->
        <div class="trip-map-label" style="left:89%;top:44%;background:rgba(255,255,255,0.85);border-color:#66bb6a;">${ZY.render('龜(ㄍㄨㄟ)山(ㄕㄢ)島(ㄉㄠˇ)')}</div>
        <div class="trip-map-label" style="left:36%;top:69%;background:#e8f5e9;border-color:#66bb6a;">${ZY.render('雪(ㄒㄩㄝˇ)山(ㄕㄢ)山(ㄕㄢ)脈(ㄇㄞˋ)')}</div>
        ${htmlLabels}
      </div>
    `;
  }

  // =========================================================
  // 模式二：台灣環島地圖探索（22 縣市）
  // =========================================================
  function renderExplore(main) {
    const county = COUNTY_MAP[state.exploreSelected] || COUNTY_MAP.yilan;
    const reg = REGIONS[county.region];
    const exploredSet = new Set(progress.explored);

    const filterButtons = [
      { id: 'all', label: '🇹🇼 全(ㄑㄩㄢˊ)台(ㄊㄞˊ)灣(ㄨㄢ)' },
      ...Object.values(REGIONS).map((r) => ({ id: r.id, label: `${r.badge} ${r.name}` }))
    ]
      .map(
        (f) =>
          `<button class="filter-pill ${state.exploreRegion === f.id ? 'pill-active' : ''}" data-reg="${f.id}" type="button">${ZY.render(f.label)}</button>`
      )
      .join('');

    const visibleCounties =
      state.exploreRegion === 'all'
        ? COUNTIES
        : COUNTIES.filter((c) => c.region === state.exploreRegion);

    const quickPills = visibleCounties
      .map((c) => {
        const isAct = c.id === county.id;
        const isDone = exploredSet.has(c.id);
        return `<button class="county-pill ${isAct ? 'is-active' : ''} ${isDone ? 'is-done' : ''}" data-cid="${c.id}" type="button">${c.icon} ${ZY.render(c.shortName)}${isDone ? ' ⭐' : ''}</button>`;
      })
      .join('');

    const tripShortcutHtml =
      county.id === 'yilan' || county.id === 'newtaipei'
        ? `<div class="special-trip-banner">
             <span>${ZY.render(county.specialTag)}</span>
             <button class="btn btn-primary btn-sm" id="btn-jump-trip" type="button">🚆 ${ZY.render('去(ㄑㄩˋ)玩(ㄨㄢˊ)宜(ㄧˊ)蘭(ㄌㄢˊ)旅(ㄌㄩˇ)行(ㄒㄧㄥˊ)')}</button>
           </div>`
        : '';

    main.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🗺️ ${ZY.render('台(ㄊㄞˊ)灣(ㄨㄢ)環(ㄏㄨㄢˊ)島(ㄉㄠˇ)地(ㄉㄧˋ)圖(ㄊㄨˊ)探(ㄊㄢˋ)索(ㄙㄨㄛˇ)')}</h2>
        <button class="btn btn-soft btn-sm" id="btn-explore-home" type="button">🏠 ${ZY.render('回(ㄏㄨㄟˊ)首(ㄕㄡˇ)頁(ㄧㄝˋ)')}</button>
      </div>

      <div class="region-filter-bar">${filterButtons}</div>

      <div class="map-mode-layout">
        <div class="map-stage-card">
          <div class="map-hover-bar" id="explore-hover-bar">
            ${county.icon} ${ZY.render('目(ㄇㄨˋ)前(ㄑㄧㄢˊ)看(ㄎㄢˋ)到(ㄉㄠˋ)：')}${ZY.render(county.name)}
          </div>
          <div id="explore-map-container"></div>
        </div>

        <div>
          <div class="county-info-card" style="border-color:${reg.color};">
            <div class="county-card-head">
              <div class="county-title-wrap">
                <span class="county-big-icon">${county.icon}</span>
                <div>
                  <h3 class="county-name-heading">${ZY.render(county.name)}</h3>
                  <span class="region-tag" style="background:${reg.softBg};color:#1e293b;border:2px solid ${reg.color};">
                    ${reg.badge} ${ZY.render(reg.name)}
                  </span>
                </div>
              </div>
              <button class="btn btn-speak btn-sm" id="btn-speak-county" type="button">🔊 ${ZY.render('聽(ㄊㄧㄥ)介(ㄐㄧㄝˋ)紹(ㄕㄠˋ)')}</button>
            </div>

            ${tripShortcutHtml}

            <div class="info-row">
              <span class="info-row-label">📖 ${ZY.render('地(ㄉㄧˋ)理(ㄌㄧˇ)小(ㄒㄧㄠˇ)故(ㄍㄨˋ)事(ㄕˋ)')}</span>
              ${ZY.render(county.fact)}
            </div>

            <div class="info-row">
              <span class="info-row-label">😋 ${ZY.render('好(ㄏㄠˇ)吃(ㄔ)美(ㄇㄟˇ)食(ㄕˊ)')}</span>
              ${ZY.render(county.food)}
            </div>

            <div class="info-row">
              <span class="info-row-label">🎡 ${ZY.render('好(ㄏㄠˇ)玩(ㄨㄢˊ)景(ㄐㄧㄥˇ)點(ㄉㄧㄢˇ)')}</span>
              ${ZY.render(county.spot)}
            </div>
          </div>

          <div class="county-quick-list">
            <div class="quick-list-title">📍 ${ZY.render('也(ㄧㄝˇ)可(ㄎㄜˇ)以(ㄧˇ)直(ㄓˊ)接(ㄐㄧㄝ)點(ㄉㄧㄢˇ)選(ㄒㄩㄢˇ)縣(ㄒㄧㄢˋ)市(ㄕˋ)名(ㄇㄧㄥˊ)稱(ㄔㄥ)（已(ㄧˇ)點(ㄉㄧㄢˇ)亮(ㄌㄧㄤˋ)')} ${progress.explored.length} / 22 ⭐${ZY.render('）：')}</div>
            <div class="county-pills">${quickPills}</div>
          </div>
        </div>
      </div>
    `;

    // 繪製台灣互動地圖
    const mapBox = document.getElementById('explore-map-container');
    const hoverBar = document.getElementById('explore-hover-bar');
    MAP.render(mapBox, {
      showLabels: true,
      showTripPins: true,
      exploredSet,
      selectedId: county.id,
      regionFilter: state.exploreRegion,
      onHover: (id) => {
        const target = id ? COUNTY_MAP[id] : county;
        hoverBar.innerHTML = `${target.icon} ${ZY.render(id ? '這(ㄓㄜˋ)裡(ㄌㄧˇ)是(ㄕˋ)：' : '目(ㄇㄨˋ)前(ㄑㄧㄢˊ)看(ㄎㄢˋ)到(ㄉㄠˋ)：')}${ZY.render(target.name)}`;
      },
      onSelect: (id) => {
        SFX.pop();
        state.exploreSelected = id;
        const isNew = markExplored(id);
        if (isNew) SFX.stamp();
        renderMain();
      }
    });

    document.getElementById('btn-explore-home').addEventListener('click', () => go('home'));
    document.getElementById('btn-speak-county').addEventListener('click', () => {
      SFX.speak(`${county.name}。${county.fact} 好吃美食有：${county.food}。好玩景點有：${county.spot}。`);
    });

    const jumpTrip = document.getElementById('btn-jump-trip');
    if (jumpTrip) {
      jumpTrip.addEventListener('click', () => {
        state.tripRouteId = null;
        go('trip');
      });
    }

    main.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.click();
        state.exploreRegion = btn.getAttribute('data-reg');
        renderMain();
      });
    });

    main.querySelectorAll('.county-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.getAttribute('data-cid');
        SFX.pop();
        state.exploreSelected = cid;
        const isNew = markExplored(cid);
        if (isNew) SFX.stamp();
        renderMain();
      });
    });
  }

  // =========================================================
  // 模式三：地圖找找看在哪裡（方位＋位置練習）
  // =========================================================
  function startFindGame(difficulty) {
    state.findDifficulty = difficulty || 'easy';
    const pool =
      state.findDifficulty === 'easy'
        ? COUNTIES.filter((c) => c.easy)
        : COUNTIES.slice();

    // 確保宜蘭縣與新北市有很高的機率出現，幫助這週旅行記憶！
    const mustInclude = ['yilan', 'newtaipei'].filter((id) => pool.some((c) => c.id === id));
    const others = shuffle(pool.filter((c) => !mustInclude.includes(c.id)));
    const pickedIds = shuffle([...mustInclude, ...others.slice(0, 6 - mustInclude.length).map((c) => c.id)]);

    state.findQueue = pickedIds;
    state.findIndex = 0;
    state.findScore = 0;
    state.findSolved = false;
    state.findFeedback = null;
    state.findFinished = false;
  }

  function renderFind(main) {
    if (state.findFinished) {
      main.innerHTML = `
        <div class="section-header">
          <h2 class="section-title">🧭 ${ZY.render('地(ㄉㄧˋ)圖(ㄊㄨˊ)找(ㄓㄠˇ)找(ㄓㄠˇ)看(ㄎㄢˋ)')}</h2>
          <button class="btn btn-soft btn-sm" id="btn-find-home" type="button">🏠 ${ZY.render('回(ㄏㄨㄟˊ)首(ㄕㄡˇ)頁(ㄧㄝˋ)')}</button>
        </div>
        <div class="celebrate-card">
          <div class="celebrate-trophy">🌟</div>
          <h2 class="celebrate-title">${ZY.render('好(ㄏㄠˇ)厲(ㄌㄧˋ)害(ㄏㄞˋ)！全(ㄑㄩㄢˊ)部(ㄅㄨˋ)找(ㄓㄠˇ)完(ㄨㄢˊ)囉(˙ㄌㄨㄛ)！')}</h2>
          <p class="celebrate-desc">
            ${ZY.render('你(ㄋㄧˇ)成(ㄔㄥˊ)功(ㄍㄨㄥ)找(ㄓㄠˇ)出(ㄔㄨ)了(˙ㄌㄜ)')} ${state.findQueue.length} ${ZY.render('個(˙ㄍㄜ)台(ㄊㄞˊ)灣(ㄨㄢ)縣(ㄒㄧㄢˋ)市(ㄕˋ)，對(ㄉㄨㄟˋ)台(ㄊㄞˊ)灣(ㄨㄢ)地(ㄉㄧˋ)圖(ㄊㄨˊ)和(ㄏㄢˋ)東(ㄉㄨㄥ)西(ㄒㄧ)南(ㄋㄢˊ)北(ㄅㄟˇ)越(ㄩㄝˋ)來(ㄌㄞˊ)越(ㄩㄝˋ)熟(ㄕㄨˊ)悉(ㄒㄧ)了(˙ㄌㄜ)！')}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            <button class="btn btn-green" id="btn-find-again" type="button">🔁 ${ZY.render('再(ㄗㄞˋ)玩(ㄨㄢˊ)一(ㄧ)輪(ㄌㄨㄣˊ)')}</button>
            <button class="btn btn-blue" id="btn-find-switch" type="button">
              ${state.findDifficulty === 'easy' ? '🔥 ' + ZY.render('挑(ㄊㄧㄠˇ)戰(ㄓㄢˋ)全(ㄑㄩㄢˊ)台(ㄊㄞˊ)22縣(ㄒㄧㄢˋ)市(ㄕˋ)') : '🌱 ' + ZY.render('玩(ㄨㄢˊ)簡(ㄐㄧㄢˇ)單(ㄉㄢ)版(ㄅㄢˇ)')}
            </button>
            <button class="btn btn-soft" id="btn-find-home2" type="button">🏠 ${ZY.render('回(ㄏㄨㄟˊ)首(ㄕㄡˇ)頁(ㄧㄝˋ)')}</button>
          </div>
        </div>
      `;
      document.getElementById('btn-find-home').addEventListener('click', () => go('home'));
      document.getElementById('btn-find-home2').addEventListener('click', () => go('home'));
      document.getElementById('btn-find-again').addEventListener('click', () => {
        SFX.click();
        startFindGame(state.findDifficulty);
        renderMain();
      });
      document.getElementById('btn-find-switch').addEventListener('click', () => {
        SFX.click();
        startFindGame(state.findDifficulty === 'easy' ? 'all' : 'easy');
        renderMain();
      });
      return;
    }

    const targetId = state.findQueue[state.findIndex];
    const target = COUNTY_MAP[targetId];
    const reg = REGIONS[target.region];

    const dotsHtml = state.findQueue
      .map((_, i) => `<span class="progress-dot ${i < state.findIndex ? 'done' : i === state.findIndex ? 'current' : ''}"></span>`)
      .join('');

    const fbHtml = state.findFeedback
      ? `<div class="feedback-banner ${state.findFeedback.ok ? 'ok' : 'try'}">${ZY.render(state.findFeedback.msg)}</div>`
      : '';

    main.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🧭 ${ZY.render('地(ㄉㄧˋ)圖(ㄊㄨˊ)找(ㄓㄠˇ)找(ㄓㄠˇ)看(ㄎㄢˋ)在(ㄗㄞˋ)哪(ㄋㄚˇ)裡(ㄌㄧˇ)？')}</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="filter-pill ${state.findDifficulty === 'easy' ? 'pill-active' : ''}" id="btn-diff-easy" type="button">🌱 ${ZY.render('簡(ㄐㄧㄢˇ)單(ㄉㄢ)版(ㄅㄢˇ)')}</button>
          <button class="filter-pill ${state.findDifficulty === 'all' ? 'pill-active' : ''}" id="btn-diff-all" type="button">🔥 ${ZY.render('全(ㄑㄩㄢˊ)台(ㄊㄞˊ)22縣(ㄒㄧㄢˋ)市(ㄕˋ)')}</button>
          <button class="btn btn-soft btn-sm" id="btn-find-back" type="button">🏠 ${ZY.render('回(ㄏㄨㄟˊ)首(ㄕㄡˇ)頁(ㄧㄝˋ)')}</button>
        </div>
      </div>

      <div class="map-mode-layout">
        <div class="map-stage-card">
          <div class="map-hover-bar">
            👆 ${ZY.render('請(ㄑㄧㄥˇ)直(ㄓˊ)接(ㄐㄧㄝ)點(ㄉㄧㄢˇ)擊(ㄐㄧˊ)地(ㄉㄧˋ)圖(ㄊㄨˊ)上(ㄕㄤˋ)的(˙ㄉㄜ)縣(ㄒㄧㄢˋ)市(ㄕˋ)喔(˙ㄛ)！')}
          </div>
          <div id="find-map-container"></div>
        </div>

        <div class="county-info-card" style="border-color:#81c784;">
          <div class="progress-dots">${dotsHtml}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <span class="stop-badge">${ZY.render('第(ㄉㄧˋ)')} ${state.findIndex + 1} / ${state.findQueue.length} ${ZY.render('題(ㄊㄧˊ)')}</span>
            <button class="btn btn-speak btn-sm" id="btn-speak-find" type="button">🔊 ${ZY.render('聽(ㄊㄧㄥ)題(ㄊㄧˊ)目(ㄇㄨˋ)')}</button>
          </div>

          <div class="quiz-question-text">
            ${ZY.render('請(ㄑㄧㄥˇ)在(ㄗㄞˋ)地(ㄉㄧˋ)圖(ㄊㄨˊ)上(ㄕㄤˋ)找(ㄓㄠˇ)出(ㄔㄨ)：')}<br>
            <span style="color:#d84315;font-size:1.25em;">${target.icon} ${ZY.render(target.name)}</span>
          </div>

          <div class="geo-tip-box">
            💡 ${ZY.render('小(ㄒㄧㄠˇ)提(ㄊㄧˊ)示(ㄕˋ)：它(ㄊㄚ)在(ㄗㄞˋ)')}${ZY.render(reg.name)}，${ZY.render(target.hint)}
          </div>

          ${fbHtml}

          ${
            state.findSolved
              ? `<div style="margin-top:8px;">
                   <div class="info-row" style="margin-bottom:12px;">
                     <span class="info-row-label">✨ ${ZY.render('認(ㄖㄣˋ)識(ㄕˋ)')}${ZY.render(target.shortName)}</span>
                     ${ZY.render(target.fact)}
                   </div>
                   <button class="btn btn-green" id="btn-find-next" type="button" style="width:100%;">
                     ${state.findIndex === state.findQueue.length - 1 ? '🏆 ' + ZY.render('看(ㄎㄢˋ)成(ㄔㄥˊ)績(ㄐㄧ)領(ㄌㄧㄥˇ)獎(ㄐㄧㄤˇ)牌(ㄆㄞˊ)！') : ZY.render('下(ㄒㄧㄚˋ)一(ㄧ)題(ㄊㄧˊ)') + ' ➔'}
                   </button>
                 </div>`
              : ''
          }
        </div>
      </div>
    `;

    const mapBox = document.getElementById('find-map-container');
    MAP.render(mapBox, {
      showLabels: false,
      showTripPins: false,
      quizMode: true,
      selectedId: state.findSolved ? targetId : null,
      onSelect: (clickedId, groupEl) => {
        if (state.findSolved) return;
        if (clickedId === targetId) {
          SFX.correct();
          groupEl.classList.add('is-correct-flash');
          state.findSolved = true;
          state.findScore += 1;
          addStars(2);
          markExplored(targetId);
          state.findFeedback = {
            ok: true,
            msg: `🎉 太(ㄊㄞˋ)棒(ㄅㄤˋ)了(˙ㄌㄜ)！這(ㄓㄜˋ)裡(ㄌㄧˇ)就(ㄐㄧㄡˋ)是(ㄕˋ)${target.name}！+2 ⭐`
          };
          launchConfetti(18);
          renderMain();
        } else {
          SFX.wrong();
          groupEl.classList.add('is-wrong-flash');
          setTimeout(() => groupEl.classList.remove('is-wrong-flash'), 650);
          const clickedCounty = COUNTY_MAP[clickedId];
          const dirHint = MAP.getDirectionHint(clickedId, targetId);
          state.findFeedback = {
            ok: false,
            msg: `😊 你(ㄋㄧˇ)點(ㄉㄧㄢˇ)到(ㄉㄠˋ)的(˙ㄉㄜ)是(ㄕˋ)「${clickedCounty.name}」喔(˙ㄛ)！${target.shortName}${dirHint}`
          };
          renderMain();
        }
      }
    });

    document.getElementById('btn-find-back').addEventListener('click', () => go('home'));
    document.getElementById('btn-diff-easy').addEventListener('click', () => {
      SFX.click();
      startFindGame('easy');
      renderMain();
    });
    document.getElementById('btn-diff-all').addEventListener('click', () => {
      SFX.click();
      startFindGame('all');
      renderMain();
    });
    document.getElementById('btn-speak-find').addEventListener('click', () => {
      SFX.speak(`請在地圖上找出${target.name}。小提示：它在${reg.name}，${target.hint}`);
    });

    const nextBtn = document.getElementById('btn-find-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        SFX.stopSpeak();
        if (state.findIndex === state.findQueue.length - 1) {
          SFX.fanfare();
          addStars(3);
          state.findFinished = true;
          launchConfetti(50);
          renderMain();
        } else {
          SFX.click();
          state.findIndex += 1;
          state.findSolved = false;
          state.findFeedback = null;
          renderMain();
        }
      });
    }
  }

  // =========================================================
  // 模式四：台灣特色＆交通大考驗
  // =========================================================
  function startQuizGame() {
    // 每輪 6 題，確保至少 2 題是「本週小旅行」或「交通小達人」
    const tripQs = shuffle(QUESTIONS.filter((q) => q.category.includes('旅(ㄌㄩˇ)') || q.category.includes('交(ㄐㄧㄠ)')));
    const otherQs = shuffle(QUESTIONS.filter((q) => !tripQs.includes(q)));
    const picked = shuffle([...tripQs.slice(0, 3), ...otherQs.slice(0, 3)]);

    state.quizQueue = picked;
    state.quizIndex = 0;
    state.quizScore = 0;
    state.quizFinished = false;
    setupQuizQuestion(0);
  }

  function setupQuizQuestion(idx) {
    state.quizIndex = idx;
    state.quizAnswered = false;
    state.quizFeedback = null;
    state.quizCurrentOptions = shuffle(state.quizQueue[idx].options);
  }

  function renderQuiz(main) {
    if (state.quizFinished) {
      main.innerHTML = `
        <div class="section-header">
          <h2 class="section-title">🎒 ${ZY.render('台(ㄊㄞˊ)灣(ㄨㄢ)特(ㄊㄜˋ)色(ㄙㄜˋ)＆交(ㄐㄧㄠ)通(ㄊㄨㄥ)大(ㄉㄚˋ)考(ㄎㄠˇ)驗(ㄧㄢˋ)')}</h2>
          <button class="btn btn-soft btn-sm" id="btn-quiz-home" type="button">🏠 ${ZY.render('回(ㄏㄨㄟˊ)首(ㄕㄡˇ)頁(ㄧㄝˋ)')}</button>
        </div>
        <div class="celebrate-card">
          <div class="celebrate-trophy">🏅</div>
          <h2 class="celebrate-title">${ZY.render('挑(ㄊㄧㄠˇ)戰(ㄓㄢˋ)成(ㄔㄥˊ)功(ㄍㄨㄥ)！你(ㄋㄧˇ)是(ㄕˋ)台(ㄊㄞˊ)灣(ㄨㄢ)小(ㄒㄧㄠˇ)達(ㄉㄚˊ)人(ㄖㄣˊ)！')}</h2>
          <p class="celebrate-desc">
            ${ZY.render('這(ㄓㄜˋ)一(ㄧ)輪(ㄌㄨㄣˊ)全(ㄑㄩㄢˊ)部(ㄅㄨˋ)')} ${state.quizQueue.length} ${ZY.render('題(ㄊㄧˊ)都(ㄉㄡ)完(ㄨㄢˊ)成(ㄔㄥˊ)囉(˙ㄌㄨㄛ)！又(ㄧㄡˋ)多(ㄉㄨㄛ)學(ㄒㄩㄝˊ)了(˙ㄌㄜ)好(ㄏㄠˇ)多(ㄉㄨㄛ)台(ㄊㄞˊ)灣(ㄨㄢ)的(˙ㄉㄜ)地(ㄉㄧˋ)理(ㄌㄧˇ)和(ㄏㄢˋ)交(ㄐㄧㄠ)通(ㄊㄨㄥ)知(ㄓ)識(ㄕˋ)！')}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            <button class="btn btn-purple" id="btn-quiz-again" type="button">🔁 ${ZY.render('再(ㄗㄞˋ)玩(ㄨㄢˊ)新(ㄒㄧㄣ)題(ㄊㄧˊ)目(ㄇㄨˋ)')}</button>
            <button class="btn btn-primary" id="btn-quiz-trip" type="button">🚆 ${ZY.render('去(ㄑㄩˋ)玩(ㄨㄢˊ)板(ㄅㄢˇ)橋(ㄑㄧㄠˊ)到(ㄉㄠˋ)宜(ㄧˊ)蘭(ㄌㄢˊ)')}</button>
            <button class="btn btn-soft" id="btn-quiz-home2" type="button">🏠 ${ZY.render('回(ㄏㄨㄟˊ)首(ㄕㄡˇ)頁(ㄧㄝˋ)')}</button>
          </div>
        </div>
      `;
      document.getElementById('btn-quiz-home').addEventListener('click', () => go('home'));
      document.getElementById('btn-quiz-home2').addEventListener('click', () => go('home'));
      document.getElementById('btn-quiz-again').addEventListener('click', () => {
        SFX.click();
        startQuizGame();
        renderMain();
      });
      document.getElementById('btn-quiz-trip').addEventListener('click', () => {
        state.tripRouteId = null;
        go('trip');
      });
      return;
    }

    const item = state.quizQueue[state.quizIndex];
    const dotsHtml = state.quizQueue
      .map((_, i) => `<span class="progress-dot ${i < state.quizIndex ? 'done' : i === state.quizIndex ? 'current' : ''}"></span>`)
      .join('');

    const optionsHtml = state.quizCurrentOptions
      .map((opt, idx) => {
        let cls = 'option-btn';
        if (state.quizAnswered && opt.correct) cls += ' is-correct';
        return `<button class="${cls}" data-idx="${idx}" type="button" ${state.quizAnswered ? 'disabled' : ''}>${ZY.render(opt.text)}</button>`;
      })
      .join('');

    const fbHtml = state.quizFeedback
      ? `<div class="feedback-banner ${state.quizFeedback.ok ? 'ok' : 'try'}">${ZY.render(state.quizFeedback.msg)}</div>`
      : '';

    main.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">🎒 ${ZY.render('台(ㄊㄞˊ)灣(ㄨㄢ)特(ㄊㄜˋ)色(ㄙㄜˋ)＆交(ㄐㄧㄠ)通(ㄊㄨㄥ)大(ㄉㄚˋ)考(ㄎㄠˇ)驗(ㄧㄢˋ)')}</h2>
        <button class="btn btn-soft btn-sm" id="btn-quiz-back" type="button">🏠 ${ZY.render('回(ㄏㄨㄟˊ)首(ㄕㄡˇ)頁(ㄧㄝˋ)')}</button>
      </div>

      <div class="quiz-stage-card">
        <div class="progress-dots">${dotsHtml}</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <span class="stop-badge">${item.icon} ${ZY.render(item.category)}・${ZY.render('第(ㄉㄧˋ)')} ${state.quizIndex + 1} / ${state.quizQueue.length} ${ZY.render('題(ㄊㄧˊ)')}</span>
          <button class="btn btn-speak btn-sm" id="btn-speak-quiz" type="button">🔊 ${ZY.render('唸(ㄋㄧㄢˋ)題(ㄊㄧˊ)目(ㄇㄨˋ)')}</button>
        </div>

        <div class="quiz-question-text">${ZY.render(item.q)}</div>

        <div class="option-list">${optionsHtml}</div>

        ${fbHtml}

        ${
          state.quizAnswered
            ? `<div style="margin-top:16px;display:flex;justify-content:flex-end;">
                 <button class="btn btn-purple" id="btn-quiz-next" type="button">
                   ${state.quizIndex === state.quizQueue.length - 1 ? '🏅 ' + ZY.render('看(ㄎㄢˋ)結(ㄐㄧㄝˊ)果(ㄍㄨㄛˇ)！') : ZY.render('下(ㄒㄧㄚˋ)一(ㄧ)題(ㄊㄧˊ)') + ' ➔'}
                 </button>
               </div>`
            : ''
        }
      </div>
    `;

    document.getElementById('btn-quiz-back').addEventListener('click', () => go('home'));
    document.getElementById('btn-speak-quiz').addEventListener('click', () => {
      SFX.speak(item.q);
    });

    main.querySelectorAll('.option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-idx'));
        const opt = state.quizCurrentOptions[idx];
        if (opt.correct) {
          SFX.correct();
          state.quizAnswered = true;
          state.quizScore += 1;
          addStars(2);
          state.quizFeedback = {
            ok: true,
            msg: `🎉 答(ㄉㄚˊ)對(ㄉㄨㄟˋ)了(˙ㄌㄜ)！+2 ⭐ ${item.explain}`
          };
          launchConfetti(18);
          renderMain();
        } else {
          SFX.wrong();
          btn.classList.add('is-wrong');
          state.quizFeedback = {
            ok: false,
            msg: '😊 沒(ㄇㄟˊ)關(ㄍㄨㄢ)係(˙ㄒㄧ)喔(˙ㄛ)！想(ㄒㄧㄤˇ)一(ㄧ)想(ㄒㄧㄤˇ)，再(ㄗㄞˋ)選(ㄒㄩㄢˇ)另(ㄌㄧㄥˋ)一(ㄧ)個(˙ㄍㄜ)答(ㄉㄚˊ)案(ㄢˋ)吧(˙ㄅㄚ)！'
          };
          const fb = main.querySelector('.feedback-banner');
          if (fb) {
            fb.className = 'feedback-banner try';
            fb.innerHTML = ZY.render(state.quizFeedback.msg);
          } else {
            const card = main.querySelector('.quiz-stage-card');
            const div = document.createElement('div');
            div.className = 'feedback-banner try';
            div.innerHTML = ZY.render(state.quizFeedback.msg);
            card.appendChild(div);
          }
        }
      });
    });

    const nextBtn = document.getElementById('btn-quiz-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        SFX.stopSpeak();
        if (state.quizIndex === state.quizQueue.length - 1) {
          SFX.fanfare();
          addStars(3);
          state.quizFinished = true;
          launchConfetti(50);
          renderMain();
        } else {
          SFX.click();
          setupQuizQuestion(state.quizIndex + 1);
          renderMain();
        }
      });
    }
  }

  // =========================================================
  // 畫面 5：我的台灣旅行護照
  // =========================================================
  function getRankTitle(stars) {
    if (stars >= 45) return '👑 台(ㄊㄞˊ)灣(ㄨㄢ)地(ㄉㄧˋ)理(ㄌㄧˇ)超(ㄔㄠ)級(ㄐㄧˊ)小(ㄒㄧㄠˇ)達(ㄉㄚˊ)人(ㄖㄣˊ)';
    if (stars >= 20) return '🚂 環(ㄏㄨㄢˊ)島(ㄉㄠˇ)探(ㄊㄢˋ)險(ㄒㄧㄢˇ)小(ㄒㄧㄠˇ)尖(ㄐㄧㄢ)兵(ㄅㄧㄥ)';
    if (stars >= 6) return '🎒 快(ㄎㄨㄞˋ)樂(ㄌㄜˋ)宜(ㄧˊ)蘭(ㄌㄢˊ)小(ㄒㄧㄠˇ)旅(ㄌㄩˇ)人(ㄖㄣˊ)';
    return '🌱 新(ㄒㄧㄣ)手(ㄕㄡˇ)出(ㄔㄨ)發(ㄈㄚ)小(ㄒㄧㄠˇ)旅(ㄌㄩˇ)人(ㄖㄣˊ)';
  }

  function renderPassport(main) {
    const allStops = Object.values(ROUTES).flatMap((r) => r.stops);
    const stampHtml = allStops
      .map((s) => {
        const has = progress.stamps.includes(s.id);
        return `<span class="stamp-pill ${has ? 'earned' : ''}">${has ? s.icon : '⭕'} ${ZY.render(s.stampName)}</span>`;
      })
      .join('');

    const countyBadges = COUNTIES.map((c) => {
      const has = progress.explored.includes(c.id);
      return `<span class="stamp-pill ${has ? 'earned' : ''}">${has ? c.icon : '⬜'} ${ZY.render(c.shortName)}</span>`;
    }).join('');

    main.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">📕 ${ZY.render('我(ㄨㄛˇ)的(˙ㄉㄜ)台(ㄊㄞˊ)灣(ㄨㄢ)旅(ㄌㄩˇ)行(ㄒㄧㄥˊ)護(ㄏㄨˋ)照(ㄓㄠˋ)')}</h2>
        <button class="btn btn-soft btn-sm" id="btn-pass-home" type="button">🏠 ${ZY.render('回(ㄏㄨㄟˊ)首(ㄕㄡˇ)頁(ㄧㄝˋ)')}</button>
      </div>

      <div class="passport-grid">
        <div class="passport-card">
          <div style="font-weight:800;color:#475569;">⭐ ${ZY.render('收(ㄕㄡ)集(ㄐㄧˊ)到(ㄉㄠˋ)的(˙ㄉㄜ)星(ㄒㄧㄥ)星(ㄒㄧㄥ)')}</div>
          <div class="passport-stat">⭐ ${progress.stars}</div>
          <div style="font-size:1.15rem;font-weight:800;color:#1e3a5f;">${ZY.render(getRankTitle(progress.stars))}</div>
        </div>

        <div class="passport-card">
          <div style="font-weight:800;color:#475569;">🗺️ ${ZY.render('認(ㄖㄣˋ)識(ㄕˋ)的(˙ㄉㄜ)台(ㄊㄞˊ)灣(ㄨㄢ)縣(ㄒㄧㄢˋ)市(ㄕˋ)')}</div>
          <div class="passport-stat">${progress.explored.length} / 22</div>
          <div style="font-size:1.05rem;color:#64748b;">${ZY.render('把(ㄅㄚˇ)全(ㄑㄩㄢˊ)部(ㄅㄨˋ) 22 個(˙ㄍㄜ)縣(ㄒㄧㄢˋ)市(ㄕˋ)都(ㄉㄡ)點(ㄉㄧㄢˇ)亮(ㄌㄧㄤˋ)吧(˙ㄅㄚ)！')}</div>
        </div>

        <div class="passport-card">
          <div style="font-weight:800;color:#475569;">🚆 ${ZY.render('板(ㄅㄢˇ)橋(ㄑㄧㄠˊ)→宜(ㄧˊ)蘭(ㄌㄢˊ)紀(ㄐㄧˋ)念(ㄋㄧㄢˋ)章(ㄓㄤ)')}</div>
          <div class="passport-stat">${progress.stamps.length} / ${allStops.length}</div>
          <div style="font-size:1.05rem;color:#64748b;">${ZY.render('火(ㄏㄨㄛˇ)車(ㄔㄜ)線(ㄒㄧㄢˋ)和(ㄏㄢˋ)開(ㄎㄞ)車(ㄔㄜ)線(ㄒㄧㄢˋ)都(ㄉㄡ)有(ㄧㄡˇ)印(ㄧㄣˋ)章(ㄓㄤ)喔(˙ㄛ)！')}</div>
        </div>
      </div>

      <div class="passport-card" style="margin-bottom:18px;">
        <h3 style="margin:0 0 12px;">🎫 ${ZY.render('宜(ㄧˊ)蘭(ㄌㄢˊ)羅(ㄌㄨㄛˊ)東(ㄉㄨㄥ)・蘇(ㄙㄨ)澳(ㄠˋ)集(ㄐㄧˊ)章(ㄓㄤ)冊(ㄘㄜˋ)')}</h3>
        <div class="stamp-tray" style="margin-top:0;padding:0;">${stampHtml}</div>
      </div>

      <div class="passport-card" style="margin-bottom:18px;">
        <h3 style="margin:0 0 12px;">🗺️ ${ZY.render('台(ㄊㄞˊ)灣(ㄨㄢ) 22 縣(ㄒㄧㄢˋ)市(ㄕˋ)足(ㄗㄨˊ)跡(ㄐㄧ)')}</h3>
        <div class="stamp-tray" style="margin-top:0;padding:0;">${countyBadges}</div>
      </div>

      <div style="text-align:right;">
        <button class="btn btn-soft btn-sm" id="btn-reset-progress" type="button">🔄 ${ZY.render('重(ㄔㄨㄥˊ)新(ㄒㄧㄣ)開(ㄎㄞ)始(ㄕˇ)記(ㄐㄧˋ)錄(ㄌㄨˋ)')}</button>
      </div>
    `;

    document.getElementById('btn-pass-home').addEventListener('click', () => go('home'));
    document.getElementById('btn-reset-progress').addEventListener('click', () => {
      if (window.confirm('確定要清除星星和印章紀錄、重新開始玩嗎？')) {
        progress = { stars: 0, explored: [], stamps: [], completedRoutes: [] };
        saveProgress();
        renderTopBar();
        renderMain();
      }
    });
  }

  // ===== 啟動遊戲 =====
  function init() {
    renderTopBar();
    renderMain();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
