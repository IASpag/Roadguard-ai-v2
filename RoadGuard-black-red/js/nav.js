const leftLinks = [{ href: "./map.html", label: "Map" }];
const rightLinks = [
  { href: "./report.html", label: "Report" },
  { href: "./admin.html", label: "Admin" }
];

const navEl = document.querySelector("[data-nav]");
const rawPage = window.location.pathname.split("/").pop() || "index.html";
const currentPage = rawPage.toLowerCase();
const isHome = currentPage === "index.html" || currentPage === "";

function renderLinks(items) {
  return items
    .map((item) => {
      const target = item.href.replace("./", "").toLowerCase();
      const active = currentPage === target ? ' class="active"' : "";
      return `<a href="${item.href}"${active} style="pointer-events:auto;">${item.label}</a>`;
    })
    .join("");
}

if (navEl) {
  navEl.style.position = "relative";
  navEl.style.zIndex = "1000";
  navEl.style.pointerEvents = "auto";

  navEl.innerHTML = `
    <nav class="nav-group" aria-label="Primary">${renderLinks(leftLinks)}</nav>
    <a
      href="./index.html"
      class="brand-badge${isHome ? " active" : ""}"
      aria-label="RoadGuard Home"
      style="cursor:pointer; pointer-events:auto; position:relative; z-index:1001;"
    >
      <span>Road</span>
      <span>Guard</span>
    </a>
    <nav class="nav-group" aria-label="Secondary">${renderLinks(rightLinks)}</nav>
  `;
}

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
