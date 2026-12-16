/* ==========================================================
   CONFIGURAÇÃO — edite só este bloco
   ========================================================== */
const CONFIG = {
  // Número com DDI + DDD, só dígitos. Ex.: 5551999999999
  whatsapp: '5551992249303',
  // Como o número aparece no rodapé
  whatsappTexto: '(51) 99224-9303',

  // Mensagem padrão + variações por posição do botão (ajuda a saber de onde veio o lead)
  waMsg: 'Olá, Danielly! Vim pelo site e gostaria de agendar uma consulta.',
  waMsgPorOrigem: {
    'esp-transtornos':   'Olá, Danielly! Vim pelo site e gostaria de saber mais sobre o tratamento para ansiedade, depressão e outros transtornos.',
    'esp-mulher':        'Olá, Danielly! Vim pelo site e gostaria de saber mais sobre o acompanhamento em saúde da mulher.',
    'esp-emagrecimento': 'Olá, Danielly! Vim pelo site e gostaria de saber mais sobre o acompanhamento para obesidade e emagrecimento.',
    'esp-compulsao':     'Olá, Danielly! Vim pelo site e gostaria de saber mais sobre o acompanhamento para transtornos alimentares, compulsão alimentar e fome emocional.',
    'esp-bariatrica':    'Olá, Danielly! Vim pelo site e gostaria de saber como funciona a avaliação psicológica para cirurgia bariátrica.',
    'esp-autoestima':    'Olá, Danielly! Vim pelo site e gostaria de saber mais sobre o acompanhamento para autoestima e relação com o corpo.',
    'atendimento':       'Olá, Danielly! Vim pelo site e gostaria de saber os horários disponíveis.',
    'como-funciona':     'Olá, Danielly! Vim pelo site e gostaria de agendar a minha primeira sessão.',
    'faq':               'Olá, Danielly! Vim pelo site e tenho uma dúvida sobre o atendimento.',
    'flutuante':         'Olá, Danielly! Vim pelo site e gostaria de conversar sobre o atendimento.'
  },

  // Endereço do consultório (atendimento presencial). '' = não exibe.
  endereco: 'Cachoeirinha/RS',

  // Mês/ano de formatura (AAAA-MM). Os "anos de prática clínica" são calculados a partir daqui.
  formatura: '2020-01',
  // Quantos meses antes do aniversário de formatura o número já sobe (1 = vira em dezembro).
  anosAntecipaMeses: 1,

  email: 'psidaniellysmprass@gmail.com',

  // Link das avaliações no Google (aparece "Ver todas" nos depoimentos). '' = não exibe.
  googleAvaliacoes: 'https://www.google.com/search?q=psic%C3%B3loga+danielly+s+m+prass#mpd=~916111084461484524/customers/reviews',

  // Redes: deixe '' para esconder o ícone
  social: {
    instagram: 'https://www.instagram.com/psidaniellymenezes/',
    tiktok:    'https://www.tiktok.com/@psidaniellymenezes',
    facebook:  '',
    youtube:   ''
  }
};

