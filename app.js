// GYMIOLGY Character Tab Design Canvas — Interactive Renderer

(function () {
  const state = {
    view: 'phone',         // 'phone' | 'wide' | 'matrix'
    screen: 'character',   // 'character' | 'wardrobe' | 'buy' | 'marks' | 'tiers' | 'achievements' | 'challenge' | 'share' | 'proposal'
    lang: 'en',            // 'en' | 'ar'
    preset: 'mid',         // 'mid' | 'new' | 'female' | 'skeleton' | 'offline'
    wardrobeTab: 'yours',  // 'yours' | 'shops'
    selectedOutfit: null,
    buyTargetId: 'night-runner',
    buyStep: 'confirm',    // 'confirm' | 'done'
    achFilter: 'all',      // 'all' | 'earned' | 'locked'
    challengeDone: false,
    shareFormat: 'story',  // 'story' | 'square'
    shareShow: { streak: true, outfit: true, stage: true },
    reducedMotion: false,
    drawerOpen: false,
    hideBar: false,
    // Interactive live overrides per preset
    wornByPreset: { mid: 'street', new: 'base', female: 'street' },
    ownedByPreset: {
      mid: [...window.GYM_STATES.mid.ownedOutfits],
      new: [...window.GYM_STATES.new.ownedOutfits],
      female: [...window.GYM_STATES.female.ownedOutfits]
    },
    marksByPreset: { mid: 22, new: 0, female: 45 }
  };

  function getPlayer() {
    const key = (state.preset === 'skeleton' || state.preset === 'offline') ? 'mid' : state.preset;
    const base = window.GYM_STATES[key];
    return {
      ...base,
      wornOutfit: state.wornByPreset[key],
      ownedOutfits: state.ownedByPreset[key],
      marksSpend: state.marksByPreset[key]
    };
  }

  function isAr() { return state.lang === 'ar'; }
  function c(k, vars) {
    let s = (window.GYM_COPY[state.lang] && window.GYM_COPY[state.lang][k]) || window.GYM_COPY.en[k] || k;
    if (vars) {
      for (const [vk, vv] of Object.entries(vars)) {
        s = s.replaceAll(`{${vk}}`, String(vv));
      }
    }
    return s;
  }
  function bdi(text) {
    return `<bdi dir="ltr">${text}</bdi>`;
  }

  function icon(name, size = 20, bold = false) {
    const def = window.GYM_ICONS[name];
    if (!def) return '';
    const inner = (bold && def.bold) ? def.bold : def.linear;
    const flipStyle = (def.flip && isAr()) ? ' style="transform:scaleX(-1)"' : '';
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"${flipStyle}>${inner}</svg>`;
  }

  function rankColour(tier) {
    const map = { iron: '#8E8E93', bronze: '#C8773A', silver: '#D9DEE3', gold: '#FFD23F', legend: '#FF7A1A' };
    return map[tier] || '#8E8E93';
  }

  function rankBadgeSvg(tier, numeral, size = 18) {
    const col = rankColour(tier);
    return `<span style="position:relative;display:inline-grid;place-items:center;width:${size}px;height:${Math.round(size * 1.1)}px;color:${col};flex:none" aria-hidden="true">
      <svg viewBox="0 0 60 66" width="100%" height="100%"><path d="M30 2l26 15v32L30 64 4 49V17z" fill="#1B1B1F" stroke="currentColor" stroke-width="2.5"/></svg>
      <b class="rd-num" style="position:absolute;font-size:${Math.max(8, Math.round(size * 0.34))}px;line-height:1">${numeral}</b>
    </span>`;
  }

  function currentMarkTier(lifetime) {
    let cur = null;
    for (const t of window.GYM_TIERS) if (lifetime >= t.marks) cur = t;
    return cur;
  }

  function nextMarkTier(lifetime) {
    return window.GYM_TIERS.find(t => lifetime < t.marks) || null;
  }

  function charWebp(sex, build, outfitId) {
    if (outfitId === 'street') return `./assets/characters/${sex}-${build}.webp`;
    if (outfitId === 'tvman' && sex === 'm' && ['average', 'fit', 'athletic', 'muscular'].includes(build)) {
      return `./assets/characters/tvman-m-${build}.webp`;
    }
    return `./assets/characters/base-${sex}-${build}.webp`;
  }

  function outfitName(outfit) {
    return isAr() ? outfit.nameAr : outfit.nameEn;
  }
  function outfitDesc(outfit) {
    return isAr() ? outfit.descAr : outfit.descEn;
  }

  function isTvmanCompatible(player, outfit) {
    if (outfit.id !== 'tvman') return true;
    return player.sex === 'm' && ['average', 'fit', 'athletic', 'muscular'].includes(player.bodyBuild);
  }

  function outfitThumb(outfit, player) {
    if (outfit.artKind === 'base') {
      return `<img src="./assets/characters/base-${player.sex}-${player.bodyBuild}.webp" alt="">`;
    }
    if (outfit.artKind === 'street') {
      return `<img src="./assets/characters/${player.sex}-${player.bodyBuild}.webp" alt="">`;
    }
    if (outfit.artKind === 'tvman') {
      const src = (player.sex === 'm' && ['average', 'fit', 'athletic', 'muscular'].includes(player.bodyBuild))
        ? `./assets/characters/tvman-m-${player.bodyBuild}.webp`
        : `./assets/characters/tvman-m-athletic.webp`;
      return `<img src="${src}" alt=""${!isTvmanCompatible(player, outfit) ? ' style="opacity:.4;filter:grayscale(1)"' : ''}>`;
    }
    return `<div class="wd-sil-glyph">
      ${icon('shirt', 28)}
      <span class="rd-hud" style="font-size:10px;letter-spacing:.12em">${outfit.glyph}</span>
    </div>`;
  }

  function renderTopBar(player) {
    const avatarSrc = charWebp(player.sex, player.bodyBuild, player.wornOutfit);
    return `<header class="g-top">
      <div class="g-top-in">
        <button type="button" class="rd-ic" data-action="drawer-open" aria-label="Menu">${icon('menu', 20)}</button>
        <a href="#char" class="g-logo-m" data-action="go" data-screen="character" aria-label="GYMIOLGY">
          <img src="./assets/brand/logo-128.webp" alt="GYMIOLGY">
        </a>
        <div class="g-top-end">
          <button type="button" class="rdc-bell is-new" data-action="go" data-screen="achievements" aria-label="Activity">
            ${icon('bell', 20)}
            <span class="rdc-bell-n" dir="ltr">2</span>
          </button>
          <button type="button" class="g-player" data-action="go" data-screen="character">
            <span class="g-ava" data-tier="${player.rankTier}"><img src="${avatarSrc}" alt=""></span>
            <span class="g-lv">LV ${player.level}</span>
          </button>
        </div>
      </div>
    </header>`;
  }

  function renderTabBar(activeScreen) {
    const isCharActive = ['character', 'wardrobe', 'buy', 'marks', 'tiers', 'achievements', 'challenge', 'share'].includes(activeScreen);
    const tabs = [
      { id: 'home', label: c('navHome'), icon: 'home-2', active: false },
      { id: 'food', label: c('navFood'), icon: 'fork-knife', active: false },
      { id: 'train', label: c('navTrain'), icon: 'dumbbell', main: true, active: false },
      { id: 'character', label: c('navChar'), icon: 'user-hand-up', active: isCharActive },
      { id: 'profile', label: c('navProfile'), icon: 'user-rounded', active: false }
    ];
    return `<nav class="g-tabbar" aria-label="Tab bar">
      <span class="g-tab-lamp" style="--i:${isCharActive ? 3 : 0}" aria-hidden="true"></span>
      ${tabs.map(tab => `
        <button type="button" class="g-tab${tab.main ? ' g-tab-main' : ''}${tab.active ? ' is-on' : ''}" data-action="go" data-screen="${tab.id === 'character' ? 'character' : 'proposal'}">
          ${tab.main
            ? `<span class="g-tab-core">${icon(tab.icon, 22)}</span>`
            : icon(tab.icon, 22, tab.active)}
          <span>${tab.label}</span>
        </button>
      `).join('')}
    </nav>`;
  }

  function renderSideRail(player, activeScreen) {
    const avatarSrc = charWebp(player.sex, player.bodyBuild, player.wornOutfit);
    const frac = player.xpInto / player.xpNeed;
    const filled = Math.floor(frac * 10);
    const rankLabel = (isAr() && player.rankNameAr) ? player.rankNameAr : player.rankName;
    const navItems = [
      { id: 'home', label: c('navHome'), icon: 'home-2', screen: 'proposal' },
      { id: 'train', label: c('navTrain'), icon: 'dumbbell', screen: 'proposal', tag: `${player.weekDone} / ${player.weekPlan}` },
      { id: 'food', label: c('navFood'), icon: 'fork-knife', screen: 'proposal' },
      { id: 'character', label: c('navChar'), icon: 'user-hand-up', screen: 'character', on: true },
      { id: 'profile', label: c('navProfile'), icon: 'user-rounded', screen: 'proposal' },
      { id: 'activity', label: c('navActivity'), icon: 'bell', screen: 'achievements' },
      { id: 'players', label: c('navPlayers'), icon: 'users', screen: 'proposal' }
    ];
    return `<aside class="rdc-side">
      <div class="rdc-top">
        <a href="#char" class="rdc-logo" data-action="go" data-screen="character">
          <img src="./assets/brand/logo-128.webp" alt="">
          <span class="rd-display">GYMIOLGY</span>
        </a>
      </div>
      <div class="rdc-lang" role="radiogroup">
        <button type="button" role="radio" aria-checked="${state.lang === 'en'}" data-action="lang" data-lang="en">English</button>
        <button type="button" role="radio" aria-checked="${state.lang === 'ar'}" data-action="lang" data-lang="ar">العربية</button>
      </div>
      <div class="rdc-me">
        <div class="rdc-me-row">
          <span class="rdc-ava" data-tier="${player.rankTier}"><img src="${avatarSrc}" alt=""></span>
          <span class="rdc-me-t">
            <b>${isAr() ? player.nameAr : player.nameEn}</b>
            <span class="rdc-me-sub">
              <span class="rd-hud rdc-me-lv">${bdi(`LV ${player.level}`)}</span>
              <span class="rd-hud rdc-me-rk">${bdi(rankLabel)}</span>
            </span>
          </span>
        </div>
        <div class="rdc-xp">
          ${Array.from({ length: 10 }, (_, i) => `<i class="${i < filled ? 'is-on' : i === filled && frac > 0 ? 'is-part' : ''}"></i>`).join('')}
        </div>
        <span class="rdc-xpt">${bdi(`${player.xpInto} / ${player.xpNeed} XP`)}</span>
      </div>
      <nav class="rdc-nav">
        ${navItems.map(item => `
          <button type="button" class="rdc-i${item.on ? ' is-on' : ''}" data-action="go" data-screen="${item.screen}">
            ${icon(item.icon, 20, item.on)}
            <span class="rdc-i-t">${item.label}</span>
            ${item.tag ? `<span class="rd-hud rdc-tag">${bdi(item.tag)}</span>` : ''}
          </button>
        `).join('')}
      </nav>
      <button type="button" class="rd-btn rd-btn-g rdc-start" data-action="go" data-screen="challenge">
        ${icon('play', 16)}
        ${c('wkcLogBtn')}
      </button>
      <div class="rdc-end">
        <button type="button" class="rdc-i" data-action="go" data-screen="proposal">
          ${icon('settings', 20)}
          <span class="rdc-i-t">${c('navSettings')}</span>
        </button>
      </div>
    </aside>`;
  }

  function renderSubhead(title, kicker, rightHtml = '') {
    return `<div class="ch-subhead">
      <button type="button" class="rd-back" data-action="go" data-screen="character" aria-label="Back">
        ${icon('back', 20)}
      </button>
      <div class="ch-subhead-t">
        <span class="rd-hud" style="color:var(--rd-or)">${kicker}</span>
        <h1 class="rd-display">${title}</h1>
      </div>
      ${rightHtml}
    </div>`;
  }

  function renderSkeletonScreen(screenName) {
    if (screenName === 'character') {
      return `<div class="ch-page">
        <div class="ch-grid">
          <div class="ch-col">
            <div class="ch-hero">
              <span class="rd-skel sk-title"></span>
              <span class="rd-skel sk-line s"></span>
              <span class="rd-skel sk-stage"></span>
              <span class="rd-skel sk-btn"></span>
            </div>
          </div>
          <div class="ch-col">
            <div class="rd-card"><span class="rd-skel sk-title"></span><span class="rd-skel sk-line" style="margin-top:12px"></span><span class="rd-skel sk-line s" style="margin-top:8px"></span></div>
            <div class="rd-card"><span class="rd-skel sk-box"></span></div>
            <div class="rd-card"><span class="rd-skel sk-box"></span></div>
          </div>
        </div>
      </div>`;
    }
    return `<div class="ch-page">
      <span class="rd-skel sk-title"></span>
      <div class="rd-card"><span class="rd-skel sk-box"></span></div>
      <div class="rd-card"><span class="rd-skel sk-box"></span></div>
      <div class="rd-card"><span class="rd-skel sk-box"></span></div>
    </div>`;
  }

  /* ---------- SCREEN 1: CHARACTER (MAIN) ---------- */
  function renderCharacter(player) {
    const worn = window.GYM_OUTFITS.find(o => o.id === player.wornOutfit) || window.GYM_OUTFITS[0];
    const heroImg = charWebp(player.sex, player.bodyBuild, player.wornOutfit);
    const rankLabel = (isAr() && player.rankNameAr) ? player.rankNameAr : player.rankName;
    const rankNum = player.rankName.includes('III') ? 'III' : player.rankName.includes('II') ? 'II' : '–';
    const frac = player.xpInto / player.xpNeed;
    const filled = Math.floor(frac * 10);
    const xpLeft = player.xpNeed - player.xpInto;
    const curTier = currentMarkTier(player.marksLifetime);
    const nxtTier = nextMarkTier(player.marksLifetime);
    const steps = player.startPath;
    const curIdx = steps.findIndex(s => s.key === player.bodyBuild);
    const nextStep = curIdx >= 0 && curIdx < steps.length - 1 ? steps[curIdx + 1] : null;
    const achEarned = player.key === 'new' ? 0 : window.GYM_ACHIEVEMENTS.filter(a => a.earned).length;
    const chDone = state.challengeDone ? player.weekPlan : player.weekDone;
    const chTotalMarks = chDone + (chDone >= player.weekPlan ? 3 : 0);

    return `<div class="ch-page">
      <div class="ch-grid">
        <!-- LEFT / HERO -->
        <div class="ch-col">
          <section class="ch-hero">
            <div class="ch-hero-top">
              <div class="ch-hero-who">
                <span class="rd-hud" style="color:var(--rd-or)">${c('charKicker')}</span>
                <h1 class="ch-hero-name">${isAr() ? player.nameAr : player.nameEn}</h1>
                <span class="ch-hero-user">${bdi('@' + player.username)}</span>
                <div class="ch-hero-badges">
                  <span class="ch-lv-chip">${bdi('LV ' + player.level)}</span>
                  <span class="ch-rk-chip">
                    ${rankBadgeSvg(player.rankTier, rankNum, 16)}
                    <span>${bdi(rankLabel)}</span>
                  </span>
                  <span class="ch-streak-chip">
                    ${icon('fire', 14)}
                    <span>${c('streakDays', { n: bdi(player.streak) })}</span>
                  </span>
                </div>
              </div>
              <button type="button" class="rd-ic" data-action="go" data-screen="share" aria-label="${c('shareChar')}" title="${c('shareChar')}">
                ${icon('share', 18)}
              </button>
            </div>

            <div class="ch-stage">
              <span class="ch-glow" aria-hidden="true"></span>
              <span class="ch-ring ch-ring-1" aria-hidden="true"></span>
              <span class="ch-ring ch-ring-2" aria-hidden="true"></span>
              <img src="${heroImg}" alt="${isAr() ? player.nameAr : player.nameEn}">
            </div>

            <div class="ch-wearing">
              <span>${c('wearing')}: <b>${outfitName(worn)}</b></span>
              <span class="rd-hud">${c('ownedCount', { n: bdi(player.ownedOutfits.length) })}</span>
            </div>

            <!-- ONLY ORANGE BUTTON ON SCREEN -->
            <button type="button" class="rd-btn rd-btn-p rd-btn-block" data-action="go" data-screen="wardrobe">
              ${icon('shirt', 18)}
              <span>${c('changeOutfit')}</span>
            </button>
          </section>
        </div>

        <!-- RIGHT / PROGRESSION STACK -->
        <div class="ch-col">
          <!-- 2. LEVEL & XP -->
          <section class="rd-card">
            <div class="ch-card-head">
              <h2 class="rd-hud">${c('lvWord')} & XP</h2>
              <span class="ch-xp-nums">${bdi(`${player.xpInto} <span>/ ${player.xpNeed} XP</span>`)}</span>
            </div>
            <div class="ch-lv-row">
              <b class="rd-display ch-lv-big">${c('lvWord')} ${bdi(player.level)}</b>
            </div>
            <div class="ch-xp-bar" role="progressbar" aria-valuenow="${Math.round(frac * 100)}" aria-valuemin="0" aria-valuemax="100">
              ${Array.from({ length: 10 }, (_, i) => `<i class="${i < filled ? 'is-on' : i === filled && frac > 0 ? 'is-part' : ''}"></i>`).join('')}
            </div>
            <p class="ch-xp-left">${c('xpToNext', { n: bdi(xpLeft), lv: bdi(player.level + 1) })}</p>
            <div class="ch-xp-earn">
              <div class="ch-xp-pill"><b>${bdi('+50 XP')}</b><span>${c('xpDay')}</span></div>
              <div class="ch-xp-pill"><b>${bdi('+200 XP')}</b><span>${c('xpPr')}</span></div>
              <div class="ch-xp-pill"><b>${bdi('+40 XP')}</b><span>${c('xpFood')}</span></div>
            </div>
          </section>

          <!-- 3. BODY EVOLUTION -->
          <section class="rd-card">
            <div class="ch-card-head">
              <h2 class="rd-hud">${c('evoTitle')}</h2>
              <span class="rd-hud" style="color:var(--rd-or)">${bdi(`LV ${player.level} / 15`)}</span>
            </div>
            <p class="ch-evo-note">${c('evoRule')}</p>
            <div class="ch-evo-steps" style="--steps:${steps.length}">
              ${steps.map((st, idx) => {
                const cls = idx < curIdx ? 'is-done' : idx === curIdx ? 'is-now' : 'is-locked';
                const tag = idx < curIdx ? c('evoDone') : idx === curIdx ? c('evoNow') : `LV ${st.lv}`;
                return `<div class="ch-step ${cls}">
                  <div class="ch-step-top"><span>${bdi(tag)}</span></div>
                  <div class="ch-step-name">${isAr() ? st.labelAr : st.labelEn}</div>
                </div>`;
              }).join('')}
            </div>
            ${nextStep ? `<div class="ch-evo-next">
              <div class="ch-evo-sil">
                <img src="./assets/characters/base-${player.sex}-${nextStep.key}.webp" alt="">
                <span class="ch-evo-sil-lock">${icon('lock', 16)}</span>
              </div>
              <div class="ch-evo-next-t">
                <b>${c('evoNext', { name: isAr() ? nextStep.labelAr : nextStep.labelEn, lv: bdi(nextStep.lv) })}</b>
                <span>${isAr() ? 'شكل الجسم الجاي بيتفتح تلقائياً بالليفل' : 'Unlocks automatically as your XP climbs'}</span>
              </div>
            </div>` : ''}
          </section>

          <!-- HUB CARDS: WEEKLY CHALLENGE, MARKS, TIER REWARDS, ACHIEVEMENTS -->
          <div class="ch-hub-grid">
            <button type="button" class="ch-hub-card" data-action="go" data-screen="challenge">
              <div class="ch-hub-top">
                <span class="ch-hub-title">
                  <span class="ch-hub-ic">${icon('target', 18)}</span>
                  <span class="rd-hud">${c('wkcTitle')}</span>
                </span>
                ${icon('chevron', 16)}
              </div>
              <b class="rd-num ch-hub-val">${bdi(`${chDone} / ${player.weekPlan}`)}</b>
              <div class="ch-bar${chDone >= player.weekPlan ? ' is-green' : ''}"><i style="width:${Math.min(100, (chDone / player.weekPlan) * 100)}%"></i></div>
              <span class="ch-hub-sub">${chDone >= player.weekPlan ? c('wkcDoneBadge') : `${bdi(`+${chTotalMarks} / +${player.weekPlan + 3}`)} ${isAr() ? 'ماركس' : 'Marks'}`}</span>
            </button>

            <button type="button" class="ch-hub-card" data-action="go" data-screen="marks">
              <div class="ch-hub-top">
                <span class="ch-hub-title">
                  <span class="ch-hub-ic"><span class="ch-marks-dot"></span></span>
                  <span class="rd-hud">${c('marksTitle')}</span>
                </span>
                ${icon('chevron', 16)}
              </div>
              <b class="rd-num ch-hub-val" style="color:var(--rd-or)">${bdi(player.marksSpend)}</b>
              <div class="ch-bar"><i style="width:${nxtTier ? Math.min(100, (player.marksLifetime / nxtTier.marks) * 100) : 100}%"></i></div>
              <span class="ch-hub-sub">${curTier ? `${bdi(curTier.nameEn)} · ${bdi(`${player.marksLifetime} / ${nxtTier ? nxtTier.marks : 700}`)}` : c('noTierYet', { have: bdi(player.marksLifetime) })}</span>
            </button>

            <button type="button" class="ch-hub-card" data-action="go" data-screen="tiers">
              <div class="ch-hub-top">
                <span class="ch-hub-title">
                  <span class="ch-hub-ic">${icon('star', 18)}</span>
                  <span class="rd-hud">${c('tiersTitle')}</span>
                </span>
                ${icon('chevron', 16)}
              </div>
              <b class="rd-display ch-hub-val" style="font-size:24px">${curTier ? bdi(curTier.nameEn) : (isAr() ? 'لسه' : 'INITIATE NEXT')}</b>
              <span class="ch-hub-sub">${nxtTier ? `${isAr() ? 'الجاي' : 'Next'}: ${bdi(nxtTier.nameEn)} (${bdi(nxtTier.marks)})` : 'Mythic'}</span>
            </button>

            <button type="button" class="ch-hub-card" data-action="go" data-screen="achievements">
              <div class="ch-hub-top">
                <span class="ch-hub-title">
                  <span class="ch-hub-ic">${icon('cup-star', 18)}</span>
                  <span class="rd-hud">${c('achTitle')}</span>
                </span>
                ${icon('chevron', 16)}
              </div>
              <b class="rd-num ch-hub-val">${bdi(`${achEarned} / 12`)}</b>
              <span class="ch-hub-sub">${c('achLinkSub')}</span>
            </button>
          </div>

          <button type="button" class="rd-btn rd-btn-g rd-btn-block" data-action="go" data-screen="share">
            ${icon('share', 18)}
            <span>${c('shareChar')}</span>
          </button>
        </div>
      </div>
    </div>`;
  }

  /* ---------- SCREEN 2: WARDROBE ---------- */
  function renderWardrobe(player) {
    const isOffline = state.preset === 'offline';
    const defaultShopPick = window.GYM_OUTFITS.find(o => o.unlockType === 'shop' && !player.ownedOutfits.includes(o.id))?.id || player.wornOutfit;
    const previewId = state.selectedOutfit || (state.wardrobeTab === 'shops' ? defaultShopPick : player.wornOutfit);
    const previewOutfit = window.GYM_OUTFITS.find(o => o.id === previewId) || window.GYM_OUTFITS[0];
    const isOwned = player.ownedOutfits.includes(previewOutfit.id);
    const isWorn = previewOutfit.id === player.wornOutfit;
    const previewImg = charWebp(player.sex, player.bodyBuild, previewOutfit.artKind === 'concept' ? 'street' : previewOutfit.id);
    const curTier = currentMarkTier(player.marksLifetime);
    const tierOrder = ['initiate', 'adept', 'veteran', 'elite', 'master', 'mythic'];
    const curTierIdx = curTier ? tierOrder.indexOf(curTier.id) : -1;

    let ctaHtml = '';
    if (state.screen === 'buy') {
      ctaHtml = `<button type="button" class="rd-btn rd-btn-g rd-btn-block" disabled>${c('previewing')}: ${outfitName(previewOutfit)}</button>`;
    } else if (isOwned && !isWorn) {
      ctaHtml = `<button type="button" class="rd-btn rd-btn-p rd-btn-block" data-action="equip" data-outfit="${previewOutfit.id}">${c('wearNow')}</button>`;
    } else if (isOwned && isWorn) {
      ctaHtml = `<button type="button" class="rd-btn rd-btn-g rd-btn-block" disabled>${c('wearingNow')}</button>`;
    } else if (previewOutfit.unlockType === 'shop') {
      const reqIdx = tierOrder.indexOf(previewOutfit.tier);
      const hasTier = curTierIdx >= reqIdx;
      const canAfford = player.marksSpend >= previewOutfit.price;
      if (isOffline) {
        ctaHtml = `<button type="button" class="rd-btn rd-btn-g rd-btn-block" disabled>${c('buyOffline')}</button>`;
      } else if (!hasTier) {
        const tierObj = window.GYM_TIERS[reqIdx];
        ctaHtml = `<button type="button" class="rd-btn rd-btn-g rd-btn-block" disabled>${c('buyNeedTier', { tier: tierObj.nameEn, m: bdi(tierObj.marks) })}</button>`;
      } else if (!canAfford) {
        ctaHtml = `<button type="button" class="rd-btn rd-btn-g rd-btn-block" disabled>${c('buyNeedMarks', { n: bdi(previewOutfit.price - player.marksSpend) })}</button>`;
      } else {
        ctaHtml = `<button type="button" class="rd-btn rd-btn-p rd-btn-block" data-action="open-buy" data-outfit="${previewOutfit.id}">${c('buyBtn', { m: bdi(previewOutfit.price) })}</button>`;
      }
    } else {
      ctaHtml = `<button type="button" class="rd-btn rd-btn-g rd-btn-block" disabled>${outfitDesc(previewOutfit)}</button>`;
    }

    const ownedItems = window.GYM_OUTFITS.filter(o => player.ownedOutfits.includes(o.id));
    const lockedItems = window.GYM_OUTFITS.filter(o => !player.ownedOutfits.includes(o.id));
    const shopGroups = ['initiate', 'adept', 'veteran'].map(tid => ({
      tier: window.GYM_TIERS.find(t => t.id === tid),
      items: window.GYM_OUTFITS.filter(o => o.unlockType === 'shop' && o.tier === tid)
    }));

    return `<div class="ch-page">
      ${renderSubhead(c('wardrobe'), c('charTitle'), `
        <button type="button" class="ch-marks-pill" data-action="go" data-screen="marks">
          <span class="ch-marks-dot"></span>
          <b class="rd-num">${bdi(player.marksSpend)}</b>
          <span>${c('marksTitle')}</span>
        </button>
      `)}

      <div class="wd-layout">
        <!-- PREVIEW STAGE -->
        <section class="wd-preview">
          <div class="ch-stage">
            <span class="ch-glow" aria-hidden="true"></span>
            <span class="ch-ring ch-ring-1" aria-hidden="true"></span>
            <span class="ch-ring ch-ring-2" aria-hidden="true"></span>
            <img src="${previewImg}" alt="${outfitName(previewOutfit)}"${!isTvmanCompatible(player, previewOutfit) ? ' style="opacity:.4;filter:grayscale(1)"' : ''}>
          </div>
          <div class="ch-wearing">
            <span>${c('previewing')}: <b>${outfitName(previewOutfit)}</b></span>
            ${previewOutfit.artKind === 'concept' ? `<span class="rd-hud">${isAr() ? 'قريباً' : 'CONCEPT'}</span>` : ''}
          </div>
          ${previewOutfit.id === 'tvman' && !isTvmanCompatible(player, previewOutfit)
            ? `<p style="margin:0;font-size:12.5px;color:var(--rd-amber)">${c('tvmanIncompatible')}</p>`
            : ''}
          ${ctaHtml}
        </section>

        <!-- TABS + GRIDS -->
        <div class="ch-col">
          <div class="rd-tabs" role="tablist">
            <button type="button" class="rd-tab" role="tab" aria-selected="${state.wardrobeTab === 'yours'}" data-action="wtab" data-tab="yours">${c('yours')}</button>
            <button type="button" class="rd-tab" role="tab" aria-selected="${state.wardrobeTab === 'shops'}" data-action="wtab" data-tab="shops">${c('shops')}</button>
          </div>

          ${state.wardrobeTab === 'yours' ? `
            <div class="wd-grid">
              ${ownedItems.map(o => {
                const worn = o.id === player.wornOutfit;
                const sel = o.id === previewOutfit.id;
                return `<button type="button" class="wd-item${worn ? ' is-worn' : ''}${sel ? ' is-selected' : ''}" data-action="select-outfit" data-outfit="${o.id}">
                  <div class="wd-thumb">
                    ${outfitThumb(o, player)}
                    ${worn ? `<span class="wd-tag is-worn">${isAr() ? 'لابسه' : 'WORN'}</span>` : ''}
                  </div>
                  <span class="wd-name">${outfitName(o)}</span>
                  <span class="wd-sub">${worn ? c('wearingNow') : (isAr() ? 'دوس عشان تلبسه' : 'Tap to wear')}</span>
                </button>`;
              }).join('')}
            </div>
            <div class="wd-tier-group">
              <div class="wd-tier-head">
                <span class="rd-hud">${c('lockedTitle')}</span>
                <span class="rd-hud">${bdi(lockedItems.length)}</span>
              </div>
              <div class="wd-grid">
                ${lockedItems.map(o => {
                  const sel = o.id === previewOutfit.id;
                  const isExcl = o.unlockType === 'exclusive';
                  return `<button type="button" class="wd-item is-locked${sel ? ' is-selected' : ''}" data-action="select-outfit" data-outfit="${o.id}">
                    <div class="wd-thumb is-sil">
                      ${outfitThumb(o, player)}
                      <span class="wd-tag${isExcl ? ' is-excl' : ''}">${icon('lock', 11)} ${isExcl ? (isAr() ? 'حصري' : 'EXCL') : (o.unlockType === 'shop' ? bdi(o.price + ' M') : 'TIER')}</span>
                    </div>
                    <span class="wd-name">${outfitName(o)}</span>
                    <span class="wd-sub">${outfitDesc(o)}</span>
                  </button>`;
                }).join('')}
              </div>
            </div>
          ` : `
            ${shopGroups.map(grp => {
              const reqIdx = tierOrder.indexOf(grp.tier.id);
              const unlocked = curTierIdx >= reqIdx;
              return `<div class="wd-tier-group">
                <div class="wd-tier-head">
                  <span class="rd-hud" style="color:${unlocked ? 'var(--rd-or)' : 'var(--rd-dim)'}">${bdi(grp.tier.nameEn)} (${bdi(grp.tier.marks)}+ ${isAr() ? 'مارك' : 'Marks'})</span>
                  <span class="rd-hud">${unlocked ? (isAr() ? 'مفتوح' : 'UNLOCKED') : (isAr() ? 'مقفول' : 'LOCKED')}</span>
                </div>
                <div class="wd-grid">
                  ${grp.items.map(o => {
                    const owned = player.ownedOutfits.includes(o.id);
                    const sel = o.id === previewOutfit.id;
                    return `<button type="button" class="wd-item${owned ? '' : ' is-locked'}${sel ? ' is-selected' : ''}" data-action="${owned ? 'select-outfit' : (unlocked && !isOffline ? 'open-buy' : 'select-outfit')}" data-outfit="${o.id}">
                      <div class="wd-thumb">
                        ${outfitThumb(o, player)}
                        <span class="wd-tag">${owned ? '✓' : bdi(o.price + ' M')}</span>
                      </div>
                      <span class="wd-name">${outfitName(o)}</span>
                      <span class="wd-sub is-price">${owned ? (isAr() ? 'في دولابك' : 'Owned') : bdi(`${o.price} ${isAr() ? 'مارك' : 'Marks'}`)}</span>
                    </button>`;
                  }).join('')}
                </div>
              </div>`;
            }).join('')}
          `}
        </div>
      </div>
    </div>`;
  }

  /* ---------- SCREEN 3: BUY CONFIRM SHEET OVERLAY ---------- */
  function renderBuySheet(player) {
    const outfit = window.GYM_OUTFITS.find(o => o.id === state.buyTargetId) || window.GYM_OUTFITS.find(o => o.id === 'night-runner');
    const canAfford = player.marksSpend >= outfit.price;
    const after = player.marksSpend - outfit.price;
    const tierObj = currentMarkTier(player.marksLifetime);
    const previewImg = charWebp(player.sex, player.bodyBuild, outfit.artKind === 'concept' ? 'street' : outfit.id);

    return `<div class="sheet-backdrop" role="dialog" aria-modal="true">
      <div class="rd-sheet">
        <span class="rd-grabber" aria-hidden="true"></span>
        <div class="rd-sheet-h">
          <h2 class="rd-display">${state.buyStep === 'done' ? c('wearPrompt') : c('buyConfirmTitle')}</h2>
          <button type="button" class="rd-ic" data-action="go" data-screen="wardrobe" aria-label="${c('cancel')}">${icon('close', 18)}</button>
        </div>

        <div class="buy-preview">
          <div class="buy-art"><img src="${previewImg}" alt=""></div>
          <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:4px">
            <b style="font-size:16px">${outfitName(outfit)}</b>
            <span style="font-size:13px;color:var(--rd-muted)">${outfitDesc(outfit)}</span>
            <span style="font-size:12px;color:var(--rd-dim)">${c('buyCosmeticNote')}</span>
          </div>
        </div>

        ${state.buyStep === 'done' ? `
          <div class="buy-success">
            ${icon('check-circle', 20)}
            <span>${c('purchasedBanner')}</span>
          </div>
          <div class="rd-cf-acts">
            <button type="button" class="rd-btn rd-btn-g" data-action="go" data-screen="wardrobe">${c('keepCurrent')}</button>
            <button type="button" class="rd-btn rd-btn-p" data-action="buy-wear" data-outfit="${outfit.id}">${c('equipNow')}</button>
          </div>
        ` : `
          <div class="buy-ledger">
            <div class="buy-row"><span>${c('balCurrent')}</span><b class="rd-num">${bdi(player.marksSpend + (isAr() ? ' مارك' : ' Marks'))}</b></div>
            <div class="buy-row"><span>${c('balCost')}</span><b class="rd-num" style="color:var(--rd-or)">${bdi('-' + outfit.price)}</b></div>
            <div class="buy-row is-total"><span>${c('balAfter')}</span><b class="rd-num">${bdi(Math.max(0, after))}</b></div>
          </div>
          <p style="margin:0;font-size:12.5px;color:var(--rd-muted)">
            ${c('tierSafe', { tier: tierObj ? tierObj.nameEn : 'Initiate', m: bdi(player.marksLifetime) })}
          </p>
          <div class="rd-cf-acts">
            <button type="button" class="rd-btn rd-btn-g" data-action="go" data-screen="wardrobe">${c('cancel')}</button>
            <button type="button" class="rd-btn rd-btn-p" data-action="buy-confirm" data-outfit="${outfit.id}" ${!canAfford || state.preset === 'offline' ? 'disabled' : ''}>
              ${canAfford ? c('buyBtn', { m: bdi(outfit.price) }) : c('buyNeedMarks', { n: bdi(outfit.price - player.marksSpend) })}
            </button>
          </div>
        `}
      </div>
    </div>`;
  }

  /* ---------- SCREEN 4: MARKS ---------- */
  function renderMarks(player) {
    const curTier = currentMarkTier(player.marksLifetime);
    const nxtTier = nextMarkTier(player.marksLifetime);
    const tierPct = nxtTier ? Math.min(100, Math.round((player.marksLifetime / nxtTier.marks) * 100)) : 100;

    return `<div class="ch-page">
      ${renderSubhead(c('marksTitle'), c('marksKicker'), `
        <button type="button" class="rd-btn rd-btn-g rd-btn-sm" data-action="go" data-screen="tiers">${c('viewTiers')}</button>
      `)}

      <div class="ch-grid">
        <div class="ch-col">
          <section class="mk-hero">
            <span class="rd-hud">${c('marksSpend')}</span>
            <div class="mk-bal">
              <b class="rd-num">${bdi(player.marksSpend)}</b>
              <span>${isAr() ? 'مارك' : 'Marks'}</span>
            </div>
            <span style="font-size:13px;color:var(--rd-muted)">${c('marksRule')}</span>
            <button type="button" class="rd-btn rd-btn-p rd-btn-block" data-action="go" data-screen="${player.marksSpend > 0 ? 'wardrobe' : 'challenge'}">
              ${player.marksSpend > 0 ? c('changeOutfit') : c('wkcLogBtn')}
            </button>
          </section>

          <section class="rd-card">
            <div class="ch-card-head">
              <h2 class="rd-hud">${c('lifetimeTier')}</h2>
              <span class="rd-hud" style="color:var(--rd-or)">${curTier ? bdi(curTier.nameEn) : (isAr() ? 'جديد' : 'NEW')}</span>
            </div>
            <div class="ch-bar" style="margin:10px 0 8px"><i style="width:${tierPct}%"></i></div>
            <p style="margin:0;font-size:13px;color:var(--rd-muted)">
              ${curTier && nxtTier
                ? c('lifetimeDesc', { have: bdi(player.marksLifetime), need: bdi(nxtTier.marks), next: bdi(nxtTier.nameEn) })
                : c('noTierYet', { have: bdi(player.marksLifetime) })}
            </p>
          </section>
        </div>

        <div class="ch-col">
          <section class="rd-card">
            <div class="ch-card-head">
              <h2 class="rd-hud">${c('thisWeekMarks')}</h2>
              <span class="rd-hud" style="color:var(--rd-or)">${bdi(`+${player.weekMarksSoFar}`)}</span>
            </div>
            <p style="margin:8px 0 10px;font-size:14px;font-weight:600">${c('weekProgress', { done: bdi(player.weekDone), plan: bdi(player.weekPlan), earned: bdi(player.weekMarksSoFar) })}</p>
            <div class="wkc-segs" style="--n:${player.weekPlan}">
              ${Array.from({ length: player.weekPlan }, (_, i) => `<i class="${i < player.weekDone ? 'is-on' : ''}"></i>`).join('')}
            </div>
            <p style="margin:8px 0 0;font-size:12.5px;color:var(--rd-muted)">${c('weekBonusHint', { plan: bdi(player.weekPlan) })}</p>
          </section>

          <section class="rd-card">
            <h2 class="rd-hud" style="margin:0 0 10px">${c('howEarnMarks')}</h2>
            <div class="mk-earn-list">
              <div class="mk-earn-box"><b>${c('earnDay')}</b><span>${c('earnDayDesc')}</span></div>
              <div class="mk-earn-box"><b>${c('earnWeek')}</b><span>${c('earnWeekDesc')}</span></div>
            </div>
          </section>

          <section class="rd-card">
            <h2 class="rd-hud" style="margin:0 0 8px">${c('marksHistory')}</h2>
            ${player.history.length ? `<ul class="mk-history">
              ${player.history.map(h => `<li class="mk-hist-row">
                <div class="mk-hist-t">
                  <b>${isAr() ? h.titleAr : h.titleEn}</b>
                  <span>${isAr() ? h.dateAr : h.dateEn}</span>
                </div>
                <span class="mk-delta ${h.type === 'plus' ? 'is-plus' : 'is-minus'}">${bdi((h.type === 'plus' ? '+' : '-') + h.amount)}</span>
              </li>`).join('')}
            </ul>` : `<p style="margin:6px 0 0;font-size:13.5px;color:var(--rd-muted)">${c('marksEmpty')}</p>`}
          </section>
        </div>
      </div>
    </div>`;
  }

  /* ---------- SCREEN 5: TIER REWARDS ---------- */
  function renderTiers(player) {
    const curTier = currentMarkTier(player.marksLifetime);
    return `<div class="ch-page">
      ${renderSubhead(c('tiersTitle'), c('tiersKicker'), `
        <button type="button" class="ch-marks-pill" data-action="go" data-screen="marks">
          <span class="ch-marks-dot"></span>
          <b class="rd-num">${bdi(player.marksLifetime)}</b>
        </button>
      `)}
      <div class="rd-card">
        <p style="margin:0;font-size:14px;color:var(--rd-text-2)">${c('tiersDesc')}</p>
      </div>
      <div class="tier-list">
        ${window.GYM_TIERS.map(t => {
          const unlocked = player.marksLifetime >= t.marks;
          const isCur = curTier && curTier.id === t.id;
          const pct = Math.min(100, Math.round((player.marksLifetime / t.marks) * 100));
          return `<div class="tier-row${isCur ? ' is-current' : unlocked ? ' is-unlocked' : ''}">
            <div class="tier-node">${unlocked ? icon('check', 18) : icon('lock', 16)}</div>
            <div class="tier-info">
              <div class="tier-info-top">
                <b>${bdi(t.nameEn)}</b>
                <span class="rd-hud">${bdi(t.marks + (isAr() ? ' مارك' : ' Marks'))}</span>
                ${isCur ? `<span class="tier-pill is-now">${c('tierCurrent')}</span>`
                  : unlocked ? `<span class="tier-pill is-done">${c('tierUnlocked')}</span>`
                  : `<span class="tier-pill">${c('tierLocked')}</span>`}
              </div>
              <span class="tier-reward">${c('freeOutfit', { name: isAr() ? t.outfitAr : t.outfitEn })}</span>
              ${!unlocked ? `<div class="ch-bar" style="margin-top:4px"><i style="width:${pct}%"></i></div>` : ''}
            </div>
            ${unlocked ? `<button type="button" class="rd-btn rd-btn-g rd-btn-sm" data-action="select-outfit-go" data-outfit="${t.outfitId}">${isAr() ? 'شوف' : 'View'}</button>` : ''}
          </div>`;
        }).join('')}
      </div>
      <button type="button" class="rd-btn rd-btn-p rd-btn-block" data-action="go" data-screen="wardrobe">${c('wardrobe')}</button>
    </div>`;
  }

  /* ---------- SCREEN 6: ACHIEVEMENTS ---------- */
  function renderAchievements(player) {
    const items = window.GYM_ACHIEVEMENTS.map(a => {
      if (player.key === 'new') return { ...a, earned: false, have: 0 };
      return a;
    });
    const earnedCount = items.filter(a => a.earned).length;
    const filtered = items.filter(a => state.achFilter === 'all' ? true : state.achFilter === 'earned' ? a.earned : !a.earned);

    return `<div class="ch-page">
      ${renderSubhead(c('achTitle'), c('achKicker'), `<span class="rd-hud">${bdi(`${earnedCount} / ${items.length}`)}</span>`)}

      <div class="rd-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div>
          <b class="rd-display" style="font-size:28px">${c('achSummary', { e: bdi(earnedCount), tot: bdi(items.length) })}</b>
          <div style="font-size:13px;color:var(--rd-muted);margin-top:4px">${isAr() ? 'الأوسمة بتغذي 30% من سكور الـ Hunter Rank للأبد.' : 'Badges feed your Hunter Rank Achievements score permanently.'}</div>
        </div>
        <div class="ach-filters">
          ${['all', 'earned', 'locked'].map(f => `
            <button type="button" class="ach-chip" aria-pressed="${state.achFilter === f}" data-action="ach-filter" data-filter="${f}">
              ${f === 'all' ? c('achAll') : f === 'earned' ? c('achEarned') : c('achLocked')}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="ach-grid">
        ${filtered.map(a => {
          const pct = Math.min(100, Math.round((a.have / a.need) * 100));
          return `<div class="ach-card ${a.earned ? 'is-earned' : 'is-locked'}">
            <div class="ach-badge">
              <svg viewBox="0 0 60 66" width="46" height="50" style="position:absolute;inset:0"><path d="M30 2l26 15v32L30 64 4 49V17z" fill="#17171A" stroke="currentColor" stroke-width="2"/></svg>
              <span style="position:relative">${a.earned ? icon('cup-star', 20) : icon('lock', 18)}</span>
            </div>
            <div class="ach-body">
              <div class="ach-top">
                <b>${isAr() ? a.titleAr : a.titleEn}</b>
                ${a.earned ? `<span class="ach-date">${isAr() ? a.dateAr : a.dateEn}</span>`
                  : `<span class="ach-prog">${bdi(`${a.have} / ${a.need}`)}</span>`}
              </div>
              <span class="ach-desc">${isAr() ? a.descAr : a.descEn}</span>
              ${!a.earned ? `<div class="ch-bar"><i style="width:${pct}%"></i></div>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }

  /* ---------- SCREEN 7: WEEKLY CHALLENGE ---------- */
  function renderChallenge(player) {
    const isDone = state.challengeDone;
    const done = isDone ? player.weekPlan : player.weekDone;
    const totalMarks = player.weekPlan + 3;
    const totalXp = player.weekPlan * 40 + player.weekPlan * 20;
    const days = isAr()
      ? ['ن', 'ث', 'ر', 'خ', 'ج', 'س', 'ح']
      : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

    return `<div class="ch-page">
      ${renderSubhead(c('wkcTitle'), c('wkcKicker'), `
        <button type="button" class="rd-btn rd-btn-g rd-btn-sm" data-action="toggle-challenge">
          ${isDone ? (isAr() ? 'اعرض قيد التنفيذ' : 'Show active') : (isAr() ? 'اعرض حالة الاكتمال' : 'Preview Done')}
        </button>
      `)}

      <section class="wkc-hero${isDone ? ' is-done' : ''}">
        <div class="ch-card-head">
          <span class="rd-hud" style="color:${isDone ? 'var(--rd-green-2)' : 'var(--rd-or)'}">
            ${isDone ? c('wkcDoneBadge') : c('wkcTimeLeft', { d: bdi(2), h: bdi(6) })}
          </span>
          <b class="rd-num" style="font-size:22px">${bdi(`${done} / ${player.weekPlan}`)}</b>
        </div>
        <h2 class="rd-display wkc-goal">${c('wkcGoal', { n: bdi(player.weekPlan) })}</h2>
        <div class="wkc-segs" style="--n:${player.weekPlan}">
          ${Array.from({ length: player.weekPlan }, (_, i) => `<i class="${i < done ? 'is-on' : ''}"></i>`).join('')}
        </div>
        <p style="margin:0;font-size:13.5px;color:var(--rd-text-2)">
          ${isDone ? c('wkcDoneSub') : c('weekBonusHint', { plan: bdi(player.weekPlan) })}
        </p>
        <div class="wkc-rewards">
          <div class="mk-earn-box"><b>${bdi(`+${totalMarks} ${isAr() ? 'مارك' : 'Marks'}`)}</b><span>${isAr() ? '+1 لكل يوم + 3 بونص' : '+1/day + 3 plan bonus'}</span></div>
          <div class="mk-earn-box"><b>${bdi(`+${totalXp} XP`)}</b><span>${isAr() ? 'خبرة إضافية لليفل' : 'Challenge XP reward'}</span></div>
        </div>
        <button type="button" class="rd-btn rd-btn-p rd-btn-block" data-action="go" data-screen="${isDone ? 'marks' : 'character'}">
          ${isDone ? c('wkcDoneBtn') : c('wkcLogBtn')}
        </button>
      </section>

      <section class="rd-card">
        <h2 class="rd-hud" style="margin:0 0 10px">${isAr() ? 'الأسبوع ده (اتنين – حد)' : 'Cairo Week (Mon – Sun)'}</h2>
        <div class="wkc-days">
          ${days.map((d, i) => `
            <div class="wkc-day${i < done ? ' is-done' : ''}">
              <span>${i < done ? icon('check', 16) : '·'}</span>
              <span class="rd-hud">${d}</span>
            </div>
          `).join('')}
        </div>
      </section>
    </div>`;
  }

  /* ---------- SCREEN 8: SHARE CARD ---------- */
  function renderShare(player) {
    const worn = window.GYM_OUTFITS.find(o => o.id === player.wornOutfit) || window.GYM_OUTFITS[0];
    const heroImg = charWebp(player.sex, player.bodyBuild, player.wornOutfit);
    const rankNum = player.rankName.includes('III') ? 'III' : player.rankName.includes('II') ? 'II' : '–';
    const rankLabel = (isAr() && player.rankNameAr) ? player.rankNameAr : player.rankName;
    const isSq = state.shareFormat === 'square';
    const st = player.startPath.find(s => s.key === player.bodyBuild);

    return `<div class="ch-page">
      ${renderSubhead(c('shareTitle'), c('shareKicker'))}
      <div class="sh-layout">
        <div class="sh-stage">
          <div class="sh-card${isSq ? ' is-square' : ''}">
            <div class="sh-card-head">
              <div class="sh-card-brand">
                <img src="./assets/brand/logo-128.webp" alt="">
                <span>GYMIOLGY</span>
              </div>
              <span style="font-size:11.5px;color:var(--rd-muted)">${bdi('@' + player.username)}</span>
            </div>
            <div class="sh-card-char">
              <span class="sh-card-ring" aria-hidden="true"></span>
              <img src="${heroImg}" alt="">
            </div>
            <div class="sh-card-foot">
              <div class="sh-card-row">
                <div>
                  <div style="font-size:15px;font-weight:700">${isAr() ? player.nameAr : player.nameEn}</div>
                  <div style="display:flex;align-items:center;gap:6px;margin-top:4px">
                    ${rankBadgeSvg(player.rankTier, rankNum, 16)}
                    <span class="rd-hud" style="color:var(--rd-text)">${bdi(rankLabel)}</span>
                  </div>
                </div>
                <b class="rd-num sh-card-lv">${bdi('LV ' + player.level)}</b>
              </div>
              <div class="sh-card-stats">
                ${state.shareShow.streak ? `<span class="sh-stat">${c('streakDays', { n: bdi(player.streak) })}</span>` : ''}
                ${state.shareShow.outfit ? `<span class="sh-stat">${outfitName(worn)}</span>` : ''}
                ${state.shareShow.stage && st ? `<span class="sh-stat">${isAr() ? st.labelAr : st.labelEn}</span>` : ''}
              </div>
            </div>
          </div>
          <span class="rd-hud" style="font-size:11px">${bdi(isSq ? '1080 × 1080 px' : '1080 × 1920 px')}</span>
        </div>

        <div class="ch-col">
          <div class="rd-card" style="display:flex;flex-direction:column;gap:12px">
            <span class="rd-hud">${c('shareFormat')}</span>
            <div class="sh-seg" role="radiogroup">
              <button type="button" role="radio" aria-checked="${!isSq}" data-action="share-fmt" data-fmt="story">${c('shareStory')}</button>
              <button type="button" role="radio" aria-checked="${isSq}" data-action="share-fmt" data-fmt="square">${c('shareSquare')}</button>
            </div>
            <span class="rd-hud">${c('shareShow')}</span>
            <div class="ach-filters">
              <button type="button" class="ach-chip" aria-pressed="${state.shareShow.streak}" data-action="share-opt" data-opt="streak">${c('shareOptStreak')}</button>
              <button type="button" class="ach-chip" aria-pressed="${state.shareShow.outfit}" data-action="share-opt" data-opt="outfit">${c('shareOptOutfit')}</button>
              <button type="button" class="ach-chip" aria-pressed="${state.shareShow.stage}" data-action="share-opt" data-opt="stage">${c('shareOptStage')}</button>
            </div>
            <button type="button" class="rd-btn rd-btn-p rd-btn-block" data-action="noop">
              ${icon('share', 18)}
              <span>${c('shareCta')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ---------- PROPOSAL VIEW: BOTTOM BAR SLOT ---------- */
  function renderProposal() {
    return `<div class="ch-page">
      ${renderSubhead(c('propTitle'), 'NAVIGATION', '')}
      <div class="prop-box">
        <span class="rd-hud">${isAr() ? 'الوضع الحالي' : 'TODAY (BEFORE PHASE 5)'}</span>
        <div class="prop-bar-demo">
          <div class="prop-tab">${icon('home-2', 18)}<span>${c('navHome')}</span></div>
          <div class="prop-tab">${icon('fork-knife', 18)}<span>${c('navFood')}</span></div>
          <div class="prop-tab">${icon('dumbbell', 18)}<span>${c('navTrain')}</span></div>
          <div class="prop-tab is-moved">${icon('users', 18)}<span>${c('navPlayers')}</span></div>
          <div class="prop-tab">${icon('user-rounded', 18)}<span>${c('navProfile')}</span></div>
        </div>
      </div>

      <div class="prop-box" style="border-color:var(--rd-or)">
        <span class="rd-hud" style="color:var(--rd-or)">${isAr() ? 'الاقتراح المعتمد (5 تابات)' : 'PROPOSED (CHARACTER IN SLOT 4)'}</span>
        <div class="prop-bar-demo">
          <div class="prop-tab">${icon('home-2', 18)}<span>${c('navHome')}</span></div>
          <div class="prop-tab">${icon('fork-knife', 18)}<span>${c('navFood')}</span></div>
          <div class="prop-tab">${icon('dumbbell', 18)}<span>${c('navTrain')}</span></div>
          <div class="prop-tab is-new">${icon('user-hand-up', 18, true)}<span>${c('navChar')}</span></div>
          <div class="prop-tab">${icon('user-rounded', 18)}<span>${c('navProfile')}</span></div>
        </div>
        <p style="margin:0;font-size:13.5px;line-height:1.5;color:var(--rd-text-2)">
          ${isAr()
            ? 'تاب الشخصية بياخد مكانه الطبيعي في الخانة رقم 4 (نفس تصميم AppLayout.tsx الأصلي). والبحث عن اللاعبين بيروح للمكان الأنسب: في قايمة الموبايل الجانبية (More) وتحت الفولو في البروفايل، وفي الشاشات العريضة بيفضل ظاهر في القائمة الجانبية الثابتة.'
            : 'Restores Character to slot 4 (matching the existing SHOW_SOON architecture in AppLayout.tsx). Find players stays 1-tap away via Profile (Followers/Following strip & Search) + the Phone Side Drawer + Wide Side Rail — keeping the 390px top bar uncluttered alongside the Activity bell and LV chip.'}
        </p>
      </div>
    </div>`;
  }

  function renderScreenContent(screen, player) {
    if (state.preset === 'skeleton') return renderSkeletonScreen(screen);
    switch (screen) {
      case 'character': return renderCharacter(player);
      case 'wardrobe': return renderWardrobe(player);
      case 'buy': return renderWardrobe(player);
      case 'marks': return renderMarks(player);
      case 'tiers': return renderTiers(player);
      case 'achievements': return renderAchievements(player);
      case 'challenge': return renderChallenge(player);
      case 'share': return renderShare(player);
      case 'proposal': return renderProposal();
      default: return renderCharacter(player);
    }
  }

  function renderPhoneDrawer(player) {
    if (!state.drawerOpen) return '';
    const avatarSrc = charWebp(player.sex, player.bodyBuild, player.wornOutfit);
    const rankLabel = (isAr() && player.rankNameAr) ? player.rankNameAr : player.rankName;
    return `<div class="drawer-scrim" data-action="drawer-close">
      <div class="drawer-panel" onclick="event.stopPropagation()">
        <div class="rdc-top" style="padding:0">
          <span class="rdc-logo">
            <img src="./assets/brand/logo-128.webp" alt="">
            <span class="rd-display">GYMIOLGY</span>
          </span>
          <button type="button" class="rd-ic" style="margin-inline-start:auto" data-action="drawer-close" aria-label="Close">${icon('close', 18)}</button>
        </div>
        <div class="rdc-lang" role="radiogroup">
          <button type="button" role="radio" aria-checked="${state.lang === 'en'}" data-action="lang" data-lang="en">English</button>
          <button type="button" role="radio" aria-checked="${state.lang === 'ar'}" data-action="lang" data-lang="ar">العربية</button>
        </div>
        <div class="rdc-me">
          <div class="rdc-me-row">
            <span class="rdc-ava" data-tier="${player.rankTier}"><img src="${avatarSrc}" alt=""></span>
            <span class="rdc-me-t">
              <b>${isAr() ? player.nameAr : player.nameEn}</b>
              <span class="rdc-me-sub">
                <span class="rd-hud rdc-me-lv">${bdi('LV ' + player.level)}</span>
                <span class="rd-hud rdc-me-rk">${bdi(rankLabel)}</span>
              </span>
            </span>
          </div>
        </div>
        <span class="rd-hud" style="margin:2px 4px -6px">${isAr() ? 'كمان' : 'MORE'}</span>
        <nav class="rdc-nav">
          <button type="button" class="rdc-i" data-action="go" data-screen="proposal">${icon('users', 20)}<span class="rdc-i-t">${c('navPlayers')}</span></button>
          <button type="button" class="rdc-i" data-action="go" data-screen="achievements">${icon('bell', 20)}<span class="rdc-i-t">${c('navActivity')}</span></button>
          <button type="button" class="rdc-i" data-action="go" data-screen="challenge">${icon('target', 20)}<span class="rdc-i-t">${c('wkcTitle')}</span></button>
          <button type="button" class="rdc-i" data-action="go" data-screen="marks"><span class="ch-marks-dot"></span><span class="rdc-i-t">${c('marksTitle')}</span></button>
        </nav>
        <div class="rdc-end" style="margin-top:auto">
          <button type="button" class="rdc-i" data-action="go" data-screen="proposal">${icon('settings', 20)}<span class="rdc-i-t">${c('navSettings')}</span></button>
        </div>
      </div>
    </div>`;
  }

  function renderFrame(screen, viewportMode) {
    const player = getPlayer();
    const isOffline = state.preset === 'offline';
    const dir = isAr() ? 'rtl' : 'ltr';
    const lang = state.lang;
    const offlineBar = isOffline ? `<div role="status" class="rdc-strip"><span class="rd-hud rdc-strip-t">${c('offlineStrip')}</span></div>` : '';
    const content = renderScreenContent(screen, player);
    const buyModal = (screen === 'buy' && state.preset !== 'skeleton') ? renderBuySheet(player) : '';

    if (viewportMode === 'wide') {
      return `<div class="app-frame vp-wide">
        <div class="app-root vp-wide" dir="${dir}" lang="${lang}" data-reduced-motion="${state.reducedMotion}">
          ${offlineBar}
          <div class="wide-shell">
            ${renderSideRail(player, screen)}
            <main class="app-main">${content}</main>
          </div>
          ${buyModal}
        </div>
      </div>`;
    }

    return `<div class="app-frame vp-phone">
      <div class="app-root vp-phone" dir="${dir}" lang="${lang}" data-reduced-motion="${state.reducedMotion}">
        ${offlineBar}
        ${renderTopBar(player)}
        <main class="app-main">${content}</main>
        ${renderTabBar(screen)}
        ${renderPhoneDrawer(player)}
        ${buyModal}
      </div>
    </div>`;
  }

  function render() {
    const bar = document.getElementById('studioBar');
    if (bar) bar.classList.toggle('is-hidden', state.hideBar);
    const stage = document.getElementById('stage');
    if (!stage) return;

    // Sync toolbar buttons
    document.querySelectorAll('[data-ctrl]').forEach(btn => {
      const type = btn.dataset.ctrl;
      const val = btn.dataset.val;
      const on = (type === 'view' && state.view === val)
        || (type === 'lang' && state.lang === val)
        || (type === 'preset' && state.preset === val)
        || (type === 'screen' && state.screen === val)
        || (type === 'rm' && state.reducedMotion);
      btn.classList.toggle('is-active', on);
    });

    if (state.view === 'matrix') {
      stage.className = 'studio-stage';
      const screens = [
        ['character', '1. Character (Main)'],
        ['wardrobe', '2. Wardrobe (Yours + Shops)'],
        ['buy', '3. Buy Confirm Sheet'],
        ['marks', '4. Marks Ledger'],
        ['tiers', '5. Tier Rewards'],
        ['achievements', '6. Achievements'],
        ['challenge', '7. Weekly Challenge'],
        ['share', '8. Share Card'],
        ['proposal', '9. Bottom Bar Proposal']
      ];
      stage.innerHTML = `<div class="matrix-grid">
        ${screens.map(([id, title]) => `
          <div class="device-wrap">
            <div class="device-meta"><b>${title}</b><span>390 px · ${state.lang.toUpperCase()} · ${state.preset.toUpperCase()}</span></div>
            ${renderFrame(id, 'phone')}
          </div>
        `).join('')}
      </div>`;
    } else if (state.view === 'wide') {
      stage.className = 'studio-stage is-wide-fit';
      stage.innerHTML = `<div class="device-wrap">
        <div class="device-meta" style="width:1440px"><b>${state.screen.toUpperCase()}</b><span>1440 × 900 WIDE · ${state.lang.toUpperCase()} · ${state.preset.toUpperCase()}</span></div>
        ${renderFrame(state.screen, 'wide')}
      </div>`;
    } else {
      stage.className = 'studio-stage';
      stage.innerHTML = `<div class="device-wrap">
        <div class="device-meta" style="width:390px"><b>${state.screen.toUpperCase()}</b><span>390 × 844 PHONE · ${state.lang.toUpperCase()} · ${state.preset.toUpperCase()}</span></div>
        ${renderFrame(state.screen, 'phone')}
      </div>`;
    }
  }

  document.addEventListener('click', (e) => {
    const ctrl = e.target.closest('[data-ctrl]');
    if (ctrl) {
      const t = ctrl.dataset.ctrl;
      const v = ctrl.dataset.val;
      if (t === 'view') state.view = v;
      if (t === 'lang') state.lang = v;
      if (t === 'preset') state.preset = v;
      if (t === 'screen') {
        state.screen = v;
        if (v === 'buy') state.buyStep = 'confirm';
      }
      if (t === 'rm') state.reducedMotion = !state.reducedMotion;
      render();
      return;
    }

    const act = e.target.closest('[data-action]');
    if (!act) return;
    e.preventDefault();
    const a = act.dataset.action;
    const key = (state.preset === 'skeleton' || state.preset === 'offline') ? 'mid' : state.preset;

    if (a === 'go') {
      state.screen = act.dataset.screen;
      state.drawerOpen = false;
      if (state.screen === 'buy') state.buyStep = 'confirm';
      render();
    } else if (a === 'drawer-open') {
      state.drawerOpen = true;
      render();
    } else if (a === 'drawer-close') {
      state.drawerOpen = false;
      render();
    } else if (a === 'lang') {
      state.lang = act.dataset.lang;
      render();
    } else if (a === 'wtab') {
      state.wardrobeTab = act.dataset.tab;
      state.selectedOutfit = null;
      render();
    } else if (a === 'select-outfit') {
      state.selectedOutfit = act.dataset.outfit;
      render();
    } else if (a === 'select-outfit-go') {
      state.selectedOutfit = act.dataset.outfit;
      state.wardrobeTab = 'yours';
      state.screen = 'wardrobe';
      render();
    } else if (a === 'equip') {
      state.wornByPreset[key] = act.dataset.outfit;
      render();
    } else if (a === 'open-buy') {
      state.buyTargetId = act.dataset.outfit;
      state.buyStep = 'confirm';
      state.screen = 'buy';
      render();
    } else if (a === 'buy-confirm') {
      const id = act.dataset.outfit;
      const outfit = window.GYM_OUTFITS.find(o => o.id === id);
      if (outfit && !state.ownedByPreset[key].includes(id) && state.marksByPreset[key] >= outfit.price) {
        state.marksByPreset[key] -= outfit.price;
        state.ownedByPreset[key].push(id);
        state.buyStep = 'done';
        render();
      }
    } else if (a === 'buy-wear') {
      state.wornByPreset[key] = act.dataset.outfit;
      state.selectedOutfit = act.dataset.outfit;
      state.wardrobeTab = 'yours';
      state.screen = 'wardrobe';
      render();
    } else if (a === 'ach-filter') {
      state.achFilter = act.dataset.filter;
      render();
    } else if (a === 'toggle-challenge') {
      state.challengeDone = !state.challengeDone;
      render();
    } else if (a === 'share-fmt') {
      state.shareFormat = act.dataset.fmt;
      render();
    } else if (a === 'share-opt') {
      const opt = act.dataset.opt;
      state.shareShow[opt] = !state.shareShow[opt];
      render();
    }
  });

  // URL hash query params for direct automated screenshot testing
  const params = new URLSearchParams(window.location.search);
  if (params.get('view')) state.view = params.get('view');
  if (params.get('screen')) state.screen = params.get('screen');
  if (params.get('lang')) state.lang = params.get('lang');
  if (params.get('preset')) state.preset = params.get('preset');
  if (params.get('wtab')) state.wardrobeTab = params.get('wtab');
  if (params.get('done') === '1') state.challengeDone = true;
  if (params.get('fmt')) state.shareFormat = params.get('fmt');
  if (params.get('buystep')) state.buyStep = params.get('buystep');
  if (params.get('hidebar') === '1') state.hideBar = true;

  window.addEventListener('DOMContentLoaded', render);
})();
