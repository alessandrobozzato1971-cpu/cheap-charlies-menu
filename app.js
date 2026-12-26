const SKIP_CATEGORIES = new Set([
  "For You",
  "50% Off💚",
  "⚡Time To Rise - 50% Off⚡",
]);

const HOURS = [
  ["Monday", "Closed"],
  ["Tuesday", "8:00am – 10:00pm"],
  ["Wednesday", "8:00am – 10:00pm"],
  ["Thursday", "8:00am – 10:00pm"],
  ["Friday", "8:00am – 10:00pm"],
  ["Saturday", "8:00am – 10:00pm"],
  ["Sunday", "8:00am – 10:00pm"],
];

function cambodiaNow() {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  return new Date(utc + 7 * 3600000);
}

function formatKhr(value) {
  return `${Number(value).toLocaleString("en-US")} ៛`;
}

function cleanName(name) {
  return String(name || "")
    .replace(/[💥🌶️⚠️😃‼️🍔😈💚⚡]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function slug(text) {
  return cleanName(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function setOpenStatus() {
  const el = document.getElementById("open-status");
  const kh = cambodiaNow();
  const day = kh.getDay();
  const minutes = kh.getHours() * 60 + kh.getMinutes();
  const open = day !== 1 && minutes >= 8 * 60 && minutes < 22 * 60;
  el.textContent = open ? "Open now · until 10:00pm" : day === 1 ? "Closed today · Monday" : "Closed now · opens 8:00am";
  el.classList.add(open ? "open" : "closed");
}

function renderHours() {
  const grid = document.getElementById("hours-grid");
  const todayName = cambodiaNow().toLocaleDateString("en-US", { weekday: "long" });
  grid.innerHTML = HOURS.map(([day, hours]) => {
    const today = day === todayName ? " today" : "";
    return `<dt class="${today}">${day}</dt><dd class="${today}">${hours}</dd>`;
  }).join("");
}

function photoMarkup(item, className) {
  if (!item.image) return "";
  return `<img class="${className}" src="${item.image}" alt="${cleanName(item.name)}" loading="lazy" width="320" height="320" />`;
}

function renderOffers(category) {
  const section = document.getElementById("offers");
  const track = document.getElementById("offer-track");
  if (!category) return;
  section.hidden = false;
  track.innerHTML = category.items
    .map((item) => {
      const discounted = item.discountedPriceKhr < item.priceKhr;
      return `
        <article class="offer-card">
          ${photoMarkup(item, "offer-photo")}
          <h3>${cleanName(item.name)}</h3>
          <p>${item.description || "Available on GrabFood today."}</p>
          <div class="price-row">
            <span class="price">${formatKhr(discounted ? item.discountedPriceKhr : item.priceKhr)}</span>
            ${discounted ? `<span class="was">${formatKhr(item.priceKhr)}</span>` : ""}
          </div>
        </article>
      `;
    })
    .join("");
}

function renderMenu(categories) {
  const cats = document.getElementById("cats");
  const root = document.getElementById("menu-root");
  cats.innerHTML = categories
    .map((category, index) => {
      const id = slug(category.name);
      return `<a href="#${id}" class="${index === 0 ? "active" : ""}">${cleanName(category.name)}</a>`;
    })
    .join("");

  root.innerHTML = categories
    .map((category) => {
      const id = slug(category.name);
      const items = category.items
        .map((item) => {
          const discounted = item.discountedPriceKhr < item.priceKhr;
          return `
            <article class="item${item.image ? " has-photo" : ""}">
              ${photoMarkup(item, "item-photo")}
              <div class="item-copy">
                <h4>${cleanName(item.name)}</h4>
                ${item.description ? `<p>${item.description}</p>` : ""}
              </div>
              <div class="item-price">
                <div class="price">${formatKhr(discounted ? item.discountedPriceKhr : item.priceKhr)}</div>
                ${discounted ? `<div class="was">${formatKhr(item.priceKhr)}</div>` : ""}
              </div>
            </article>
          `;
        })
        .join("");
      return `<section class="menu-group" id="${id}"><h3>${cleanName(category.name)}</h3>${items}</section>`;
    })
    .join("");

  const links = [...cats.querySelectorAll("a")];
  const groups = [...root.querySelectorAll(".menu-group")];
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      links.forEach((link) => {
        link.classList.toggle("active", link.getAttribute("href") === `#${visible.target.id}`);
      });
    },
    { rootMargin: "-20% 0px -65% 0px", threshold: [0.1, 0.4] }
  );
  groups.forEach((group) => observer.observe(group));
}

function starsMarkup(count) {
  return "★".repeat(count) + "☆".repeat(Math.max(0, 5 - count));
}

function renderReviews(data) {
  const list = document.getElementById("review-list");
  if (!list || !data || !Array.isArray(data.reviews)) return;
  const latestFiveStar = data.reviews
    .filter((review) => review.stars === 5)
    .slice(0, 3);

  list.innerHTML = latestFiveStar
    .map((review) => {
      const platform = review.platform === "grab" ? "GrabFood" : "foodpanda";
      const href = review.url || "https://www.foodpanda.com.kh/restaurant/bime/cheap-charlies-ttp/reviews";
      return `
        <article class="review-card ${review.platform}">
          <div class="review-top">
            <strong>${review.author}</strong>
            <span>${platform} · ${review.when}</span>
          </div>
          <a class="review-stars" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${review.stars} out of 5 stars on ${platform}">${starsMarkup(review.stars)}</a>
          <p>${review.text}</p>
        </article>
      `;
    })
    .join("");
}

function setupDock() {
  const update = () => {
    document.body.classList.toggle("dock-visible", window.scrollY > 260);
  };
  update();
  window.addEventListener("scroll", update, { passive: true });
}

async function init() {
  setOpenStatus();
  renderHours();
  setupDock();
  const [response, reviewsResponse] = await Promise.all([
    fetch("grab-menu.json"),
    fetch("reviews.json?v=4"),
  ]);
  const data = await response.json();
  if (reviewsResponse.ok) {
    renderReviews(await reviewsResponse.json());
  }
  const offers = data.categories.find((category) => category.name === "Today's Offer");
  const menu = data.categories.filter(
    (category) => category.name !== "Today's Offer" && !SKIP_CATEGORIES.has(category.name)
  );
  renderOffers(offers);
  renderMenu(menu);
}

init().catch(() => {
  document.getElementById("menu-root").innerHTML =
    "<p>Menu is unavailable right now. Order on GrabFood or foodpanda.</p>";
});
