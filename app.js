(function () {
  const themeBtn = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');

  function syncThemeUI() {
    const dark = document.documentElement.getAttribute('data-ct-theme') === 'dark';
    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(dark));
    if (themeIcon) themeIcon.textContent = dark ? '☀' : '☾';
  }

  if (themeBtn) {
    syncThemeUI();
    themeBtn.addEventListener('click', function () {
      const next = document.documentElement.getAttribute('data-ct-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-ct-theme', next);
      try { localStorage.setItem('recibo-theme', next); } catch (e) {}
      syncThemeUI();
    });
  }

  const form = document.getElementById('reciboForm');
  if (!form) return;

  const els = {
    valor: document.getElementById('valor'),
    numero: document.getElementById('numero'),
    pagador: document.getElementById('pagador'),
    docPagador: document.getElementById('docPagador'),
    referente: document.getElementById('referente'),
    emitente: document.getElementById('emitente'),
    docEmitente: document.getElementById('docEmitente'),
    cidade: document.getElementById('cidade'),
    data: document.getElementById('data'),
  };

  const prev = {
    numero: document.getElementById('prevNumero'),
    valor: document.getElementById('prevValor'),
    texto: document.getElementById('prevTexto'),
    localData: document.getElementById('prevLocalData'),
    emitente: document.getElementById('prevEmitente'),
    docEmitente: document.getElementById('prevDocEmitente'),
  };

  const printBtns = [document.getElementById('printBtnDesktop'), document.getElementById('printBtnMobile')];
  const clearBtns = [document.getElementById('clearBtnDesktop'), document.getElementById('clearBtnMobile')];

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  if (els.data && !els.data.value) {
    els.data.value = todayISO();
  }

  const fmtBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  function parseBRL(str) {
    if (!str) return NaN;
    let s = String(str).trim().replace(/[R$\s]/g, '');
    if (s.includes(',') && s.includes('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (s.includes(',')) {
      s = s.replace(',', '.');
    }
    const n = Number(s);
    return Number.isFinite(n) && n >= 0 ? n : NaN;
  }

  function centenasExtenso(n) {
    const u = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
    const e = ['dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
    const d = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
    const c = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
    if (n === 100) return 'cem';
    const parts = [];
    const cen = Math.floor(n / 100);
    const rest = n % 100;
    if (cen) parts.push(c[cen]);
    if (rest >= 10 && rest < 20) {
      parts.push(e[rest - 10]);
    } else {
      const dez = Math.floor(rest / 10);
      const uni = rest % 10;
      if (dez) parts.push(d[dez]);
      if (uni) parts.push(u[uni]);
    }
    return parts.join(' e ');
  }

  function inteiroExtenso(n) {
    if (n === 0) return 'zero';
    if (n >= 1000000000) return String(n);
    const milhoes = Math.floor(n / 1000000);
    const milhares = Math.floor((n % 1000000) / 1000);
    const resto = n % 1000;
    const parts = [];
    if (milhoes) parts.push(milhoes === 1 ? 'um milhão' : centenasExtenso(milhoes) + ' milhões');
    if (milhares) parts.push(milhares === 1 ? 'mil' : centenasExtenso(milhares) + ' mil');
    if (resto) {
      const sep = parts.length && (resto < 100 || resto % 100 === 0) ? ' e ' : (parts.length ? ', ' : '');
      return parts.join(', ') + sep + centenasExtenso(resto);
    }
    return parts.join(' e ');
  }

  function valorPorExtenso(val) {
    if (!Number.isFinite(val)) return 'zero reais';
    const totalCentavos = Math.round(val * 100);
    const reais = Math.floor(totalCentavos / 100);
    const centavos = totalCentavos % 100;
    const parts = [];
    if (reais > 0) {
      const sufixo = reais === 1 ? ' real' : (reais % 1000000 === 0 ? ' de reais' : ' reais');
      parts.push(inteiroExtenso(reais) + sufixo);
    }
    if (centavos > 0) {
      parts.push(inteiroExtenso(centavos) + (centavos === 1 ? ' centavo' : ' centavos'));
    }
    if (!parts.length) return 'zero reais';
    return parts.join(' e ');
  }

  function formatDateBR(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    return d + ' de ' + meses[m - 1] + ' de ' + y;
  }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function render() {
    const val = parseBRL(els.valor.value);
    const hasVal = Number.isFinite(val) && val > 0;
    const pagador = els.pagador.value.trim();
    const docPagador = els.docPagador.value.trim();
    const referente = els.referente.value.trim();
    const emitente = els.emitente.value.trim();
    const docEmitente = els.docEmitente.value.trim();
    const cidade = els.cidade.value.trim();
    const numero = els.numero.value.trim();
    const dataExt = formatDateBR(els.data.value);

    const valFormatted = hasVal ? fmtBRL.format(val) : 'R$ 0,00';
    const extenso = hasVal ? valorPorExtenso(val) : 'zero reais';

    prev.valor.textContent = valFormatted;

    if (numero) {
      prev.numero.textContent = 'Nº ' + numero;
      prev.numero.hidden = false;
    } else {
      prev.numero.hidden = true;
    }

    const pagadorStr = pagador ? esc(pagador) : '[Nome de quem pagou]';
    const docPagStr = docPagador ? ' (CPF/CNPJ: ' + esc(docPagador) + ')' : '';
    const refStr = referente ? esc(referente) : '[descrição do pagamento]';

    prev.texto.innerHTML =
      'Recebi(emos) de <strong>' + pagadorStr + '</strong>' + docPagStr +
      ' a importância de <strong>' + esc(valFormatted) + ' (' + esc(extenso) + ')</strong>, referente a <strong>' +
      refStr + '</strong>, para maior clareza firmo(amos) o presente recibo.';

    const localParts = [];
    if (cidade) localParts.push(cidade);
    if (dataExt) localParts.push(dataExt);
    prev.localData.textContent = localParts.length ? localParts.join(', ') + '.' : 'Local e data.';

    prev.emitente.textContent = emitente || '[Nome de quem recebeu]';
    if (docEmitente) {
      prev.docEmitente.textContent = 'CPF/CNPJ: ' + docEmitente;
      prev.docEmitente.hidden = false;
    } else {
      prev.docEmitente.hidden = true;
    }

    const ready = hasVal && pagador.length > 0 && referente.length > 0 && emitente.length > 0;
    printBtns.forEach(function (b) { if (b) b.disabled = !ready; });
  }

  Object.values(els).forEach(function (el) {
    if (!el) return;
    el.addEventListener('input', render);
    el.addEventListener('change', render);
  });

  printBtns.forEach(function (btn) {
    if (!btn) return;
    btn.addEventListener('click', function () {
      window.print();
    });
  });

  clearBtns.forEach(function (btn) {
    if (!btn) return;
    btn.addEventListener('click', function () {
      form.reset();
      els.data.value = todayISO();
      render();
      els.valor.focus();
    });
  });

  const ROTEIRO_SINAL = 'sinal (pagamento parcial) referente à compra de [descrever o bem], preço total combinado de R$ [valor total], saldo restante de R$ [saldo] previsto para [data ou condição combinada]';
  const sinalBtn = document.getElementById('presetSinalBtn');

  function aplicarRoteiroSinal() {
    if (!els.referente) return;
    els.referente.value = ROTEIRO_SINAL;
    render();
  }

  if (sinalBtn) {
    sinalBtn.addEventListener('click', function () {
      aplicarRoteiroSinal();
      if (els.referente) els.referente.focus();
    });
  }

  const params = new URLSearchParams(window.location.search);
  if ((params.get('modelo') || '').toLowerCase() === 'sinal') {
    aplicarRoteiroSinal();
  } else {
    render();
  }
})();
