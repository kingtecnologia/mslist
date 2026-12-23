const apiUrl = "https://api.gravesoft.dev/msdl/"

const sessionId = document.getElementById('msdl-session-id');
const msContent = document.getElementById('msdl-ms-content');
const pleaseWait = document.getElementById('msdl-please-wait');
const processingError = document.getElementById('msdl-processing-error');

const productsList = document.getElementById('products-list');
const backToProductsDiv = document.getElementById('back-to-products');

// Arquivos em português guardados no Internet Archive. A Microsoft passou a recusar os pedidos automáticos em 2026.
let arquivos = {};
let availableProducts = {};
let skuId;

function uuidv4() {
    return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c =>
        (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
    );
}

function updateVars() {
    let id = document.getElementById('product-languages').value;
    if (id == "") {
        document.getElementById('submit-sku').disabled = 1;
        return;
    }

    document.getElementById('submit-sku').disabled = 0;

    return JSON.parse(id)['id'];
}

function langJsonStrToHTML(jsonStr) {
    let json = JSON.parse(jsonStr);
    let container = document.createElement('div');

    let header = document.createElement('h2');
    header.textContent = "Selecione o idioma do produto";
    container.appendChild(header);

    let info = document.createElement('p');
    info.innerHTML = "Você precisará escolher o mesmo idioma ao instalar o Windows. Para ver qual idioma você está usando atualmente, vá em <strong>Hora e idioma</strong> nas configurações ou em <strong>Região</strong> no Painel de Controle.";
    container.appendChild(info);

    let select = document.createElement('select');
    select.id = "product-languages";

    let defaultOption = document.createElement('option');
    defaultOption.value = "";
    defaultOption.selected = "selected";
    defaultOption.textContent = "Selecionar";
    select.appendChild(defaultOption);

    json.Skus.forEach(sku => {
        let option = document.createElement('option');
        option.value = JSON.stringify({ id: sku.Id });
        option.textContent = sku.LocalizedLanguage;
        select.appendChild(option);
    });

    container.appendChild(select);

    let button = document.createElement('button');
    button.id = "submit-sku";
    button.textContent = "Confirmar";
    button.disabled = true;
    button.setAttribute("onClick", "getDownload();");

    container.appendChild(button);

    return container.innerHTML;
}

function onLanguageXhrChange() {
    if (!(this.status == 200))
        return;

    if (pleaseWait.style.display != "block")
        return;

    pleaseWait.style.display = "none";
    msContent.style.display = "block";

    let langHtml = langJsonStrToHTML(this.responseText);

    msContent.innerHTML = langHtml

    let submitSku = document.getElementById('submit-sku');
    submitSku.setAttribute("onClick", "getDownload();");

    let prodLang = document.getElementById('product-languages');
    prodLang.setAttribute("onChange", "updateVars();");

    updateVars();
}

function onDownloadsXhrChange() {
    if (!(this.status == 200)) {
        processingError.style.display = "block";
        return;
    }

    let response = JSON.parse(this.responseText);

    if (pleaseWait.style.display != "block") return;

    pleaseWait.style.display = "none";
    msContent.style.display = "block";
    msContent.innerHTML = "";

    if (response.ProductDownloadOptions && response.ProductDownloadOptions.length > 0) {
        let header = document.createElement('h2');
        header.textContent = `${response.ProductDownloadOptions[0].ProductDisplayName} ${response.ProductDownloadOptions[0].LocalizedLanguage}`
        msContent.appendChild(header);

        response.ProductDownloadOptions.forEach(option => {
            let downloadButton = document.createElement('a');
            downloadButton.href = option.Uri;
            let raw_link = option.Uri.split('?')[0];
            downloadButton.textContent = raw_link.split('/').pop();;
            downloadButton.target = "_blank";

            let br = document.createElement('br');

            msContent.appendChild(downloadButton);
            msContent.appendChild(br);
        });
    } else {
        let id = window.location.hash.substring(1);
        msContent.innerHTML = "<h2>A Microsoft não liberou o link</h2><p>Ela está recusando os pedidos automáticos desta página. " + (arquivos[id] ? "Use o arquivo em português ou a" : "Use a") + " <a href='https://www.kingtecnologia.com/baixar-iso-windows/' target='_blank' rel='noopener'>página oficial, pelo nosso assistente</a>.</p>";
        if (arquivos[id]) {
            let b = document.createElement('button');
            b.textContent = "Ver o arquivo em português";
            b.onclick = function () { mostrarArquivos(id); };
            msContent.appendChild(b);
        }
    }
}

function getLanguages(productId) {
    let url = `${apiUrl}skuinfo?product_id=${productId}`;
    let xhr = new XMLHttpRequest();
    xhr.onload = onLanguageXhrChange;
    xhr.open("GET", url, true);
    xhr.send();
}

function getDownload() {
    msContent.style.display = "none";
    pleaseWait.style.display = "block";

    skuId = skuId ? skuId : updateVars();

    let url = apiUrl + "proxy" + "?product_id=" + window.location.hash.substring(1) + "&sku_id=" + skuId;

    let xhr = new XMLHttpRequest();
    xhr.onload = onDownloadsXhrChange;
    xhr.open("GET", url, true);
    xhr.send();
}

