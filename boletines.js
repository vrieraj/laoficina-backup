/* Archivo de boletines: pinta «último boletín» y la lista por años a partir de boletines/indice.json
 * (lo actualiza la GitHub Action del boletín al publicar cada edición). */
(function () {
  'use strict';
  var caja = document.getElementById('archivo-boletines');
  if (!caja) return;

  function fecha(s) {
    var p = s.split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function texto(f) {
    var t = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(f);
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function enlace(b, clase) {
    var a = document.createElement('a');
    a.href = b.archivo;
    a.className = clase || '';
    a.textContent = texto(fecha(b.fecha));
    return a;
  }
  function detalle(b) {
    var s = document.createElement('span');
    s.className = 'detalle';
    s.textContent = ' · edición del ' + b.edicion + ' · PDF, ' + String(b.mb).replace('.', ',') + ' MB';
    return s;
  }
  function pintar(lista) {
    caja.textContent = '';
    if (!lista.length) { caja.textContent = 'Todavía no hay boletines publicados.'; return; }
    var ult = document.createElement('p');
    ult.className = 'ultimo';
    var et = document.createElement('strong');
    et.textContent = 'Último boletín: ';
    ult.appendChild(et);
    ult.appendChild(enlace(lista[0]));
    ult.appendChild(detalle(lista[0]));
    caja.appendChild(ult);

    var anios = [];
    lista.forEach(function (b) {
      var a = b.fecha.slice(0, 4);
      if (!anios.length || anios[anios.length - 1].anio !== a) anios.push({ anio: a, lista: [] });
      anios[anios.length - 1].lista.push(b);
    });
    anios.forEach(function (g, i) {
      var d = document.createElement('details');
      d.open = i === 0;
      var s = document.createElement('summary');
      s.textContent = g.anio + ' (' + g.lista.length + ')';
      d.appendChild(s);
      var ul = document.createElement('ul');
      g.lista.forEach(function (b) {
        var li = document.createElement('li');
        li.appendChild(enlace(b));
        li.appendChild(detalle(b));
        ul.appendChild(li);
      });
      d.appendChild(ul);
      caja.appendChild(d);
    });
  }

  fetch('boletines/indice.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { pintar(d.boletines || []); })
    .catch(function () { caja.textContent = 'No se ha podido cargar el archivo de boletines. Inténtalo de nuevo más tarde.'; });
})();
