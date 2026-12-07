/* @ds-bundle: {"format":4,"namespace":"Arq","components":[{"name":"Prompt"},{"name":"Arvore"},{"name":"Carregando"},{"name":"Brotando"},{"name":"Botao"},{"name":"Etiqueta"}]} */
(function () {
  var h = window.React.createElement;

  function Folha(props) {
    var s = props.size || 20;
    return h('span', {
      className: 'arq-folha' + (props.vazada ? ' arq-folha--vazada' : ''),
      style: Object.assign({ width: s, height: s }, props.style || {}),
      'aria-hidden': 'true'
    });
  }

  function Prompt(props) {
    var usuario = props.usuario || 'dan@arq';
    var caminho = props.caminho || '~';
    return h('p', { className: 'arq-prompt' },
      h('span', { className: 'arq-prompt__user' }, usuario + ':' + caminho + '$ '),
      props.comando ? h('span', null, props.comando) : null,
      props.cursor === false ? null : h('span', { className: 'arq-cursor', 'aria-hidden': 'true' })
    );
  }

  function Arvore(props) {
    var itens = props.itens || [];
    var linhas = [];
    if (props.raiz) {
      linhas.push(h('div', { key: 'raiz', className: 'arq-arvore__linha arq-arvore__raiz' }, props.raiz));
    }
    function percorre(nos, prefixo) {
      nos.forEach(function (no, i) {
        var ultimo = i === nos.length - 1;
        var pasta = Array.isArray(no.filhos);
        linhas.push(h('div', { key: linhas.length, className: 'arq-arvore__linha' },
          prefixo + (ultimo ? '└── ' : '├── '),
          h('span', { className: pasta ? 'arq-arvore__pasta' : 'arq-arvore__item' }, no.nome + (pasta ? '/' : '')),
          no.nota ? h('span', { className: 'arq-arvore__nota' }, '  # ' + no.nota) : null
        ));
        if (pasta) percorre(no.filhos, prefixo + (ultimo ? '    ' : '│   '));
      });
    }
    percorre(itens, '');
    return h('div', { className: 'arq-arvore', 'aria-label': props.rotulo || props.raiz || 'árvore' }, linhas);
  }

  function Carregando(props) {
    var continuo = props.valor == null;
    var valor = continuo ? 60 : Math.max(0, Math.min(100, props.valor));
    var attrs = { className: 'arq-carregando' + (continuo ? ' arq-carregando--continuo' : ''), role: 'progressbar', 'aria-label': props.rotulo || 'carregando' };
    if (!continuo) { attrs['aria-valuenow'] = valor; attrs['aria-valuemin'] = 0; attrs['aria-valuemax'] = 100; }
    return h('div', attrs,
      h('div', { className: 'arq-carregando__trilho' },
        h('div', { className: 'arq-carregando__galho', style: { width: valor + '%' } }, h(Folha, { size: 26 }))
      ),
      props.rotulo === false ? null : h('span', null,
        (props.rotulo || 'baixando sementes…') + ' ',
        continuo ? null : h('span', { className: 'arq-carregando__valor' }, valor + '%')
      )
    );
  }

  function Brotando(props) {
    var s = props.tamanho || 64;
    var f = Math.round(s * 0.28);
    var ramos = [0, 120, 240].map(function (graus, i) {
      return h('span', { key: graus, className: 'arq-brotando__ramo', style: { transform: 'rotate(' + graus + 'deg)' } },
        h(Folha, { size: f, style: { marginLeft: -f / 2, animationDelay: (i * 0.3) + 's' } })
      );
    });
    return h('span', { className: 'arq-brotando', role: 'status', 'aria-label': props.rotulo || 'esperando', style: { width: s, height: s } }, ramos);
  }

  function Botao(props) {
    var variante = props.variante || 'primario';
    return h('button', {
      type: props.type || 'button',
      className: 'arq-botao arq-botao--' + variante,
      onClick: props.onClick,
      disabled: props.disabled
    },
      props.folha && variante !== 'terminal' ? h(Folha, { size: 14 }) : null,
      variante === 'terminal' ? '$ ' : null,
      props.children
    );
  }

  function Etiqueta(props) {
    return h('span', { className: 'arq-etiqueta' },
      h('span', { className: 'arq-etiqueta__hash', 'aria-hidden': 'true' }, '#'),
      props.children
    );
  }

  window.Arq = { Prompt: Prompt, Arvore: Arvore, Carregando: Carregando, Brotando: Brotando, Botao: Botao, Etiqueta: Etiqueta, Folha: Folha };
})();
