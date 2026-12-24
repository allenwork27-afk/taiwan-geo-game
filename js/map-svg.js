/**
 * 互動式台灣 22 縣市向量地圖產生器
 * 使用真實經緯度投影與共享邊界頂點，確保台灣輪廓準確、各縣市無縫拼合，
 * 並附帶龜山島、綠島、蘭嶼、小琉球、澎湖/金門/馬祖離島框，以及板橋與宜蘭亮點標記。
 */
(function (global) {
  'use strict';

  // 經緯度轉 SVG 座標 (viewBox 0 0 560 720)
  function pt(lon, lat) {
    const x = Math.round((168 + (lon - 119.95) * 180 * 0.916) * 10) / 10;
    const y = Math.round((42 + (25.35 - lat) * 180) * 10) / 10;
    return [x, y];
  }

  function polyPath(points) {
    return (
      'M ' +
      points
        .map((p) => {
          const [x, y] = Array.isArray(p[0]) ? p[0] : p;
          return `${x},${y}`;
        })
        .join(' L ') +
      ' Z'
    );
  }

  function rev(arr) {
    return arr.slice().reverse();
  }

  // ===== 關鍵海岸與內陸交界點 =====
  const P = {
    // 海岸點（順時針）
    C_LINKOU: pt(121.30, 25.13),
    C_TAMSUI: pt(121.42, 25.18),
    C_FUGUI: pt(121.54, 25.30),
    C_YEHLIU: pt(121.69, 25.21),
    C_KEELUNG_W: pt(121.70, 25.16),
    C_KEELUNG_E: pt(121.81, 25.14),
    C_BITOU: pt(121.93, 25.12),
    C_SANDIAO: pt(122.00, 25.01),
    C_NT_YL: pt(121.95, 24.96),

    C_TOUCHENG: pt(121.84, 24.85),
    C_ZHUANGWEI: pt(121.82, 24.72),
    C_SUAO: pt(121.87, 24.59),
    C_DONGAO: pt(121.85, 24.51),
    C_YL_HL: pt(121.76, 24.31),

    C_QINGSHUI: pt(121.67, 24.18),
    C_HUALIEN: pt(121.63, 23.98),
    C_YANLIAO: pt(121.59, 23.82),
    C_FENGBIN: pt(121.53, 23.60),
    C_HL_TT: pt(121.49, 23.33),

    C_SANXIAN: pt(121.41, 23.12),
    C_DULAN: pt(121.25, 22.88),
    C_TAITUNG: pt(121.15, 22.74),
    C_TAIMALI: pt(121.02, 22.58),
    C_DAWU: pt(120.91, 22.36),
    C_TT_PT: pt(120.89, 22.27),

    C_MANZHOU: pt(120.89, 22.02),
    C_ELUANBI: pt(120.85, 21.90),
    C_MAOBITOU: pt(120.74, 21.92),
    C_CHECHENG: pt(120.70, 22.08),
    C_FANGSHAN: pt(120.66, 22.25),
    C_FANGLIAO: pt(120.59, 22.37),
    C_DONGGANG: pt(120.45, 22.46),
    C_KH_PT: pt(120.41, 22.48),

    C_KAOHSIUNG: pt(120.26, 22.63),
    C_ZIGUAN: pt(120.22, 22.77),
    C_TN_KH: pt(120.17, 22.91),

    C_ANPING: pt(120.12, 23.00),
    C_QIGU: pt(120.03, 23.10),
    C_BEIMEN: pt(120.10, 23.26),
    C_CY_TN: pt(120.11, 23.34),

    C_BUDAI: pt(120.14, 23.43),
    C_YLn_CY: pt(120.15, 23.52),

    C_TAISI: pt(120.17, 23.70),
    C_CH_YLn: pt(120.23, 23.85),

    C_FANGYUAN: pt(120.31, 23.96),
    C_LUKANG: pt(120.40, 24.08),
    C_TC_CH: pt(120.47, 24.20),

    C_WUQI: pt(120.52, 24.29),
    C_ML_TC: pt(120.59, 24.40),

    C_TONGXIAO: pt(120.67, 24.51),
    C_HOULONG: pt(120.75, 24.62),
    C_HC_ML: pt(120.84, 24.72),

    C_HSINCHU_N: pt(120.93, 24.85),
    C_TY_HC: pt(121.00, 24.95),

    C_GUANYIN: pt(121.08, 25.04),
    C_DAYUAN: pt(121.20, 25.10),

    // 內陸三縣交界點
    J_TY_NT_YL: pt(121.46, 24.74),
    J_TY_HC_YL: pt(121.36, 24.66),
    J_HC_ML_TC: pt(121.20, 24.48),
    J_HC_YL_TC: pt(121.31, 24.46),
    J_YL_TC_HL: pt(121.45, 24.33),
    J_TC_NTou_HL: pt(121.28, 24.16),
    J_TC_CH_NTou: pt(120.66, 24.01),
    J_CH_YLn_NTou: pt(120.64, 23.79),
    J_YLn_CY_NTou: pt(120.75, 23.59),
    J_CY_NTou_KH: pt(120.96, 23.47),
    J_NTou_HL_KH: pt(121.05, 23.48),
    J_HL_KH_TT: pt(121.03, 23.29),
    J_CY_TN_KH: pt(120.65, 23.24),
    J_KH_PT_TT: pt(120.86, 22.86)
  };

  // 共享內陸邊界折線
  const B = {
    NT_TY: [P.C_LINKOU, pt(121.37, 24.98), pt(121.40, 24.86), P.J_TY_NT_YL],
    NT_YL: [P.C_NT_YL, pt(121.80, 24.91), pt(121.62, 24.85), P.J_TY_NT_YL],
    TY_YL: [P.J_TY_NT_YL, P.J_TY_HC_YL],
    TY_HC: [P.C_TY_HC, pt(121.14, 24.86), pt(121.25, 24.78), P.J_TY_HC_YL],
    HC_YL: [P.J_TY_HC_YL, P.J_HC_YL_TC],
    HC_ML: [P.C_HC_ML, pt(120.98, 24.67), pt(121.10, 24.58), P.J_HC_ML_TC],
    HC_TC: [P.J_HC_ML_TC, P.J_HC_YL_TC],
    ML_TC: [P.C_ML_TC, pt(120.78, 24.33), pt(121.00, 24.36), P.J_HC_ML_TC],
    YL_TC: [P.J_HC_YL_TC, P.J_YL_TC_HL],
    YL_HL: [P.C_YL_HL, pt(121.60, 24.32), P.J_YL_TC_HL],
    TC_HL: [P.J_YL_TC_HL, P.J_TC_NTou_HL],
    TC_CH: [P.C_TC_CH, pt(120.58, 24.09), P.J_TC_CH_NTou],
    TC_NTou: [P.J_TC_CH_NTou, pt(120.90, 24.06), pt(121.10, 24.12), P.J_TC_NTou_HL],
    CH_NTou: [P.J_TC_CH_NTou, pt(120.63, 23.90), P.J_CH_YLn_NTou],
    CH_YLn: [P.C_CH_YLn, pt(120.44, 23.82), P.J_CH_YLn_NTou],
    YLn_NTou: [P.J_CH_YLn_NTou, pt(120.70, 23.69), P.J_YLn_CY_NTou],
    YLn_CY: [P.C_YLn_CY, pt(120.43, 23.55), P.J_YLn_CY_NTou],
    CY_NTou: [P.J_YLn_CY_NTou, P.J_CY_NTou_KH],
    NTou_KH: [P.J_CY_NTou_KH, P.J_NTou_HL_KH],
    NTou_HL: [P.J_TC_NTou_HL, pt(121.22, 23.90), pt(121.14, 23.68), P.J_NTou_HL_KH],
    CY_TN: [P.C_CY_TN, pt(120.38, 23.33), P.J_CY_TN_KH],
    CY_KH: [P.J_CY_TN_KH, pt(120.80, 23.35), P.J_CY_NTou_KH],
    HL_KH: [P.J_NTou_HL_KH, P.J_HL_KH_TT],
    HL_TT: [P.C_HL_TT, pt(121.28, 23.31), P.J_HL_KH_TT],
    TN_KH: [P.C_TN_KH, pt(120.38, 22.92), pt(120.52, 23.08), P.J_CY_TN_KH],
    KH_TT: [P.J_HL_KH_TT, pt(120.95, 23.08), P.J_KH_PT_TT],
    KH_PT: [P.C_KH_PT, pt(120.47, 22.64), pt(120.60, 22.78), pt(120.73, 22.85), P.J_KH_PT_TT],
    PT_TT: [P.J_KH_PT_TT, pt(120.82, 22.58), pt(120.82, 22.38), P.C_TT_PT]
  };

  function joinChain() {
    const out = [];
    for (let i = 0; i < arguments.length; i++) {
      const seg = arguments[i];
      for (let j = 0; j < seg.length; j++) {
        const cur = seg[j];
        const prev = out[out.length - 1];
        if (!prev || prev[0] !== cur[0] || prev[1] !== cur[1]) {
          out.push(cur);
        }
      }
    }
    return polyPath(out);
  }

  // 各縣市 SVG 路徑與繪製順序（面積大的在下，包圍在內部的市在上面）
  const SHAPES = [
    {
      id: 'newtaipei',
      d: joinChain(
        [P.C_LINKOU, P.C_TAMSUI, P.C_FUGUI, P.C_YEHLIU, P.C_KEELUNG_W, P.C_KEELUNG_E, P.C_BITOU, P.C_SANDIAO, P.C_NT_YL],
        B.NT_YL,
        rev(B.NT_TY)
      ),
      labelPos: pt(121.63, 24.94)
    },
    {
      id: 'yilan',
      d: joinChain(
        [P.C_NT_YL, P.C_TOUCHENG, P.C_ZHUANGWEI, P.C_SUAO, P.C_DONGAO, P.C_YL_HL],
        B.YL_HL,
        rev(B.YL_TC),
        rev(B.HC_YL),
        rev(B.TY_YL),
        rev(B.NT_YL)
      ),
      labelPos: pt(121.66, 24.64)
    },
    {
      id: 'taoyuan',
      d: joinChain(
        [P.C_TY_HC, P.C_GUANYIN, P.C_DAYUAN, P.C_LINKOU],
        B.NT_TY,
        B.TY_YL,
        rev(B.TY_HC)
      ),
      labelPos: pt(121.22, 24.93)
    },
    {
      id: 'hsinchucounty',
      d: joinChain(
        [P.C_HC_ML, P.C_HSINCHU_N, P.C_TY_HC],
        B.TY_HC,
        B.HC_YL,
        rev(B.HC_TC),
        rev(B.HC_ML)
      ),
      labelPos: pt(121.15, 24.69)
    },
    {
      id: 'miaoli',
      d: joinChain(
        [P.C_ML_TC, P.C_TONGXIAO, P.C_HOULONG, P.C_HC_ML],
        B.HC_ML,
        rev(B.ML_TC)
      ),
      labelPos: pt(120.86, 24.51)
    },
    {
      id: 'taichung',
      d: joinChain(
        [P.C_TC_CH, P.C_WUQI, P.C_ML_TC],
        B.ML_TC,
        B.HC_TC,
        B.YL_TC,
        B.TC_HL,
        rev(B.TC_NTou),
        rev(B.TC_CH)
      ),
      labelPos: pt(120.88, 24.22)
    },
    {
      id: 'changhua',
      d: joinChain(
        [P.C_CH_YLn, P.C_FANGYUAN, P.C_LUKANG, P.C_TC_CH],
        B.TC_CH,
        B.CH_NTou,
        rev(B.CH_YLn)
      ),
      labelPos: pt(120.46, 23.97)
    },
    {
      id: 'nantou',
      d: joinChain(
        B.TC_NTou,
        B.NTou_HL,
        rev(B.NTou_KH),
        rev(B.CY_NTou),
        rev(B.YLn_NTou),
        rev(B.CH_NTou)
      ),
      labelPos: pt(120.94, 23.84)
    },
    {
      id: 'yunlin',
      d: joinChain(
        [P.C_YLn_CY, P.C_TAISI, P.C_CH_YLn],
        B.CH_YLn,
        B.YLn_NTou,
        rev(B.YLn_CY)
      ),
      labelPos: pt(120.43, 23.69)
    },
    {
      id: 'chiayicounty',
      d: joinChain(
        [P.C_CY_TN, P.C_BUDAI, P.C_YLn_CY],
        B.YLn_CY,
        B.CY_NTou,
        rev(B.CY_KH),
        rev(B.CY_TN)
      ),
      labelPos: pt(120.66, 23.43)
    },
    {
      id: 'tainan',
      d: joinChain(
        [P.C_TN_KH, P.C_ANPING, P.C_QIGU, P.C_BEIMEN, P.C_CY_TN],
        B.CY_TN,
        rev(B.TN_KH)
      ),
      labelPos: pt(120.31, 23.14)
    },
    {
      id: 'kaohsiung',
      d: joinChain(
        [P.C_KH_PT, P.C_KAOHSIUNG, P.C_ZIGUAN, P.C_TN_KH],
        B.TN_KH,
        B.CY_KH,
        B.NTou_KH,
        B.HL_KH,
        B.KH_TT,
        rev(B.KH_PT)
      ),
      labelPos: pt(120.62, 22.97)
    },
    {
      id: 'pingtung',
      d: joinChain(
        [P.C_TT_PT, P.C_MANZHOU, P.C_ELUANBI, P.C_MAOBITOU, P.C_CHECHENG, P.C_FANGSHAN, P.C_FANGLIAO, P.C_DONGGANG, P.C_KH_PT],
        B.KH_PT,
        B.PT_TT
      ),
      labelPos: pt(120.67, 22.52)
    },
    {
      id: 'hualien',
      d: joinChain(
        [P.C_YL_HL, P.C_QINGSHUI, P.C_HUALIEN, P.C_YANLIAO, P.C_FENGBIN, P.C_HL_TT],
        B.HL_TT,
        rev(B.HL_KH),
        rev(B.NTou_HL),
        rev(B.TC_HL),
        rev(B.YL_HL)
      ),
      labelPos: pt(121.39, 23.82)
    },
    {
      id: 'taitung',
      d: joinChain(
        [P.C_HL_TT, P.C_SANXIAN, P.C_DULAN, P.C_TAITUNG, P.C_TAIMALI, P.C_DAWU, P.C_TT_PT],
        rev(B.PT_TT),
        rev(B.KH_TT),
        rev(B.HL_TT)
      ),
      labelPos: pt(121.08, 22.88)
    },

    // ===== 繪製在上層的市（較小行政區，放大好點擊） =====
    {
      id: 'taipei',
      d: polyPath([
        pt(121.47, 25.13),
        pt(121.56, 25.19),
        pt(121.65, 25.10),
        pt(121.62, 24.98),
        pt(121.52, 24.97),
        pt(121.46, 25.04)
      ]),
      labelPos: pt(121.55, 25.08)
    },
    {
      id: 'keelung',
      d: polyPath([
        P.C_KEELUNG_W,
        P.C_KEELUNG_E,
        pt(121.82, 25.07),
        pt(121.74, 25.05),
        pt(121.68, 25.09)
      ]),
      labelPos: pt(121.75, 25.11)
    },
    {
      id: 'hsinchucity',
      d: polyPath([
        P.C_HC_ML,
        P.C_HSINCHU_N,
        pt(121.02, 24.81),
        pt(120.98, 24.72),
        pt(120.90, 24.70)
      ]),
      labelPos: pt(120.94, 24.78)
    },
    {
      id: 'chiayicity',
      d: polyPath([
        pt(120.38, 23.51),
        pt(120.51, 23.52),
        pt(120.53, 23.44),
        pt(120.41, 23.42),
        pt(120.37, 23.46)
      ]),
      labelPos: pt(120.45, 23.47)
    },

    // ===== 離島三縣（台灣國小課本標準離島圖框位置，放大好點擊） =====
    {
      id: 'lienchiang',
      isIslandBox: true,
      box: { x: 22, y: 36, w: 112, h: 86 },
      d:
        'M 54,66 L 72,58 L 86,65 L 80,79 L 62,82 L 50,74 Z ' +
        'M 94,54 L 108,52 L 114,62 L 103,69 L 92,64 Z ' +
        'M 42,92 L 58,89 L 64,99 L 50,105 L 39,99 Z',
      labelPos: [78, 114]
    },
    {
      id: 'kinmen',
      isIslandBox: true,
      box: { x: 22, y: 140, w: 112, h: 86 },
      d:
        'M 46,174 L 68,164 L 84,173 L 108,162 L 118,174 L 111,192 L 88,187 L 64,196 L 44,188 Z ' +
        'M 32,188 L 42,184 L 44,197 L 34,200 Z',
      labelPos: [78, 218]
    },
    {
      id: 'penghu',
      isIslandBox: true,
      box: { x: 28, y: 355, w: 108, h: 108 },
      d:
        'M 64,394 L 86,386 L 98,398 L 93,416 L 78,422 L 66,412 Z ' +
        'M 54,376 L 68,372 L 73,384 L 58,387 Z ' +
        'M 48,402 L 60,399 L 62,414 L 50,416 Z ' +
        'M 72,429 L 84,426 L 86,439 L 74,441 Z',
      labelPos: [82, 454]
    }
  ];

  // 可愛小離島裝飾座標（龜山島、綠島、蘭嶼、小琉球）
  const MINI_ISLANDS = [
    { name: '龜山島', pos: pt(121.95, 24.84), r: 6, icon: '🐢' },
    { name: '綠島', pos: pt(121.48, 22.66), r: 5, icon: '' },
    { name: '蘭嶼', pos: pt(121.55, 22.05), r: 6.5, icon: '' },
    { name: '小琉球', pos: pt(120.37, 22.34), r: 4.5, icon: '' }
  ];

  // 特殊旅程地標（板橋、羅東、蘇澳）
  const TRIP_PINS = {
    banqiao: { pos: pt(121.46, 25.01), label: '板橋' },
    luodong: { pos: pt(121.77, 24.68), label: '羅東' },
    suao: { pos: pt(121.85, 24.59), label: '蘇澳' }
  };

  /**
   * 在指定容器建立互動台灣地圖 SVG
   * options: {
   *   onSelect(countyId),
   *   showTripPins: boolean,
   *   showLabels: boolean,
   *   exploredSet: Set<string>,
   *   selectedId: string | null,
   *   regionFilter: string | 'all',
   *   quizMode: boolean
   * }
   */
  function renderTaiwanMap(container, options) {
    const opts = options || {};
    const { REGIONS, COUNTY_MAP } = global.TAIWAN_DATA;
    const explored = opts.exploredSet || new Set();
    const filter = opts.regionFilter || 'all';

    // 建立離島虛線框
    const islandBoxesHtml = SHAPES.filter((s) => s.isIslandBox)
      .map((s) => {
        const b = s.box;
        return `<rect class="island-inset-box" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="14" />`;
      })
      .join('');

    // 建立 22 縣市路徑
    const countiesHtml = SHAPES.map((s) => {
      const c = COUNTY_MAP[s.id];
      const reg = REGIONS[c.region];
      const isSelected = opts.selectedId === s.id;
      const isDimmed = filter !== 'all' && c.region !== filter;
      const isExplored = explored.has(s.id);
      const isTripTarget = opts.showTripPins && (s.id === 'newtaipei' || s.id === 'yilan');

      const classes = [
        'county-shape',
        `region-${c.region}`,
        isSelected ? 'is-selected' : '',
        isDimmed ? 'is-dimmed' : '',
        isExplored && !opts.quizMode ? 'is-explored' : '',
        isTripTarget ? 'is-trip-highlight' : ''
      ]
        .filter(Boolean)
        .join(' ');

      const fill = reg.color;

      // 離島框加上透明大點擊區，小行政區（台北/基隆/新竹市/嘉義市）加上手指觸控加大熱區，iPad 更好點！
      const smallTouchIds = { taipei: 22, keelung: 20, hsinchucity: 20, chiayicity: 20 };
      let hitArea = '';
      if (s.isIslandBox) {
        hitArea = `<rect class="island-hit-area" x="${s.box.x}" y="${s.box.y}" width="${s.box.w}" height="${s.box.h}" rx="14" fill="transparent" />`;
      } else if (smallTouchIds[s.id]) {
        const [hx, hy] = s.labelPos;
        hitArea = `<circle class="small-touch-hit" cx="${hx}" cy="${hy}" r="${smallTouchIds[s.id]}" fill="transparent" />`;
      }

      return (
        `<g class="county-group ${classes}" data-county="${s.id}" role="button" tabindex="0" aria-label="${global.ZY.strip(c.name)}">` +
        hitArea +
        `<path class="county-path" d="${s.d}" fill="${fill}" />` +
        `</g>`
      );
    }).join('');

    // 小離島裝飾
    const miniIslandsHtml = MINI_ISLANDS.map((m) => {
      const [x, y] = m.pos;
      return (
        `<g class="mini-island">` +
        `<circle cx="${x}" cy="${y}" r="${m.r}" fill="#8ED081" stroke="#ffffff" stroke-width="1.6" />` +
        (m.icon ? `<text x="${x + 12}" y="${y + 5}" font-size="16">${m.icon}</text>` : '') +
        `</g>`
      );
    }).join('');

    // 縣市圖示（非考驗模式時顯示可愛代表圖示與已探索星星，避免無注音國字）
    const labelsHtml = opts.showLabels
      ? SHAPES.map((s) => {
          const c = COUNTY_MAP[s.id];
          const [lx, ly] = s.labelPos;
          const isExplored = explored.has(s.id);
          const isDimmed = filter !== 'all' && c.region !== filter;
          // 小行政區稍微縮小圖示以免重疊
          const isSmall = ['taipei', 'keelung', 'hsinchucity', 'chiayicity'].includes(s.id);
          const iconSize = isSmall ? 13 : 18;
          const starBadge = isExplored && !opts.quizMode
            ? `<text x="${lx + (isSmall ? 8 : 11)}" y="${ly - (isSmall ? 6 : 8)}" font-size="11" class="explored-star">⭐</text>`
            : '';
          return (
            `<g class="map-label ${isDimmed ? 'is-dimmed' : ''}" pointer-events="none">` +
            `<text x="${lx}" y="${ly + 1}" text-anchor="middle" dominant-baseline="middle" font-size="${iconSize}" class="map-icon-text">${c.icon}</text>` +
            starBadge +
            `</g>`
          );
        }).join('')
      : '';

    // 板橋 -> 羅東/蘇澳 亮點弧線與星星（在探索模式展示）
    const [bx, by] = TRIP_PINS.banqiao.pos;
    const [lx, ly] = TRIP_PINS.luodong.pos;
    const [sx, sy] = TRIP_PINS.suao.pos;
    const tripOverlayHtml = opts.showTripPins
      ? `<g class="trip-map-overlay" pointer-events="none">
          <path d="M ${bx},${by} Q ${(bx + sx) / 2 + 28},${by - 22} ${lx},${ly} L ${sx},${sy}"
                fill="none" stroke="#E53935" stroke-width="3.5" stroke-dasharray="6 5" stroke-linecap="round" class="trip-dash-line" />
          <circle cx="${bx}" cy="${by}" r="6" fill="#FF5722" stroke="#fff" stroke-width="2" />
          <circle cx="${lx}" cy="${ly}" r="5" fill="#FFC107" stroke="#fff" stroke-width="2" />
          <circle cx="${sx}" cy="${sy}" r="6" fill="#E91E63" stroke="#fff" stroke-width="2" />
        </g>`
      : '';

    // 指南針（純圖形箭頭，搭配下方 HTML 全注音方位標籤）
    const compassHtml = `
      <g class="map-compass" transform="translate(476, 622)">
        <circle cx="0" cy="0" r="38" fill="rgba(255,255,255,0.9)" stroke="#5C9CE6" stroke-width="2.5" />
        <polygon points="0,-20 6,-2 0,-6 -6,-2" fill="#EF5350" />
        <polygon points="0,20 6,2 0,6 -6,2" fill="#90CAF9" />
        <circle cx="0" cy="0" r="3" fill="#455A64" />
      </g>
    `;

    // 海洋波浪裝飾（海域名稱改用 HTML 全注音浮動標籤）
    const oceanHtml = `
      <g class="ocean-decor" pointer-events="none">
        <path d="M 155,280 Q 168,274 181,280 T 207,280" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="2.5" stroke-linecap="round" />
        <path d="M 465,355 Q 478,349 491,355 T 517,355" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="2.5" stroke-linecap="round" />
        <path d="M 425,525 Q 438,519 451,525 T 477,525" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="2.5" stroke-linecap="round" />
      </g>
    `;

    // 全注音 HTML 浮層（海洋名稱、指南針北南東西、離島標籤）
    const ZY = global.ZY;
    const islandTagOverlay = opts.showLabels
      ? `
        <div class="map-html-tag island-tag" style="left:13.9%;top:16.5%;">${ZY.render('馬(ㄇㄚˇ)祖(ㄗㄨˇ)')}</div>
        <div class="map-html-tag island-tag" style="left:13.9%;top:31.2%;">${ZY.render('金(ㄐㄧㄣ)門(ㄇㄣˊ)')}</div>
        <div class="map-html-tag island-tag" style="left:14.6%;top:64.5%;">${ZY.render('澎(ㄆㄥˊ)湖(ㄏㄨˊ)')}</div>
      `
      : '';

    const htmlOverlays = `
      <div class="map-html-overlays" aria-hidden="true">
        <div class="map-html-tag ocean-tag" style="left:22%;top:77%;">${ZY.render('台(ㄊㄞˊ)灣(ㄨㄢ)海(ㄏㄞˇ)峽(ㄒㄧㄚˊ)')}</div>
        <div class="map-html-tag ocean-tag" style="left:85%;top:59%;">${ZY.render('太(ㄊㄞˋ)平(ㄆㄧㄥˊ)洋(ㄧㄤˊ)')}</div>
        <div class="map-html-tag compass-tag compass-n" style="left:85%;top:80.5%;">${ZY.render('北(ㄅㄟˇ)')}</div>
        <div class="map-html-tag compass-tag" style="left:85%;top:94.5%;">${ZY.render('南(ㄋㄢˊ)')}</div>
        <div class="map-html-tag compass-tag" style="left:75.8%;top:87.5%;">${ZY.render('西(ㄒㄧ)')}</div>
        <div class="map-html-tag compass-tag" style="left:94.2%;top:87.5%;">${ZY.render('東(ㄉㄨㄥ)')}</div>
        ${islandTagOverlay}
      </div>
    `;

    container.innerHTML = `
      <div class="map-svg-wrap">
        <svg class="taiwan-svg" viewBox="0 0 560 710" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="台灣各縣市互動地圖">
          <defs>
            <filter id="map-shadow" x="-5%" y="-5%" width="110%" height="110%">
              <feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#2c6b9e" flood-opacity="0.18" />
            </filter>
          </defs>
          ${oceanHtml}
          ${islandBoxesHtml}
          <g filter="url(#map-shadow)">
            ${countiesHtml}
          </g>
          ${miniIslandsHtml}
          ${tripOverlayHtml}
          ${labelsHtml}
          ${compassHtml}
        </svg>
        ${htmlOverlays}
      </div>
    `;

    // 綁定點擊、滑鼠懸停與鍵盤事件
    container.querySelectorAll('.county-group').forEach((g) => {
      const id = g.getAttribute('data-county');
      const activate = () => {
        if (typeof opts.onSelect === 'function') {
          opts.onSelect(id, g);
        }
      };
      g.addEventListener('click', activate);
      if (typeof opts.onHover === 'function') {
        g.addEventListener('mouseenter', () => opts.onHover(id));
        g.addEventListener('mouseleave', () => opts.onHover(null));
      }
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });
  }

  /**
   * 計算從 clickedId 到 targetId 的簡易方位提示（北/南/東/西），教小一認識方向！
   */
  function getDirectionHint(clickedId, targetId) {
    const { COUNTY_MAP } = global.TAIWAN_DATA;
    const a = COUNTY_MAP[clickedId];
    const b = COUNTY_MAP[targetId];
    if (!a || !b) return '';

    if (b.region === 'island' && a.region !== 'island') {
      return '它(ㄊㄚ)是(ㄕˋ)在(ㄗㄞˋ)左(ㄗㄨㄛˇ)邊(ㄅㄧㄢ)海(ㄏㄞˇ)上(ㄕㄤˋ)框(ㄎㄨㄤ)框(ㄎㄨㄤ)裡(ㄌㄧˇ)的(˙ㄉㄜ)離(ㄌㄧˊ)島(ㄉㄠˇ)喔(˙ㄛ)！';
    }

    const dLat = b.lat - a.lat; // >0 往北（上面）
    const dLon = b.lon - a.lon; // >0 往東（右邊）

    let ns = '';
    if (dLat > 0.25) ns = '北(ㄅㄟˇ)邊(ㄅㄧㄢ)（上(ㄕㄤˋ)面(ㄇㄧㄢˋ)）';
    else if (dLat < -0.25) ns = '南(ㄋㄢˊ)邊(ㄅㄧㄢ)（下(ㄒㄧㄚˋ)面(ㄇㄧㄢˋ)）';

    let ew = '';
    if (dLon > 0.25) ew = '東(ㄉㄨㄥ)邊(ㄅㄧㄢ)（右(ㄧㄡˋ)邊(ㄅㄧㄢ)）';
    else if (dLon < -0.25) ew = '西(ㄒㄧ)邊(ㄅㄧㄢ)（左(ㄗㄨㄛˇ)邊(ㄅㄧㄢ)）';

    if (ns && ew) {
      return `在(ㄗㄞˋ)它(ㄊㄚ)的(˙ㄉㄜ)${ns}和(ㄏㄢˋ)${ew}喔(˙ㄛ)！`;
    }
    if (ns) return `再(ㄗㄞˋ)往(ㄨㄤˇ)${ns}找(ㄓㄠˇ)找(ㄓㄠˇ)看(ㄎㄢˋ)！`;
    if (ew) return `再(ㄗㄞˋ)往(ㄨㄤˇ)${ew}找(ㄓㄠˇ)找(ㄓㄠˇ)看(ㄎㄢˋ)！`;
    return '就(ㄐㄧㄡˋ)在(ㄗㄞˋ)它(ㄊㄚ)旁(ㄆㄤˊ)邊(ㄅㄧㄢ)不(ㄅㄨˋ)遠(ㄩㄢˇ)喔(˙ㄛ)！';
  }

  global.TAIWAN_MAP = {
    render: renderTaiwanMap,
    getDirectionHint,
    SHAPES
  };
})(window);
