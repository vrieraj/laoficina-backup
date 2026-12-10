/* Formularios de alta y baja del boletín y página de confirmación.
 * Habla con la aplicación web de Apps Script (dirección en <meta name="suscripcion">, la pone sitio/generar.py).
 * POST con cuerpo JSON como text/plain: es una petición «simple» y no necesita preflight de CORS. */
(function () {
  'use strict';
  var URL = (document.querySelector('meta[name="suscripcion"]') || {}).content || '';

  var TEXTOS = {
    sin_servicio: 'El servicio de suscripción todavía no está disponible. Escríbenos a oficina.eprif@gmail.com.',
    red: 'No hemos podido contactar con el servicio. Inténtalo de nuevo en unos minutos.',
    correo: 'Ese correo no parece válido. Revísalo.',
    alta: 'Listo. Si el correo es válido, te hemos enviado un mensaje para confirmar la suscripción. Revisa también la carpeta de spam. El enlace caduca en 48 horas.',
    baja: 'Listo. Si ese correo está suscrito, te hemos enviado un mensaje para confirmar la baja. El enlace caduca en 48 horas.',
    acepto: 'Marca la casilla para confirmar que has leído la política de privacidad.',
    caducado: 'Este enlace ha caducado. Vuelve a pedirlo desde el formulario.',
    invalido: 'Este enlace no es válido o ya se usó.',
    ok_alta: 'Suscripción confirmada. Recibirás el próximo boletín en tu correo. Puedes darte de baja cuando quieras desde cualquiera de ellos.',
    ok_baja: 'Baja confirmada. Hemos borrado tu correo de la lista. Lamentamos que te vayas.'
  };

  function enviar(cuerpo) {
    if (!URL) return Promise.reject(new Error('sin_servicio'));
    return fetch(URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cuerpo) })
      .then(function (r) { return r.json(); });
  }

  function decir(el, clave, error) {
    el.textContent = TEXTOS[clave] || clave;
    el.className = 'mensaje ' + (error ? 'error' : 'ok');
  }

  function formulario(f) {
    var msg = f.querySelector('.mensaje');
    var boton = f.querySelector('button[type="submit"]');
    if (!URL) { decir(msg, 'sin_servicio', true); boton.disabled = true; return; }
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = f.elements.email.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return decir(msg, 'correo', true);
      if (f.elements.acepto && !f.elements.acepto.checked) return decir(msg, 'acepto', true);
      boton.disabled = true;
      enviar({ accion: f.dataset.accion, email: email, web: f.elements.web.value })
        .then(function (r) {
          if (r.ok) { decir(msg, f.dataset.accion); f.reset(); } else decir(msg, r.motivo === 'correo' ? 'correo' : 'red', true);
        })
        .catch(function (e) { decir(msg, e.message === 'sin_servicio' ? 'sin_servicio' : 'red', true); })
        .then(function () { boton.disabled = false; });
    });
  }

  /* confirmar.html?a=alta|baja&t=<token>: el botón evita que un programa de lectura del correo confirme por su cuenta. */
  function confirmar() {
    var q = new URLSearchParams(location.search), t = q.get('t') || '', a = q.get('a') === 'baja' ? 'baja' : 'alta';
    var texto = document.getElementById('confirmar-texto'), boton = document.getElementById('confirmar-boton');
    var msg = document.getElementById('confirmar-mensaje');
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(t)) { texto.textContent = ''; return decir(msg, 'invalido', true); }
    if (!URL) { texto.textContent = ''; return decir(msg, 'sin_servicio', true); }
    texto.textContent = a === 'alta' ? 'Pulsa el botón para confirmar tu suscripción al boletín de quemas.'
                                     : 'Pulsa el botón para confirmar tu baja del boletín de quemas.';
    boton.textContent = a === 'alta' ? 'Confirmar mi suscripción' : 'Confirmar mi baja';
    boton.hidden = false;
    boton.addEventListener('click', function () {
      boton.disabled = true;
      enviar({ accion: 'confirmar', t: t })
        .then(function (r) {
          if (r.ok) { texto.textContent = ''; boton.hidden = true; decir(msg, 'ok_' + r.accion); }
          else { boton.disabled = false; decir(msg, r.motivo === 'caducado' ? 'caducado' : 'invalido', true); }
        })
        .catch(function () { boton.disabled = false; decir(msg, 'red', true); });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    Array.prototype.forEach.call(document.querySelectorAll('form[data-accion]'), formulario);
    if (document.getElementById('confirmar')) confirmar();
  });
})();
