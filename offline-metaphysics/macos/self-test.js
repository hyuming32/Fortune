(async () => {
  const $ = s => document.querySelector(s);
  const check = (condition, reason) => { if (!condition) throw new Error(reason); };
  try {
    const panel = $('#chart-panel');
    $('#demo').click();
    const natal = panel.querySelector('.readings');
    check(!$('#results').hidden && natal && natal.textContent.includes('性格與行動') &&
      natal.textContent.includes('職涯與工作方式') && natal.textContent.includes('身宮與成熟後的重心'),
      '紫微斗數沒有顯示本命解讀');
    check(natal.querySelectorAll('.reading').length >= 13 && natal.textContent.includes('住處、家庭與長期安排') &&
      !/undefined|一起讀|避免把祿|起讀/.test(natal.textContent), '紫微未顯示完整的人物解讀');
    panel.querySelector('[data-reading="reading-8"]').click();
    check(document.activeElement.id === 'reading-8', '解讀目錄沒有移到選定段落');
    $('#tab-bazi').click();
    check(panel.textContent.includes('己卯') && panel.textContent.includes('戊午'),
      '八字沒有重現示範四柱');
    const baziNatal = panel.querySelector('.readings');
    check(baziNatal && baziNatal.textContent.includes('你的核心格局與天賦底色') &&
      /身強|身弱|中和偏強|中和偏弱/.test(baziNatal.textContent) &&
      /命局偏燥|命局偏寒|濕潤平衡/.test(baziNatal.textContent), '八字未顯示強弱、日主與調候');
    check(!/月令如何取格|仍須合看|才知道能保留多少/.test(baziNatal.textContent), '八字解讀還有教學口吻');
    $('#tab-west').click();
    check(panel.querySelector('svg') && panel.textContent.includes('調停三角｜太陽是你的天然解方') &&
      panel.textContent.includes('早 5 分鐘，太陽會從第 9 宮進入第 10 宮'), '西洋星盤或相位／交界判讀有誤');
    check(panel.querySelectorAll('.reading').length >= 15 && panel.textContent.includes('你的核心決策驅動力') &&
      panel.textContent.includes('你如何思考與溝通'), '西洋未顯示守護鏈及分主題解讀');
    const zodiacSelect = panel.querySelector('[data-zodiac-select]');
    check(zodiacSelect?.options.length === 12 && zodiacSelect.value === '9', '星線圖未預選本命太陽星座');
    zodiacSelect.value = '1';
    zodiacSelect.dispatchEvent(new Event('change', {bubbles:true}));
    const zodiacImage = panel.querySelector('.zodiac-art img');
    await zodiacImage.decode();
    check(zodiacImage.alt.includes('金牛座') && zodiacImage.naturalWidth > 0, '星線圖切換失敗');

    const edit = async (selector,value) => {
      const node=$(selector);
      node.value=value;
      node.dispatchEvent(new Event("input",{bubbles:true}));
      await new Promise(resolve=>setTimeout(resolve,40));
      check(!$('#timeline-status').textContent,'時間軸錯誤：'+$('#timeline-status').textContent);
    };
    await edit('#timeline-date','2026-02-16');
    check($('#timeline-summary').textContent.includes('乙巳流年') && $('#timeline-summary').textContent.includes('丙午流年'),
      '紫微農曆與八字立春界線未分開');
    $('#tab-ziwei').click();
    check(panel.querySelectorAll('.palace-overlays').length===12 && panel.textContent.includes('大限四化與流年四化'),
      '紫微十二宮未覆蓋時間軸');
    await edit('#timeline-date','2026-02-17');
    check(!$('#timeline-summary').textContent.includes('乙巳流年') && panel.textContent.includes('流年命宮在 午'),
      '農曆換年未更新命宮');
    await edit('#timeline-slider','2027');
    check($('#timeline-date').value==='2027-02-17' && $('#timeline-year').value==='2027',
      '年份滑桿未同步日期');
    $('#tab-bazi').click();
    check(panel.textContent.includes('丁未') && panel.textContent.includes('跨層沖合、刑害與合會'),
      '八字頁沒有使用同一時間軸');
    $('#tab-west').click();
    check(panel.textContent.includes('長期課題') && panel.textContent.includes('短期觸發'), '西洋行運缺少時間分類');
    await edit('#timeline-orb','3');
    check(panel.textContent.includes('行運容許度 3°') && /【正在升溫】|【正在收尾】/.test(panel.textContent), '容許度調整未重算西洋行運');

    $('#date').value = '1988-02-29';
    $('#time').value = '07:26';
    $('#place').value = '埔里';
    $('#gender').value = '女';
    $('#birth-form').requestSubmit();
    check(!$('#results').hidden && $('#result-meta').textContent.includes('埔里'), '換出生資料後沒有重算');
    $('#tab-bazi').click();
    check(panel.textContent.includes('戊辰') && !panel.textContent.includes('己卯'), '換日期後四柱沒有更新');
    check(panel.querySelectorAll('.reading').length >= 3 && !panel.textContent.includes('undefined'),
      '第二組出生資料的八字進階解讀缺漏');
    $('#tab-ziwei').click();
    check(panel.querySelectorAll('.reading').length >= 13 && !panel.textContent.includes('undefined'),
      '第二組出生資料的紫微進階解讀缺漏');
    $('#tab-west').click();
    check(panel.querySelectorAll('.reading').length >= 14 && !panel.textContent.includes('undefined'),
      '第二組出生資料的西洋進階解讀缺漏');
    $('#date').value = '1983-05-26';
    $('#time').value = '02:00';
    $('#birth-form').requestSubmit();
    $('#tab-bazi').click();
    const example = panel.querySelector('.readings')?.textContent ?? '';
    check(['甲木日主','參天大樹','中和偏強','命局偏燥','食傷配印','巳亥相沖','水生木、木生火','自己主導的小專案']
      .every(phrase => example.includes(phrase)), '指定命盤的日主、組合與通關未完整呈現');

    const location = $('#place');
    check([...location.options].some(option => option.value === '彰化'), '出生地缺少彰化');
    location.value = 'custom';
    location.dispatchEvent(new Event('change'));
    check(!$('#custom-location').hidden && !$('#latitude').disabled, '未顯示自訂出生地欄位');
    $('#latitude').value = '35.6762';
    $('#longitude').value = '139.6503';
    $('#birth-zone').value = 'Asia/Tokyo';
    $('#birth-form').requestSubmit();
    check(!$('#results').hidden && $('#result-meta').textContent.includes('Asia/Tokyo'), '自訂出生地排盤失敗');
    $('#tab-west').click();
    check(panel.querySelector('svg') && panel.textContent.includes('Placidus 宮制'), '自訂地點未顯示西洋星盤');
    $('#unknown').click();
    $('#birth-form').requestSubmit();
    check($('#timeline-controls').hidden && $('#time').disabled && panel.textContent.includes('八字日期參考'), '無出生時間沒有顯示日期參考');
    $('#tab-west').click();
    check(panel.textContent.includes('需要出生時間') && !panel.querySelector('svg'), '無出生時間仍排出完整西洋盤');
    check(performance.getEntriesByType('resource').every(entry => entry.name.startsWith('data:')), '頁面發出額外資源請求');
    return 'passed';
  } catch (error) { return error.message; }
})()
