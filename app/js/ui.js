var UI = {
  h: function (tag, attrs) {
    var n = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === "class") n.className = v;
      else if (k.indexOf("on") === 0 && typeof v === "function") n.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) n.setAttribute(k, v);
    });
    var kids = Array.prototype.slice.call(arguments, 2);
    [].concat.apply([], kids).forEach(function (kid) {
      n.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    });
    return n;
  }
};