function backToProducts() {
    backToProductsDiv.style.display = 'none';
    productsList.style.display = 'block';
    msContent.style.display = 'none';
    pleaseWait.style.display = 'none';
    processingError.style.display = 'none';

    window.location.hash = "";
    skuId = null;
}

function prepareDownload(id) {
    productsList.style.display = 'none';
    backToProductsDiv.style.display = 'block';
    skuId = null;

    if (arquivos[id]) {
        mostrarArquivos(id);
        return;
    }

    pedirMicrosoft(id);
}

function pedirMicrosoft(id) {
    msContent.style.display = "none";
    processingError.style.display = "none";
    pleaseWait.style.display = "block";

    getLanguages(id);
}

function elemento(tag, texto, classe) {
    let e = document.createElement(tag);
    if (texto) e.textContent = texto;
    if (classe) e.className = classe;
    return e;
}

function mostrarArquivos(id) {
    pleaseWait.style.display = "none";
    processingError.style.display = "none";
    msContent.style.display = "block";
    msContent.innerHTML = "";
    msContent.appendChild(elemento('h2', 'Português do Brasil'));

    arquivos[id].forEach(function (a) {
        let caixa = elemento('div', '', 'arquivo');
        let texto = elemento('div');
        texto.appendChild(elemento('strong', a.titulo));
        texto.appendChild(elemento('small', 'Arquivo ISO de ' + (a.bytes / 1e9).toFixed(1).replace('.', ',') + ' GB, no Internet Archive' + (a.conferido ? '. Igual ao original da Microsoft' : '')));
        let link = elemento('a', 'Baixar ISO', 'baixar');
        link.href = a.url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.setAttribute('aria-label', 'Baixar ISO: ' + a.titulo);
        caixa.appendChild(texto);
        caixa.appendChild(link);
        if (a.sha256) {
            let d = elemento('details');
            d.appendChild(elemento('summary', 'Código SHA-256 da Microsoft'));
            d.appendChild(elemento('code', a.sha256));
            caixa.appendChild(d);
        }
        msContent.appendChild(caixa);
    });

    if (arquivos[id].some(function (a) { return !a.conferido; })) {
        msContent.appendChild(elemento('p', 'Arquivos enviados ao Internet Archive por usuários, não pela Microsoft. ' + (arquivos[id].some(function (a) { return a.sha256; }) ? 'Antes de instalar, compare o SHA-256 da ISO com o código acima.' : 'Não encontramos o código oficial desta versão para comparar.')));
    }

    let p = elemento('p', 'Quer a versão atual, direto da Microsoft? ');
    let l = elemento('a', 'Use o nosso assistente');
    l.href = 'https://www.kingtecnologia.com/baixar-iso-windows/';
    l.target = '_blank';
    l.rel = 'noopener';
    p.appendChild(l);
    p.appendChild(document.createTextNode('.'));
    msContent.appendChild(p);

    let b = elemento('button', 'Tentar outro idioma na Microsoft');
    b.onclick = function () { pedirMicrosoft(id); };
    msContent.appendChild(b);
}

function addTableElement(table, value, data) {
    let a = document.createElement('a')
    a.href = "#" + value;
    a.setAttribute("onClick", "prepareDownload(" + value + ");");
    a.appendChild(document.createTextNode(data[value]))

    let tr = table.insertRow();

    let td = tr.insertCell();
    td.appendChild(a);

    let td2 = tr.insertCell();
    td2.appendChild(document.createTextNode(value))
}

function createTable(data, search) {
    let table = document.getElementById('products-table-body');
    let regex = new RegExp('' + search + '', 'ig');

    table.innerHTML = "";

    for (value in data) {
        if (data[value].match(regex) == null)
            continue;

        addTableElement(table, value, data);
    }
}

function updateResults() {
    let search = document.getElementById('search-products');
    createTable(availableProducts, search.value);
}

function setSearch(query) {
    let search = document.getElementById('search-products');
    search.value = search.value == query ? null : query;
    updateResults();
}

function checkHash() {
    let hash = window.location.hash;
    if (hash.length == 0)
        return

    prepareDownload(hash.substring(1))
}

function preparePage(resp) {
    availableProducts = JSON.parse(resp);
    if (!availableProducts) {
        pleaseWait.style.display = 'none';
        processingError.style.display = 'block';
        return;
    }

    pleaseWait.style.display = 'none';
    productsList.style.display = 'block';

    updateResults();
    checkHash();
}

sessionId.value = uuidv4();

let xhr = new XMLHttpRequest();

xhr.onload = function () {
    if (this.status != 200) {
        pleaseWait.style.display = 'none';
        processingError.style.display = 'block';
        return;
    }

    preparePage(this.responseText);
};

xhr.open("GET", 'data/products.json', true);

// Carrega antes a lista de arquivos guardados. Se ela falhar, a página segue só com a Microsoft.
fetch('data/arquivos.json')
    .then(function (r) { return r.ok ? r.json() : {}; })
    .then(function (d) { arquivos = d; })
    .catch(function () { })
    .then(function () { xhr.send(); });

pleaseWait.style.display = 'block';
