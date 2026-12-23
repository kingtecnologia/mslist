// ISOs do Windows em português. A lista fica em data/versoes.json: para trocar um link, edite só esse arquivo.
// Endereços: #26h2 abre uma versão; #2618-32 abre a versão com o arquivo de 32 bits primeiro; sem # mostra a lista.
(function () {
    const quadro = document.getElementById('quadro');
    const SITE = 'https://www.kingtecnologia.com';
    let versoes = [];

    // el('a', {href: '...'}, 'texto', outroElemento)
    function el(tag, atributos, ...filhos) {
        const e = document.createElement(tag);
        for (const k in atributos) {
            if (k === 'onclick') e.onclick = atributos[k];
            else e.setAttribute(k, atributos[k]);
        }
        e.append(...filhos.filter(Boolean));
        return e;
    }

    function link(url, texto, classe) {
        return el('a', { href: url, target: '_blank', rel: 'noopener', class: classe || '' }, texto);
    }

    function selo(v) {
        return el('span', { class: 'selo ' + (v.recebe ? 'ok' : 'fim') }, v.situacao);
    }

    function codigo(sha) {
        const botao = el('button', { type: 'button', class: 'copiar' }, 'Copiar');
        botao.onclick = function () {
            // execCommand funciona dentro do quadro do site, onde o navegador bloqueia navigator.clipboard.
            getSelection().selectAllChildren(texto);
            if (document.execCommand('copy')) {
                getSelection().removeAllRanges();
                botao.textContent = 'Copiado';
            } else {
                botao.textContent = 'Selecionado';
            }
            setTimeout(function () { botao.textContent = 'Copiar'; }, 2000);
        };
        const texto = el('code', {}, sha);
        const d = el('details', {}, el('summary', {}, 'Código SHA-256 da Microsoft'), el('div', { class: 'sha' }, texto, botao));
        d.ontoggle = avisarAltura;
        return d;
    }

    function cartao(a) {
        const oficial = !a.bytes;
        const detalhe = oficial ? 'Página oficial, com a versão mais nova' : 'ISO de ' + (a.bytes / 1e9).toFixed(1).replace('.', ',') + ' GB, no Internet Archive';
        const b = link(a.url, oficial ? 'Abrir na Microsoft' : 'Baixar ISO', 'baixar' + (a.secundario ? ' leve' : ''));
        b.setAttribute('aria-label', b.textContent + ': ' + a.titulo);
        return el('div', { class: 'cartao' }, el('div', { class: 'info' }, el('strong', {}, a.titulo), el('small', {}, detalhe)), b, a.sha256 && codigo(a.sha256));
    }

    function mostrarVersao(v, bits) {
        const arquivos = v.arquivos.slice().sort(function (a, b) { return (b.bits === bits) - (a.bits === bits); });
        const deTerceiros = arquivos.filter(function (a) { return a.bytes; });
        const comCodigo = deTerceiros.filter(function (a) { return a.sha256; });
        let aviso = '';
        if (deTerceiros.length) {
            const uma = deTerceiros.length === 1;
            aviso = (uma ? 'A ISO do Internet Archive foi enviada por um usuário' : 'As ISOs do Internet Archive foram enviadas por usuários') + ', não pela Microsoft. ' + (
                comCodigo.length ? 'Antes de instalar, compare o SHA-256 do arquivo com o código acima.'
                    : arquivos.length > deTerceiros.length ? 'Sempre que puder, prefira a página oficial.'
                        : 'Não encontramos o código oficial ' + (uma ? 'dela' : 'delas') + ' para comparar.');
        }
        quadro.replaceChildren(
            el('header', {}, el('h2', {}, v.nome), selo(v)),
            el('div', { class: 'lista' }, ...arquivos.map(cartao)),
            el('p', { class: 'aviso' }, aviso),
            el('p', { class: 'rodape' }, el('button', { type: 'button', class: 'voltar', onclick: function () { location.hash = ''; } }, 'Ver todas as versões'), link(SITE + '/baixar-iso-windows/', 'Outro idioma ou ajuda para instalar'))
        );
    }

    function mostrarLista() {
        quadro.replaceChildren(
            el('header', {}, el('h2', {}, 'Escolha a versão')),
            el('div', { class: 'lista' }, ...versoes.map(function (v) {
                return el('a', { href: '#' + v.id, class: 'versao' }, el('strong', {}, v.nome), selo(v));
            })),
            el('p', { class: 'rodape' }, 'Todas em português do Brasil.')
        );
    }

    function atualizar() {
        const [id, bits] = location.hash.slice(1).toLowerCase().split('-');
        const v = versoes.find(function (x) { return x.id === id; });
        if (v) mostrarVersao(v, Number(bits) || 64);
        else mostrarLista();
        avisarAltura();
    }

    // Conversa com o site: envia a altura do quadro e recebe o tema claro ou escuro.
    function avisarAltura() {
        if (parent !== window) parent.postMessage({ mslist: Math.ceil(quadro.getBoundingClientRect().height) }, '*');
    }

    addEventListener('message', function (e) {
        if (/^https:\/\/(www\.)?kingtecnologia\.com$/.test(e.origin) && e.data && /^(light|dark)$/.test(e.data.tema)) {
            document.documentElement.dataset.tema = e.data.tema;
        }
    });
    addEventListener('hashchange', atualizar);
    new ResizeObserver(avisarAltura).observe(quadro);

    fetch('data/versoes.json')
        .then(function (r) { if (!r.ok) throw r.status; return r.json(); })
        .then(function (d) { versoes = d; atualizar(); })
        .catch(function () {
            quadro.replaceChildren(el('h2', {}, 'Não foi possível carregar a lista'), el('p', {}, 'Recarregue a página ou use a ', link('https://www.microsoft.com/pt-br/software-download/', 'página da Microsoft'), '.'));
        });
})();
