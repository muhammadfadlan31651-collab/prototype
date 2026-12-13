// Mode landscape untuk laptop (otomatis di layar lebar, bisa diganti lewat tombol)
(function () {
  const vp = $("gameViewport"),
    KEY = "awasdata.land";
  const pref = () => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  };
  const isLand = () =>
    innerWidth > 440 &&
    (pref() === "1" ||
      (pref() === null && innerWidth >= 900 && innerWidth > innerHeight));
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "demo-chip";
  btn.onclick = () => {
    try {
      localStorage.setItem(KEY, isLand() ? "0" : "1");
    } catch {}
    apply();
  };
  document.querySelector(".demo-dock").appendChild(btn);
  function apply() {
    const l = isLand(),
      w = l ? 960 : 390,
      h = l ? 540 : 844;
    vp.classList.toggle("land", l);
    vp.style.zoom =
      innerWidth <= 440
        ? ""
        : Math.min(
            1,
            (innerHeight - 90) / (h + 8),
            (innerWidth - 24) / (w + 8),
          );
    btn.textContent = l ? "📱 Portrait" : "🖥️ Landscape";
  }
  addEventListener("resize", apply);
  apply();
})();
