/**
 * 台灣國小標準「右側直式注音」渲染引擎
 * 格式：字(注音)，例如 "台(ㄊㄞˊ)灣(ㄨㄢ)的(˙ㄉㄜ)美(ㄇㄟˇ)食(ㄕˊ)！"
 */
(function (global) {
  'use strict';

  const TONE_MARKS = new Set(['ˊ', 'ˇ', 'ˋ']);
  // 匹配：單一中文字（或擴展漢字）加上括號內的注音符號與聲調
  const ZHUYIN_REGEX = /([\u3400-\u9FFF\uF900-\uFAFF])\(([ㄅ-ㄩˊˇˋ˙]+)\)/g;

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * 將單一字與其注音轉換為台灣國小課本樣式 HTML
   */
  function renderSingleChar(han, bopo) {
    let neutral = false;
    let tone = '';
    let syms = bopo;

    if (syms.startsWith('˙')) {
      neutral = true;
      syms = syms.slice(1);
    } else if (syms.endsWith('˙')) {
      neutral = true;
      syms = syms.slice(0, -1);
    }

    if (!neutral && syms.length > 0) {
      const last = syms[syms.length - 1];
      if (TONE_MARKS.has(last)) {
        tone = last;
        syms = syms.slice(0, -1);
      }
    }

    const symSpans = Array.from(syms)
      .map((s) => `<span class="zy-s">${s}</span>`)
      .join('');

    const countClass = `zy-cnt-${syms.length}`;
    const neutralHtml = neutral ? '<span class="zy-dot">˙</span>' : '';
    const toneHtml = tone ? `<span class="zy-tone">${tone}</span>` : '';

    return (
      `<span class="zy-char">` +
      `<span class="zy-han">${han}</span>` +
      `<span class="zy-bopo ${countClass}${neutral ? ' zy-is-neutral' : ''}" aria-hidden="true">` +
      `<span class="zy-col">${neutralHtml}${symSpans}</span>` +
      `${toneHtml}` +
      `</span>` +
      `</span>`
    );
  }

  /**
   * 將含注音標記的字串轉為 HTML
   */
  function renderZhuyin(text) {
    if (!text) return '';
    let result = '';
    let lastIndex = 0;
    ZHUYIN_REGEX.lastIndex = 0;

    let match;
    while ((match = ZHUYIN_REGEX.exec(text)) !== null) {
      if (match.index > lastIndex) {
        const plain = text.slice(lastIndex, match.index);
        result += renderPlainSegment(plain);
      }
      result += renderSingleChar(match[1], match[2]);
      lastIndex = ZHUYIN_REGEX.lastIndex;
    }

    if (lastIndex < text.length) {
      result += renderPlainSegment(text.slice(lastIndex));
    }

    return result;
  }

  function renderPlainSegment(plain) {
    return escapeHtml(plain).replace(/\n/g, '<br>');
  }

  /**
   * 去除注音括號，取得純國字（供語音朗讀與 aria-label 使用）
   */
  function stripZhuyin(text) {
    if (!text) return '';
    return text.replace(ZHUYIN_REGEX, '$1');
  }

  /**
   * 產生附帶朗讀按鈕的注音文字區塊（可選）
   */
  function renderSpeakable(text, extraClass) {
    const plain = stripZhuyin(text);
    const safePlain = escapeHtml(plain);
    return (
      `<span class="zy-wrap ${extraClass || ''}" aria-label="${safePlain}">` +
      renderZhuyin(text) +
      `</span>`
    );
  }

  global.ZY = {
    render: renderZhuyin,
    strip: stripZhuyin,
    wrap: renderSpeakable
  };
})(window);
