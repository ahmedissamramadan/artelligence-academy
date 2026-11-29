(function () {
  const THEME_KEY = "artelligence_theme";
  if (localStorage.getItem(THEME_KEY) === "light") {
    document.documentElement.classList.add("light-mode");
  }

  const ECOSYSTEM_LINKS = [
    { label: "Portal", url: "https://ahmedissamramadan.github.io/artelligence-portal/" },
    { label: "Brief", url: "https://ahmedissamramadan.github.io/artelligence-brief/" },
    { label: "Academy", url: "https://ahmedissamramadan.github.io/artelligence-academy/" },
    { label: "Artelligence OS", url: "https://ahmedissamramadan.github.io/Artelligence-OS/" },
    { label: "ABTI", url: "https://ahmedissamramadan.github.io/ai-business-transformation/" },
    { label: "Campaign", url: "https://ahmedissamramadan.github.io/ai-business-transformation/campaign/" },
    { label: "Solutions", url: "https://ahmedissamramadan.github.io/artelligence/#solutions" },
    { label: "AI Pyramid", url: "https://ahmedissamramadan.github.io/ai-pyramid/" },
    { label: "WASL Network", url: "https://wasl-network.com/" },
  ];

  function toggleTheme(btn) {
    const isLight = document.documentElement.classList.toggle("light-mode");
    try { localStorage.setItem(THEME_KEY, isLight ? "light" : "dark"); } catch (_) {}
    if (btn) btn.textContent = isLight ? "Obsidian Dark" : "Gallery Light";
  }

  function mountEcosystemBar() {
    if (document.getElementById("artelligence-ecosystem-bar")) return;

    const bar = document.createElement("div");
    bar.id = "artelligence-ecosystem-bar";
    bar.style.cssText = [
      "background:#0A0A0A",
      "border-top:1px solid #27272A",
      "color:#A1A1AA",
      "font-family:'Inter','Noto Kufi Arabic',sans-serif",
      "font-size:12px",
      "padding:14px 24px",
      "display:flex",
      "flex-wrap:wrap",
      "align-items:center",
      "justify-content:space-between",
      "gap:12px",
      "direction:ltr",
      "z-index:9999",
    ].join(";");

    const brand = document.createElement("div");
    brand.style.cssText = "display:flex;align-items:center;gap:8px;color:#FFFFFF;font-weight:600;";
    brand.innerHTML =
      '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#FFFFFF;"></span>' +
      '<span>ARTELLIGENCE ECOSYSTEM</span>' +
      '<span style="color:#71717A;font-weight:400;">| Ahmed Issam Ramadan</span>';

    const nav = document.createElement("div");
    nav.style.cssText = "display:flex;flex-wrap:wrap;gap:14px;align-items:center;";
    ECOSYSTEM_LINKS.forEach((item) => {
      const a = document.createElement("a");
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = item.label;
      a.style.cssText = "color:#A1A1AA;text-decoration:none;transition:color .2s;";
      a.onmouseenter = () => (a.style.color = "#FFFFFF");
      a.onmouseleave = () => (a.style.color = "#A1A1AA");
      nav.appendChild(a);
    });

    const right = document.createElement("div");
    right.style.cssText = "display:flex;align-items:center;gap:12px;";

    const themeBtn = document.createElement("button");
    themeBtn.type = "button";
    themeBtn.textContent = document.documentElement.classList.contains("light-mode") ? "Obsidian Dark" : "Gallery Light";
    themeBtn.style.cssText = "background:#141417;color:#FFFFFF;border:1px solid #27272A;border-radius:4px;padding:4px 10px;font-size:11px;cursor:pointer;font-family:'DejaVu Sans Mono',monospace;";
    themeBtn.onclick = () => toggleTheme(themeBtn);

    const contact = document.createElement("a");
    contact.href = "mailto:ahmedissam.work@gmail.com";
    contact.textContent = "ahmedissam.work@gmail.com";
    contact.style.cssText = "color:#3B82F6;text-decoration:none;font-family:'DejaVu Sans Mono',monospace;font-size:11px;";

    right.appendChild(themeBtn);
    right.appendChild(contact);

    bar.appendChild(brand);
    bar.appendChild(nav);
    bar.appendChild(right);
    document.body.appendChild(bar);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountEcosystemBar);
  } else {
    mountEcosystemBar();
  }
})();