/* ========================================================== */
(() => {
  const $ = (q, c = document) => c.querySelector(q);
  const $$ = (q, c = document) => [...c.querySelectorAll(q)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const faqItems = $$('.faq__list details');
  faqItems.forEach((faq) => {
    faq.addEventListener('toggle', () => {
      if (!faq.open) return;
      faqItems.forEach((otherFaq) => {
        if (otherFaq !== faq) otherFaq.open = false;
      });
    });
  });

  // Nome do loading letra a letra
  $$('[data-split]').forEach((el) => {
    el.innerHTML = [...el.textContent].map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  });

  const waLink = (origem) => {
    const msg = CONFIG.waMsgPorOrigem[origem] || CONFIG.waMsg;
    return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
  };

  // Links do WhatsApp + evento de conversão (GA4/GTM via dataLayer, Meta Pixel se existir)
  $$('[data-wa]').forEach((el) => {
    const origem = el.dataset.wa;
    el.href = waLink(origem);
    el.addEventListener('click', () => {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: 'whatsapp_click', cta_origem: origem });
      if (typeof window.fbq === 'function') window.fbq('track', 'Contact', { origem });
    });
  });

  // Redes sociais + e-mail
  $$('[data-social]').forEach((el) => {
    const rede = el.dataset.social;
    if (rede === 'email') {
      if (CONFIG.email) { el.href = `mailto:${CONFIG.email}`; $('#emailTxt').textContent = CONFIG.email; } else el.remove();
      return;
    }
    const url = CONFIG.social[rede];
    if (url) el.href = url; else el.remove();
  });
  if (CONFIG.whatsappTexto) $('#foneTxt').textContent = CONFIG.whatsappTexto;

  // Anos de prática clínica, sempre atualizados
  if (CONFIG.formatura) {
    const [ano, mes] = CONFIG.formatura.split('-').map(Number);
    const hoje = new Date();
    const meses = (hoje.getFullYear() - ano) * 12 + (hoje.getMonth() + 1 - mes) + (CONFIG.anosAntecipaMeses || 0);
    const anos = Math.floor(meses / 12);
    if (anos > 0) $$('[data-anos]').forEach((el) => { el.textContent = anos; });
  }

  // Endereço
  if (CONFIG.endereco) {
    const end = $('#endereco');
    end.querySelector('span').textContent = CONFIG.endereco;
    end.hidden = false;
  }

  /* ---------- Como funciona ----------
     Desktop: a seção fica fixa e as etapas deslizam na horizontal conforme a rolagem.
     Mobile: linha do tempo vertical que se preenche ao rolar. Nada precisa ser clicado. */
  const journey = $('#como-funciona');
  const track = $('#jTrack');
  const rail = $('#jRail');
  const line = $('.journey__line');
  const steps = $$('.jstep:not(.jstep--end)', track);
  const jNow = $('#jNow');
  const jBar = $('#jBar');
  const mqDesk = matchMedia('(min-width: 901px)');
  let maxShift = 0, alvo = 0, atual = 0, rafJ = null;

  const medeJourney = () => {
    const desk = mqDesk.matches;
    journey.classList.toggle('is-pinned', desk);
    rail.style.transform = '';
    // linha liga o 1º ao último ponto das etapas
    const base = rail.getBoundingClientRect();
    const d0 = $('.jstep__dot', steps[0]).getBoundingClientRect();
    const dN = $('.jstep__dot', steps[steps.length - 1]).getBoundingClientRect();
    const cx = (r) => r.left + r.width / 2 - base.left, cy = (r) => r.top + r.height / 2 - base.top;
    Object.assign(line.style, desk
      ? { left: `${cx(d0)}px`, top: `${cy(d0)}px`, width: `${cx(dN) - cx(d0)}px`, height: '1px' }
      : { left: `${cx(d0)}px`, top: `${cy(d0)}px`, width: '1px', height: `${cy(dN) - cy(d0)}px` });
    if (!desk) { journey.style.removeProperty('--jh'); return; }
    maxShift = Math.max(0, track.scrollWidth - window.innerWidth);
    journey.style.setProperty('--jh', `${window.innerHeight + maxShift}px`);
  };

  const pintaJourney = () => {
    let ativo = -1;
    if (mqDesk.matches) {
      // etapa i acende quando o progresso passa de i/n; a linha chega ao ponto junto
      rail.style.transform = `translate3d(${-atual * maxShift}px,0,0)`;
      const n = steps.length;
      ativo = Math.min(n - 1, Math.floor(atual * n + 0.0001));
      line.style.setProperty('--p', clamp((atual * n) / (n - 1)).toFixed(4));
    } else {
      const ref = window.innerHeight * 0.62;
      steps.forEach((s, i) => { if (s.getBoundingClientRect().top < ref) ativo = i; });
      const lr = line.getBoundingClientRect();
      line.style.setProperty('--p', clamp((ref - lr.top) / lr.height).toFixed(4));
    }
    steps.forEach((s, i) => {
      s.classList.toggle('is-on', i === ativo);
      s.classList.toggle('is-past', i < ativo);
    });
    jNow.textContent = String(Math.max(1, ativo + 1)).padStart(2, '0');
    if (jBar) jBar.style.setProperty('--p', atual.toFixed(4));
  };

  // Suaviza o movimento do trilho (interpolação), deixando a rolagem mais delicada
  const loopJourney = () => {
    atual += (alvo - atual) * 0.12;
    if (Math.abs(alvo - atual) < 0.0005) atual = alvo;
    pintaJourney();
    rafJ = atual !== alvo ? requestAnimationFrame(loopJourney) : null;
  };
  const rolaJourney = () => {
    if (mqDesk.matches) {
      const r = journey.getBoundingClientRect();
      alvo = clamp(-r.top / Math.max(1, r.height - window.innerHeight));
    }
    if (!rafJ) rafJ = requestAnimationFrame(loopJourney);
  };

  /* ---------- Topbar e botão flutuante ---------- */
  const topbar = $('#topbar');
  const hero = $('.hero');
  const waFloat = $('.wa-float');
  const onScroll = () => {
    const y = window.scrollY;
    topbar.classList.toggle('is-solid', y > 20);
    rolaJourney();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { medeJourney(); onScroll(); });
  medeJourney();
  onScroll();

  // Menu: destaca a seção visível
  const navLinks = $$('.nav a');
  const navIO = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('is-on', a.getAttribute('href') === `#${e.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach((a) => { const s = $(a.getAttribute('href')); if (s) navIO.observe(s); });

  // Tooltip do botão flutuante após 8s
  setTimeout(() => {
    waFloat.classList.add('show-tip');
    setTimeout(() => waFloat.classList.remove('show-tip'), 5000);
  }, 8000);

  /* ---------- Animações de entrada ----------
     [seletor, animação, atraso fixo opcional]; sem atraso fixo, irmãos entram em cascata */
  const animacoes = [
    ['.hero__copy > *', 'rUp'],
    ['.hero__arch', 'rFade', 0.6],
    ['.hero__photo', 'rArch', 0.2],
    ['.hero__note', 'rUp', 1.1],
    ['.welcome__ph', 'rSoft'],
    ['.kicker, .sec-head__lead, .welcome__lead, .tcc__lead, .about__role, .final p, .final__mark', 'rUp'],
    ['.h2, .final__t', 'rUp'],
    ['.value, .spec-list > li, .review-list > li, details, .creds li, .tcc__list li', 'rUp'],
    ['.tcc__copy > p:not(.kicker):not(.tcc__lead), .about__copy > p:not(.kicker):not(.about__role), .faq__head > p:not(.kicker), .faq__head .btn, .final .btn', 'rUp'],
    ['.tcc__media, .about__media', 'rSoft'],
    ['.tcc__media figcaption, .about__note', 'rUp', 0.5],
    ['.journey__count, .jstep', 'rUp'],
    ['.mode, .mode-info', 'rUp'],
    ['.footer__in > *', 'rFade'],
  ];
  const io = new IntersectionObserver((ents) => {
    ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  animacoes.forEach(([sel, anim, atraso]) => {
    $$(sel).forEach((el) => {
      el.classList.add('reveal');
      el.style.setProperty('--anim', anim);
      if (atraso != null) el.style.setProperty('--d', `${atraso}s`);
    });
  });
  const reveals = $$('.reveal');
  reveals.forEach((el) => {
    if (!el.style.getPropertyValue('--d')) {
      const irmaos = [...el.parentElement.children].filter((c) => c.classList.contains('reveal'));
      el.style.setProperty('--d', `${Math.min(irmaos.indexOf(el), 6) * 0.12}s`);
    }
  });

  /* ---------- Loading ----------
     O círculo se desenha, o D e o nome aparecem e a tela se abre em íris.
     Fica no mínimo 2,2s (tempo da animação) e no máximo 5s. */
  const loader = $('#loader');
  const html = document.documentElement;
  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const semIntro = html.classList.contains('no-intro');
  let liberado = false, concluido = false;
  const conclui = () => {
    if (concluido) return;
    concluido = true;
    if (loader) loader.remove();
    html.classList.remove('is-loading');
    reveals.forEach((el) => io.observe(el));
  };
  const libera = () => {
    if (liberado) return;
    liberado = true;
    medeJourney(); onScroll();
    if (semMovimento || semIntro || !loader) return conclui();
    try { sessionStorage.setItem('dm_intro', '1'); } catch (e) {}
    loader.classList.add('is-leaving');
    loader.addEventListener('animationend', (e) => { if (e.animationName === 'iris') conclui(); });
    setTimeout(conclui, 1800); // segurança caso a animação não dispare (aba em segundo plano)
  };
  if (semIntro) libera();
  else {
    const aposCarregar = () => setTimeout(libera, Math.max(0, 2200 - performance.now()));
    if (document.readyState === 'complete') aposCarregar();
    else window.addEventListener('load', aposCarregar, { once: true });
    setTimeout(libera, 5000);
  }

  /* ---------- Carrosséis (especialidades no mobile, depoimentos sempre) ----------
     Pontinhos indicam a posição; passa sozinho enquanto está na tela,
     pausa quando a pessoa mexe e volta depois de alguns segundos. */
  const carrossel = (lista, pontos, intervalo, botoes = []) => {
    if (!lista || !pontos) return;
    const cards = [...lista.children];
    let atual = 0;
    let total = 0;
    let visivel = false;
    let pausadoAte = 0;
    const passo = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 1);
    // Quantas posições dá para rolar (no desktop aparecem vários cards de uma vez)
    const posicoes = () => {
      const max = lista.scrollWidth - lista.clientWidth;
      return max <= 4 ? 1 : Math.min(cards.length, Math.ceil(max / passo() - 0.05) + 1);
    };
    const marca = () => {
      const n = posicoes();
      if (n !== total) {
        total = n;
        pontos.innerHTML = n > 1 ? '<i></i>'.repeat(n) : '';
      }
      const fim = lista.scrollLeft >= lista.scrollWidth - lista.clientWidth - 4;
      atual = fim ? total - 1 : Math.min(total - 1, Math.round(lista.scrollLeft / passo()));
      [...pontos.children].forEach((d, k) => d.classList.toggle('is-on', k === atual));
    };
    const vai = (i) => {
      const alvo = (i + total) % total;
      lista.scrollTo({ left: cards[alvo].offsetLeft - cards[0].offsetLeft, behavior: semMovimento ? 'auto' : 'smooth' });
    };
    const pausa = () => { pausadoAte = Date.now() + 8000; };
    lista.addEventListener('scroll', marca, { passive: true });
    window.addEventListener('resize', marca);
    ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach((ev) => lista.addEventListener(ev, pausa, { passive: true }));
    botoes.forEach((b) => b.addEventListener('click', () => { pausa(); vai(atual + Number(b.dataset.dir)); }));
    new IntersectionObserver(([e]) => { visivel = e.isIntersecting; }, { threshold: 0.5 }).observe(lista);
    marca();
    if (!semMovimento) {
      setInterval(() => {
        if (total < 2 || !visivel || document.hidden || Date.now() < pausadoAte) return;
        vai(atual + 1);
      }, intervalo);
    }
  };
  carrossel($('#specList'), $('#specDots'), 4000);
  carrossel($('#reviewList'), $('#reviewDots'), 6500, $$('.reviews__btn'));

  // Link "Ver todas" das avaliações no Google
  const linkGoogle = $('[data-google-reviews]');
  if (linkGoogle && CONFIG.googleAvaliacoes) {
    linkGoogle.href = CONFIG.googleAvaliacoes;
    linkGoogle.hidden = false;
  }

  $('#ano').textContent = new Date().getFullYear();
})();
