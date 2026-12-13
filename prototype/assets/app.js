/* 有备（工作名）· 原型脚本（渐进增强）
   约定：应急查阅页的核心内容是静态 HTML，不依赖本文件也能阅读和打印。
   本文件不发起任何网络请求，不向服务器发送任何用户输入。 */
(function () {
  'use strict';
  var doc = document;
  doc.documentElement.classList.add('js');

  /* 仅保存在本机浏览器中的偏好。无法写入时静默降级。 */
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* 忽略 */ } }
  };

  /* 1. 导航：页面用 <body data-mode> 声明所属模式，导航据此标记当前项 */
  var mode = doc.body.getAttribute('data-mode');
  Array.prototype.forEach.call(doc.querySelectorAll('.modes a'), function (a) {
    if (mode ? a.getAttribute('data-mode') === mode : a.getAttribute('href') === location.pathname.split('/').pop()) {
      a.setAttribute('aria-current', 'page');
    }
  });

  /* 断网提示：告诉用户看到的是旧副本，而不是最新信息 */
  var offlineNote = doc.querySelector('[data-offline-note]');
  if (offlineNote) {
    var showOffline = function () { offlineNote.hidden = navigator.onLine; };
    window.addEventListener('offline', showOffline);
    window.addEventListener('online', showOffline);
    showOffline();
  }

  /* 2. 评审视图：显示行内的依据标注与设计备注 */
  var reviewBtn = doc.querySelector('[data-review-toggle]');
  if (reviewBtn) {
    var setReview = function (on) {
      doc.body.classList.toggle('review', on);
      reviewBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      reviewBtn.textContent = '评审视图：' + (on ? '开' : '关');
      applyRegion();
    };
    setReview(store.get('yb_review') === '1');
    reviewBtn.addEventListener('click', function () {
      var on = !doc.body.classList.contains('review');
      setReview(on);
      store.set('yb_review', on ? '1' : '0');
    });
  }

  /* 3. 地区：只保存在本机。未设置地区时，只显示全国通用内容。 */
  var regionSelect = doc.querySelector('[data-region-select]');
  function applyRegion() {
    var region = store.get('yb_region') || '';
    Array.prototype.forEach.call(doc.querySelectorAll('[data-region-only]'), function (el) {
      var match = el.getAttribute('data-region-only') === region;
      var show = match || doc.body.classList.contains('review');
      el.hidden = !show;
    });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-region-name]'), function (el) {
      el.textContent = region || '未设置';
    });
    var unsetNote = doc.querySelector('[data-region-unset]');
    if (unsetNote) unsetNote.hidden = !!region;
  }
  if (regionSelect) {
    regionSelect.value = store.get('yb_region') || '';
    regionSelect.addEventListener('change', function () {
      if (regionSelect.value) { store.set('yb_region', regionSelect.value); } else { store.del('yb_region'); }
      applyRegion();
    });
  }
  applyRegion();

  /* 4. 应急入口：按关键词过滤（纯本地，不联网搜索） */
  var filter = doc.querySelector('[data-filter]');
  if (filter) {
    var items = doc.querySelectorAll('[data-list] > li');
    filter.addEventListener('input', function () {
      var q = filter.value.trim();
      var shown = 0;
      Array.prototype.forEach.call(items, function (li) {
        li.hidden = q !== '' && li.textContent.indexOf(q) === -1;
        if (!li.hidden) shown++;
      });
      var count = doc.querySelector('[data-filter-count]');
      if (count) count.textContent = q ? '找到 ' + shown + ' 条' : '';
    });
  }

  /* 5. 分支判断：由页面内的 JSON 数据驱动 */
  var mount = doc.querySelector('[data-branch]');
  if (mount) {
    var graph = JSON.parse(doc.getElementById(mount.getAttribute('data-branch')).textContent);
    var history = [];   // 走过的节点
    var errors = [];    // 关键错误
    var weak = [];      // 不够稳妥的选择

    function el(tag, cls, text) {
      var n = doc.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    }

    function summary() {
      var box = el('div', 'box first');
      box.setAttribute('tabindex', '-1');
      box.appendChild(el('h3', null, '这次练习的结果'));
      box.appendChild(el('p', null, '你走了 ' + history.length + ' 个判断点，其中关键错误 ' + errors.length + ' 个，不够稳妥的选择 ' + weak.length + ' 个。'));
      var list = el('ul');
      if (!errors.length && !weak.length) {
        var li0 = el('li', null, '没有记录到错误。这只说明你在这个练习里选对了，不等于在真实来电中一定能识别——真实来电有时间压力和情绪压力。');
        list.appendChild(li0);
      } else {
        // 关键错误和不够稳妥的选择分开列出，都写明是哪一步、错在哪里；不给分数
        history.forEach(function (h) {
          if (h.choice.verdict === 'bad') list.appendChild(el('li', null, '关键错误 · 第 ' + h.no + ' 步「' + h.node.title + '」：' + h.choice.brief));
          else if (h.choice.verdict === 'weak') list.appendChild(el('li', null, '不够稳妥 · 第 ' + h.no + ' 步「' + h.node.title + '」：' + h.choice.brief));
        });
      }
      box.appendChild(list);
      var more = el('p', null, '每一步容易错在哪里，见下面的');
      var link = doc.createElement('a');
      link.href = '#answer-key';
      link.textContent = '“这个练习里的关键判断”';
      more.appendChild(link);
      more.appendChild(doc.createTextNode('。'));
      box.appendChild(more);
      var again = el('button', 'btn', '重新练习');
      again.type = 'button';
      again.addEventListener('click', start);
      box.appendChild(again);
      mount.appendChild(box);
      box.focus();
    }

    function confirmChoice(node, no) {
      var picked = mount.querySelector('input[name="step-' + no + '"]:checked');
      if (!picked) {
        var warn = mount.querySelector('[data-need-pick]');
        warn.textContent = '请先选择一项，再查看反馈。';
        return;
      }
      var choice = node.options[Number(picked.value)];
      if (choice.verdict === 'bad') errors.push(node.title); else if (choice.verdict === 'weak') weak.push(node.title);
      history.push({ node: node, choice: choice, no: no });

      // 已回答的判断点留在页面上供回看，但按钮全部停用，避免重复提交或退回旧的判断点
      Array.prototype.forEach.call(mount.querySelectorAll('input, button'), function (c) { c.disabled = true; });
      var need = mount.querySelector('[data-need-pick]');
      if (need) need.textContent = '';

      var fb = el('div', 'feedback ' + (choice.verdict === 'good' ? 'good' : choice.verdict === 'weak' ? 'warn' : 'bad'));
      fb.setAttribute('role', 'status');
      var h = el('h4', null, choice.verdict === 'good' ? '这个选择更稳妥' : choice.verdict === 'weak' ? '可以，但还不够' : '这是一个关键错误');
      fb.appendChild(h);
      fb.appendChild(el('p', null, choice.feedback));
      if (choice.principle) fb.appendChild(el('p', 'meta', '通用原则：' + choice.principle));
      mount.appendChild(fb);

      if (choice.next) {
        var next = el('button', 'btn primary', '继续');
        next.type = 'button';
        next.addEventListener('click', function () { render(choice.next); });
        mount.appendChild(next);
      } else {
        var end = el('button', 'btn primary', '看结果');
        end.type = 'button';
        end.addEventListener('click', summary);
        mount.appendChild(end);
      }
      h.setAttribute('tabindex', '-1');
      h.focus();
    }

    function render(id) {
      var node = graph.nodes[id];
      Array.prototype.forEach.call(mount.querySelectorAll('button'), function (b) { b.disabled = true; });
      var no = history.length + 1;
      var fs = doc.createElement('fieldset');
      fs.className = 'field';
      var lg = doc.createElement('legend');
      lg.textContent = '第 ' + no + ' 步 · ' + node.title;
      fs.appendChild(lg);
      if (node.scene) fs.appendChild(el('p', null, node.scene));
      node.options.forEach(function (opt, i) {
        var lab = el('label', 'choice');
        var input = doc.createElement('input');
        input.type = 'radio';
        input.name = 'step-' + no;
        input.value = String(i);
        lab.appendChild(input);
        lab.appendChild(doc.createTextNode(opt.text));
        fs.appendChild(lab);
      });
      var ok = el('button', 'btn primary', '确认选择');
      ok.type = 'button';
      ok.setAttribute('data-confirm', '');
      ok.addEventListener('click', function () { confirmChoice(node, no); });
      var need = el('p', 'meta');
      need.setAttribute('data-need-pick', '');
      need.setAttribute('role', 'status');
      fs.appendChild(ok);
      fs.appendChild(need);
      mount.appendChild(fs);
      lg.setAttribute('tabindex', '-1');
      lg.focus();
    }

    function start() {
      mount.textContent = '';
      history = []; errors = []; weak = [];
      render(graph.start);
    }
    start();
  }

  /* 6. 迁移练习：每题给出即时反馈；完整解析仍以静态方式保留在页面上 */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-exercise]'), function (ex) {
    var check = ex.querySelector('[data-check]');
    var out = ex.querySelector('[data-feedback]');
    if (!check || !out) return;
    check.addEventListener('click', function () {
      var picked = ex.querySelector('input:checked');
      if (!picked) { out.textContent = '请先选择一项。'; out.className = 'feedback'; return; }
      var verdict = picked.getAttribute('data-verdict');
      out.className = 'feedback ' + (verdict === 'good' ? 'good' : 'bad');
      out.textContent = picked.getAttribute('data-why');
      out.setAttribute('role', 'status');
      out.setAttribute('tabindex', '-1');
      out.focus();
    });
  });

  /* 7. 准备工具：输入只保存在本机，可随时导出或清除。一页上可以有多个工具。 */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-local-plan]'), function (plan) {
    var KEY = 'yb_plan_' + plan.getAttribute('data-local-plan');
    var fields = plan.querySelectorAll('input, textarea');
    var status = plan.querySelector('[data-save-status]');
    var out = plan.querySelector('[data-export-out]');
    // 勾选框保存的是“是否勾上”，不是它的 value
    function fieldValue(f) { return f.type === 'checkbox' ? (f.checked ? '1' : '') : f.value; }
    function setFieldValue(f, v) { if (f.type === 'checkbox') { f.checked = !!v; } else { f.value = v; } }
    function savePlan() {
      var data = {};
      Array.prototype.forEach.call(fields, function (f) { if (f.name) data[f.name] = fieldValue(f); });
      store.set(KEY, JSON.stringify(data));
      if (status) status.textContent = '已保存在这台设备的浏览器中（未上传）。';
    }
    function loadPlan() {
      try {
        var data = JSON.parse(store.get(KEY) || '{}');
        Array.prototype.forEach.call(fields, function (f) { if (f.name && data[f.name]) setFieldValue(f, data[f.name]); });
      } catch (e) { /* 损坏的本地数据直接忽略 */ }
    }
    loadPlan();
    plan.addEventListener('input', savePlan);
    plan.addEventListener('change', savePlan);

    function planText() {
      var lines = [plan.getAttribute('data-title') || '准备清单', '导出时间：' + new Date().toLocaleString('zh-CN'), ''];
      Array.prototype.forEach.call(fields, function (f) {
        if (f.name && fieldValue(f)) lines.push((f.getAttribute('data-label') || f.name) + '：' + (f.type === 'checkbox' ? (plan.getAttribute('data-done-label') || '已备') : f.value));
      });
      if (plan.getAttribute('data-reminder')) lines.push('', plan.getAttribute('data-reminder'));
      return lines.join('\n');
    }

    var exportBtn = plan.querySelector('[data-export]');
    if (exportBtn && out) {
      exportBtn.addEventListener('click', function () {
        out.value = planText();
        out.hidden = false;
        out.focus();
        out.select();
      });
    }
    var printBtn = plan.querySelector('[data-print]');
    if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
    var clearBtn = plan.querySelector('[data-clear]');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (!window.confirm('清除这台设备上保存的这一份内容？此操作不能撤销。')) return;
        store.del(KEY);
        Array.prototype.forEach.call(fields, function (f) { setFieldValue(f, ''); });
        if (out) { out.value = ''; out.hidden = true; }
        if (status) status.textContent = '已清除。';
      });
    }
    var sampleBtn = plan.querySelector('[data-sample]');
    if (sampleBtn) {
      sampleBtn.addEventListener('click', function () {
        try {
          var data = JSON.parse(sampleBtn.getAttribute('data-sample'));
          Array.prototype.forEach.call(fields, function (f) { if (f.name && data[f.name] !== undefined) setFieldValue(f, data[f.name]); });
          savePlan();
        } catch (e) { /* 示例数据损坏时忽略 */ }
      });
    }
  });

  /* 8. 原型里的演示表单：不发送任何内容，只在页面上显示提示 */
  Array.prototype.forEach.call(doc.querySelectorAll('form[data-demo-form]'), function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var s = f.querySelector('[data-form-status]');
      if (s) s.textContent = '原型演示：这条反馈没有发送，内容仍只在这台设备上。真实站点上，它会进入核实流程。';
    });
  });


  /* 10. 站内搜索：只在当前页面内的静态索引里过滤，不发请求 */
  var searchForm = doc.querySelector('[data-search-form]');
  if (searchForm) {
    var list = doc.querySelector('[data-search-list]');
    var input = searchForm.querySelector('input[name="q"]');
    var countOut = doc.querySelector('[data-search-count]');
    var emptyOut = doc.querySelector('[data-search-empty]');
    var items = Array.prototype.slice.call(list.querySelectorAll('.search-item'));
    var groups = Array.prototype.slice.call(list.querySelectorAll('.search-group'));
    var filter = function () {
      var q = (input.value || '').toLowerCase().trim();
      var terms = q ? q.split(/\s+/) : [];
      var shown = 0;
      items.forEach(function (a) {
        var hay = (a.textContent + ' ' + (a.getAttribute('data-keywords') || '')).toLowerCase();
        var ok = terms.every(function (t) { return hay.indexOf(t) !== -1; });
        a.hidden = !ok;
        if (ok) shown++;
      });
      groups.forEach(function (g) {
        var any = Array.prototype.some.call(g.querySelectorAll('.search-item'), function (a) { return !a.hidden; });
        g.hidden = !any;
      });
      if (emptyOut) emptyOut.hidden = shown !== 0;
      if (countOut) countOut.textContent = q ? (shown ? '找到 ' + shown + ' 条' : '没有找到') : '';
    };
    input.addEventListener('input', filter);
    searchForm.addEventListener('submit', function (e) { e.preventDefault(); filter(); });
    try {
      var q0 = new URLSearchParams(location.search).get('q');
      if (q0) input.value = q0;
    } catch (e) { /* 旧浏览器忽略 */ }
    filter();
  }

  /* 11. 视频封面：点击封面再播放，避免原生大播放按钮压住标题文字。
     封面本身是链接，没有脚本时可以直接打开视频文件。 */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-video]'), function (shell) {
    var video = shell.querySelector('video');
    var cover = shell.querySelector('[data-video-cover]');
    if (!video || !cover) return;
    cover.addEventListener('click', function (e) {
      e.preventDefault();
      cover.hidden = true;
      var playing = video.play();
      if (playing && playing.catch) playing.catch(function () { cover.hidden = false; });
    });
    video.addEventListener('ended', function () { cover.hidden = false; });
  });

  /* 12. 清单完成度：勾了几项，显示几项，不评价“够不够” */
  Array.prototype.forEach.call(doc.querySelectorAll('form[data-local-plan]'), function (form) {
    var out = form.querySelector('[data-progress]');
    if (!out) return;
    var boxes = form.querySelectorAll('input[type="checkbox"]');
    var update = function () {
      var done = Array.prototype.filter.call(boxes, function (b) { return b.checked; }).length;
      out.textContent = '已备 ' + done + ' / ' + boxes.length + ' 项（只保存在本机）';
    };
    Array.prototype.forEach.call(boxes, function (b) { b.addEventListener('change', update); });
    update();
  });


  /* 13. 进入视口的轻微动效：只在支持且用户未要求减少动态时启用 */
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var revealables = doc.querySelectorAll('.home-section, .page-summary, figure.figure');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    Array.prototype.forEach.call(revealables, function (el) {
      el.classList.add('reveal');
      io.observe(el);
    });
  }

  /* 9. 离线：仅在以 http(s) 打开时注册缓存；以本地文件方式打开时由浏览器直接保存页面 */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* 离线缓存不可用时，页面仍可正常阅读 */ });
  }
})();
